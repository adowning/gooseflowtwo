import {
	appRouter,
	createRequestContext,
	createStopper,
	gameSessionService,
	initializeApiServices,
	logger,
	type WebSocketData,
	wsRouter,
} from '@cashflow/api';
import {
	buildContext,
	unauthedContext,
} from '@cashflow/api/libs/server-context.js';
import {
	auth,
	initRedis,
	initRepositories,
	shutdownManager,
} from '@cashflow/core';
import { env, validateProductionEnv } from '@cashflow/core/config/server.env';
import { createConnection } from '@cashflow/core/db';
import { onError } from '@orpc/server';
import { RPCHandler } from '@orpc/server/fetch'; // or '@orpc/server/node'
import { CORSPlugin } from '@orpc/server/plugins';
import { join } from 'path';
import { getCorsHeaders } from './server.config';
import { serveDocs } from './server.handlers/docs.js';
import { serveStatic } from './server.handlers/static';
import { handleWebSocketUpgrade } from './server.handlers/websocket.js';
import { corsResponse, headersToObject, logRequest } from './server.middleware';

const rpcHandler = new RPCHandler(appRouter, {
	plugins: [new CORSPlugin()],
	interceptors: [
		onError((error) => {
			logger.error(error);
		}),
	],
});

// ─── Server ────────────────────────────────────────────────────────────────
async function startServer() {
	// Fail fast in production if required environment variables are missing
	validateProductionEnv();
	createConnection(env.DATABASE_URL);
	await initializeApiServices();
	initRedis(env.REDIS_URL);
	initRepositories({
		redisUrl: env.REDIS_URL,
		debug: process.env.DEBUG_REDIS === 'true',
	});

	const stopper = createStopper({ logger });

	const server = Bun.serve<WebSocketData>({
		hostname: '0.0.0.0',
		port: env.server.port,
		websocket: wsRouter.handlers(),

		async fetch(req, server) {
			const url = new URL(req.url);
			const pathname = url.pathname;
			const requestCtx = createRequestContext(req);
			const start = performance.now();

			// CORS preflight
			if (req.method === 'OPTIONS') {
				const origin = req.headers.get('origin');
				const res = corsResponse(204, origin);
				logRequest(
					req,
					204,
					performance.now() - start,
					requestCtx.requestId,
					requestCtx.userId
				);
				return requestCtx.addHeadersToResponse(res);
			}
			// Public static files
			if (pathname.startsWith('/public/')) {
				const r = await serveStatic(pathname);
				return requestCtx.addHeadersToResponse(r);
			}
			// Auth routes (Better Auth handler)
			if (pathname.startsWith('/auth/')) {
				const res = await auth.handler(req);
				const origin = req.headers.get('origin');
				const corsHeaders = getCorsHeaders(origin);
				for (const [k, v] of Object.entries(corsHeaders)) res.headers.set(k, v);
				logRequest(
					req,
					res.status,
					performance.now() - start,
					requestCtx.requestId,
					requestCtx.userId
				);
				return requestCtx.addHeadersToResponse(res);
			}

			// WebSocket upgrade
			if (pathname.startsWith('/ws/')) {
				const result = await handleWebSocketUpgrade(
					req,
					server,
					requestCtx,
					getCorsHeaders,
					logRequest
				);
				if (result === 'upgrade') return;
				if (result) return result;
			}

			// ─── oRPC: Frontend RPC handler (/rpc/*) ────────────────────────
			if (pathname.startsWith('/rpc/')) {
				const session = await auth.api.getSession({ headers: req.headers });

				const context = session ? buildContext(session) : unauthedContext();

				if (session) {
					requestCtx.setUserId(session.user.id);
				}

				const { matched, response } = await rpcHandler.handle(req, {
					prefix: '/rpc',
					context,
				});

				if (matched) {
					const origin = req.headers.get('origin');
					const res = new Response(response.body, {
						status: response.status,
						headers: {
							...headersToObject(response.headers),
							...getCorsHeaders(origin),
						},
					});
					logRequest(
						req,
						res.status,
						performance.now() - start,
						requestCtx.requestId,
						requestCtx.userId
					);
					return requestCtx.addHeadersToResponse(res);
				}

				// Unmatched /rpc/* → JSON 404, not HTML
				const origin = req.headers.get('origin');
				const res = corsResponse(
					404,
					origin,
					JSON.stringify({ error: 'Not Found', path: pathname }),
					{
						'Content-Type': 'application/json',
					}
				);
				logRequest(
					req,
					404,
					performance.now() - start,
					requestCtx.requestId,
					requestCtx.userId
				);
				return requestCtx.addHeadersToResponse(res);
			}

			// ─── API docs (Scalar) ───────────────────────────────────────────
			const docsResponse = await serveDocs(
				pathname,
				requestCtx,
				getCorsHeaders,
				logRequest
			);
			if (docsResponse) return docsResponse;

			// Serve index.html for SPA routes
			const indexPath = join(import.meta.dir, '..', 'public', 'index.html');
			const indexFile = Bun.file(indexPath);
			if (await indexFile.exists()) {
				const origin = req.headers.get('origin');
				logRequest(
					req,
					200,
					performance.now() - start,
					requestCtx.requestId,
					requestCtx.userId
				);
				return requestCtx.addHeadersToResponse(
					new Response(indexFile, {
						headers: {
							'Content-Type': 'text/html; charset=utf-8',
							...getCorsHeaders(origin),
						},
					})
				);
			}
			// Fallback to 404 if index.html doesn't exist
			const origin = req.headers.get('origin');
			const notFoundRes = new Response('Not Found', {
				status: 404,
				headers: getCorsHeaders(origin),
			});
			logRequest(
				req,
				404,
				performance.now() - start,
				requestCtx.requestId,
				requestCtx.userId
			);
			return requestCtx.addHeadersToResponse(notFoundRes);
		},
		error(error) {
			logger.error(error);
			return new Response('Internal Server Error', { status: 500 });
		},
	});

	gameSessionService.start(server);
	stopper.bind(server);
	logger.info(`Listening on ${server.url}`);
}
process.on('unhandledRejection', (reason) => {
	process.stderr.write(
		`[startup] Unhandled rejection: ${reason instanceof Error ? reason.stack : reason}\n`
	);
});

process.on('uncaughtException', async (err) => {
	process.stderr.write(`[startup] Uncaught exception: ${err.stack ?? err}\n`);
	await shutdownManager.flushRepositories(0);
	// Give stderr time to flush before exit
	setTimeout(() => process.exit(1), 500);
});

process.on('SIGTERM', async () => {
	process.stderr.write('[startup] Received SIGTERM — process killed\n');
	await shutdownManager.flushRepositories(0);
	setTimeout(() => process.exit(1), 200);
});

startServer().catch((err) => {
	logger.error('RAW ERROR:', err);
	logger.error('Failed to start server:', err);
	process.exit(1);
});

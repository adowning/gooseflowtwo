import type { RequestContext } from '@cashflow/api';
import { type WebSocketData, wsRouter } from '@cashflow/api';
import { auth } from '@cashflow/core';

type CorsHeaders = Record<string, string>;
type GetCorsHeadersFn = (origin: string | null) => CorsHeaders;
type LogRequestFn = (
	req: Request,
	status: number,
	duration: number,
	requestId: string,
	userId: string | undefined
) => void;

/**
 * Handles WebSocket upgrade for /ws/ routes.
 * Supports two authentication methods:
 * 1. Cookie-based auth (internal users)
 * 2. Subprotocol Bearer token (external providers)
 *
 * @param req - The HTTP request
 * @param server - The Bun server instance
 * @param requestCtx - The request context
 * @param getCorsHeaders - Function to get CORS headers
 * @param logRequest - Function to log the request
 * @returns 'upgrade' if WebSocket upgrade succeeded, Response for errors, null if not WebSocket route
 */
export async function handleWebSocketUpgrade(
	req: Request,
	server: Bun.Server<WebSocketData>,
	requestCtx: RequestContext,
	getCorsHeaders: GetCorsHeadersFn,
	logRequest: LogRequestFn
): Promise<Response | 'upgrade' | null> {
	const pathname = new URL(req.url).pathname;

	if (!pathname.startsWith('/ws/')) {
		return null;
	}

	const start = performance.now();
	let session = null;

	// 1. Cookie-based auth (internal users)
	session = await auth.api.getSession({ headers: req.headers });

	// 2. Subprotocol Bearer token (external providers)
	if (!session) {
		const protocol = req.headers.get('sec-websocket-protocol');
		if (protocol?.startsWith('Bearer ')) {
			const token = protocol.slice(7);
			session = await auth.api.getSession({
				headers: new Headers({ authorization: `Bearer ${token}` }),
			});
		}
	}

	if (!session) {
		const origin = req.headers.get('origin');
		const res = new Response('unauthorized', {
			status: 401,
			headers: getCorsHeaders(origin),
		});
		logRequest(
			req,
			401,
			performance.now() - start,
			requestCtx.requestId,
			requestCtx.userId
		);
		return requestCtx.addHeadersToResponse(res);
	}

	requestCtx.setUserId(session.user.id);
	const result = await wsRouter.upgrade(req, server, session);

	if (result === true) {
		logRequest(
			req,
			101,
			performance.now() - start,
			requestCtx.requestId,
			requestCtx.userId
		);
		return 'upgrade';
	} else if (result instanceof Response) {
		const origin = req.headers.get('origin');
		const corsHeaders = getCorsHeaders(origin);
		for (const [k, v] of Object.entries(corsHeaders)) result.headers.set(k, v);
		logRequest(
			req,
			result.status,
			performance.now() - start,
			requestCtx.requestId,
			requestCtx.userId
		);
		return requestCtx.addHeadersToResponse(result);
	}

	const origin = req.headers.get('origin');
	const res = new Response('WebSocket upgrade failed', {
		status: 500,
		headers: getCorsHeaders(origin),
	});
	logRequest(
		req,
		500,
		performance.now() - start,
		requestCtx.requestId,
		requestCtx.userId
	);
	return requestCtx.addHeadersToResponse(res);
}

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { getPublicDir, STATIC_FILE_RE } from '../server.config';

export async function serveStatic(pathname: string): Promise<Response> {
	if (pathname.match(STATIC_FILE_RE)) {
		const publicDir = getPublicDir();
		const filePath = join(publicDir, pathname);
		if (existsSync(filePath)) {
			const file = Bun.file(filePath);
			if (await file.exists()) {
				return new Response(file);
			}
		}
	}
	return new Response('400');
}

export async function servePublicFile(
	publicPath: string
): Promise<Response | null> {
	const publicDir = getPublicDir();
	const filePath = join(publicDir, publicPath);
	if (existsSync(filePath)) {
		const file = Bun.file(filePath);
		if (await file.exists()) {
			return new Response(file);
		}
	}
	return null;
}

// const publicPath = pathname.replace('/public', '');
// 				const filePath = resolve(publicDir, publicPath);
// 				const file = Bun.file(filePath);
// 				if (await file.exists()) {
// 					const res = new Response(file, { headers: CORS_HEADERS });
// 					logRequest(
// 						req,
// 						200,
// 						performance.now() - start,
// 						requestCtx.requestId,
// 						requestCtx.userId
// 					);
// 					return requestCtx.addHeadersToResponse(res);
// 				}
// 				const res = new Response('Not Found', {
// 					status: 404,
// 					headers: CORS_HEADERS,
// 				});
// 				logRequest(
// 					req,
// 					404,
// 					performance.now() - start,
// 					requestCtx.requestId,
// 					requestCtx.userId
// 				);
// 				return requestCtx.addHeadersToResponse(res);
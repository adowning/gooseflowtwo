import { join } from 'node:path';
import type { RequestContext } from '@cashflow/api';

type CorsHeaders = Record<string, string>;
type GetCorsHeadersFn = (origin: string | null) => CorsHeaders;
type LogRequestFn = (
	req: Request,
	status: number,
	duration: number,
	requestId: string,
	userId: string | undefined
) => void;

const API_REFERENCE_HTML = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>API Reference</title>
    <style>
      body { margin: 0; }
    </style>
  </head>
  <body>
    <script id="api-reference" data-url="/openapi.json"></script>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
  </body>
</html>`;

/**
 * Serves OpenAPI documentation routes:
 * - /api-reference: Returns HTML for Scalar API reference
 * - /openapi.json: Returns the OpenAPI spec JSON
 *
 * @param pathname - The URL pathname to handle
 * @param requestCtx - The request context
 * @param getCorsHeaders - Function to get CORS headers
 * @param logRequest - Function to log the request
 * @returns Response if pathname matches docs routes, null otherwise
 */
export async function serveDocs(
	pathname: string,
	requestCtx: RequestContext,
	getCorsHeaders: GetCorsHeadersFn,
	logRequest: LogRequestFn
): Promise<Response | null> {
	const req = requestCtx as unknown as Request;
	const start = performance.now();

	if (pathname === '/api-reference') {
		const origin = req.headers.get('origin');
		const res = new Response(API_REFERENCE_HTML, {
			headers: {
				'Content-Type': 'text/html; charset=utf-8',
				...getCorsHeaders(origin),
			},
		});
		logRequest(
			req,
			200,
			performance.now() - start,
			requestCtx.requestId,
			requestCtx.userId
		);
		return requestCtx.addHeadersToResponse(res);
	}

	if (pathname === '/openapi.json') {
		const specPath = join(
			import.meta.dir,
			'..',
			'scripts',
			'openapi-spec.json'
		);
		const specFile = Bun.file(specPath);
		if (await specFile.exists()) {
			const origin = req.headers.get('origin');
			const res = new Response(specFile, {
				headers: {
					'Content-Type': 'application/json',
					...getCorsHeaders(origin),
				},
			});
			logRequest(
				req,
				200,
				performance.now() - start,
				requestCtx.requestId,
				requestCtx.userId
			);
			return requestCtx.addHeadersToResponse(res);
		}
	}

	return null;
}

import { getCorsHeaders } from './server.config';

export function headersToObject(h: Headers): Record<string, string> {
	const obj: Record<string, string> = {};
	h.forEach((v, k) => {
		obj[k] = v;
	});
	return obj;
}

export function logRequest(
	req: Request,
	status: number,
	duration: number,
	id: string,
	userId?: string
): void {
	const method = req.method;
	const path = new URL(req.url).pathname;
	const userInfo = userId ? ` [user:${userId.slice(0, 8)}]` : '';
	console.log(
		`[${id.slice(0, 8)}]${userInfo} ${method} ${path} ${status} (${duration.toFixed(1)}ms)`
	);
}

export function corsResponse(
	status: number,
	body?: BodyInit | null,
	origin?: string | null,
	extraHeaders?: Record<string, string>
): Response {
	return new Response(body ?? null, {
		status,
		headers: { ...getCorsHeaders(origin ?? null), ...extraHeaders },
	});
}

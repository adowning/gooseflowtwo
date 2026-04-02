import { env } from '@cashflow/core/config/server.env';
import { getCorsHeaders } from '../server.config';

/**
 * Handles proxying requests to R2 buckets for game assets.
 *
 * Mapping:
 * /r2/slots/... -> https://slots.cashflowcasino.com/...
 * /r2/hacksaw/... -> https://r2hacksaw.cashflowcasino.com/...
 * /r2/kickass/... -> https://r2kickass.cashflowcasino.com/...
 * /r2/relax/... -> https://r2relax.cashflowcasino.com/...
 * /r2/nolimit/... -> https://r2nolimit.cashflowcasino.com/...
 */
export async function handleR2Proxy(
	req: Request,
	pathname: string
): Promise<Response | null> {
	if (!pathname.startsWith('/r2/')) {
		return null;
	}

	const pathSegments = pathname.split('/').filter(Boolean);
	const provider = pathSegments[1];
	const filePath = pathSegments.slice(2).join('/');
	const origin = req.headers.get('origin');

	if (!provider) {
		return new Response(JSON.stringify({ error: 'Invalid file path' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json', ...getCorsHeaders(origin) },
		});
	}

	if (filePath.includes('..') || filePath.startsWith('/')) {
		return new Response(JSON.stringify({ error: 'Invalid file path' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json', ...getCorsHeaders(origin) },
		});
	}

	const R2_BUCKETS: Record<string, string | undefined> = {
		slots: env.R2_BUCKET_SLOTS,
		hacksaw: env.R2_BUCKET_HACKSAW,
		kickass: env.R2_BUCKET_KICKASS,
		relax: env.R2_BUCKET_RELAX,
		nolimit: env.R2_BUCKET_NOLIMIT,
	};

	const bucketBaseUrl = R2_BUCKETS[provider];
	if (!bucketBaseUrl) {
		return new Response(JSON.stringify({ error: 'Unknown R2 provider' }), {
			status: 404,
			headers: { 'Content-Type': 'application/json', ...getCorsHeaders(origin) },
		});
	}

	const url = new URL(req.url);
	const r2Url = `${bucketBaseUrl}/${filePath}${url.search}`;

	try {
		const r2Response = await fetch(r2Url, {
			method: req.method,
			headers: {
				// Forward some headers but avoid host conflicts
				Accept: req.headers.get('Accept') || '*/*',
				'Accept-Encoding':
					req.headers.get('Accept-Encoding') || 'gzip, deflate, br',
				'User-Agent': req.headers.get('User-Agent') || 'CashFlow-Proxy/1.0',
			},
		});

		if (!r2Response.ok) {
			// Still return the response but it might be a 404 from the bucket
			const body = r2Response.body;
			return new Response(body, {
				status: r2Response.status,
				headers: {
					...getCorsHeaders(origin),
					'Content-Type':
						r2Response.headers.get('Content-Type') || 'text/plain',
				},
			});
		}

		// Return the file with CORS and optimized caching
		return new Response(r2Response.body, {
			status: 200,
			headers: {
				...getCorsHeaders(origin),
				'Content-Type':
					r2Response.headers.get('Content-Type') || 'application/octet-stream',
				'Cache-Control': 'public, max-age=31536000, immutable',
			},
		});
	} catch (error) {
		console.error(`[R2Proxy] Error fetching ${r2Url}:`, error);
		return new Response(JSON.stringify({ error: 'Bad Gateway connecting to R2' }), {
			status: 502,
			headers: { 'Content-Type': 'application/json', ...getCorsHeaders(origin) },
		});
	}
}

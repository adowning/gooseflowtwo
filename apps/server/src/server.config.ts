/**
 * Server Configuration
 *
 * HTTP routing constants and game provider prefixes.
 * These are pure infrastructure concerns with no business logic.
 */

import { join } from 'node:path';

// ─── Game Provider Path Prefixes ─────────────────────────────────────────────

export const GAME_PREFIXES = [
	'/hacksaw',
	'/api/rtg',
	'/redtiger',
	'/skywind',
	'/cq9',
	'/relax',
	'/kickass',
	'/netgame',
	'/nolimit',
] as const;

export type GamePrefix = (typeof GAME_PREFIXES)[number];

export function isGamePath(pathname: string): boolean {
	return GAME_PREFIXES.some((p) => pathname.startsWith(p));
}

// ─── Static File Serving ─────────────────────────────────────────────────────

export const STATIC_FILE_RE =
	/\.(js|html|css|png|jpg|jpeg|atlas|wasm|ktx2|do|webm|fnt|gif|svg|ico|woff|woff2|ttf|map|info|json|mp3|wav|ogg|xml|txt|bin)$/;

// ─── CORS ───────────────────────────────────────────────────────────────────

export const ALLOWED_ORIGINS = [
	'http://localhost:3000',
	'http://localhost:5173',
	'https://api.cashflowcasino.com',
	'https://app.cashflowcasino.com',
] as const;

export function getCorsHeaders(origin: string | null): Record<string, string> {
	const allowedOrigin = origin && (ALLOWED_ORIGINS as readonly string[]).includes(origin)
		? origin
		: ALLOWED_ORIGINS[0];

	return {
		'Access-Control-Allow-Origin': allowedOrigin,
		'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
		'Access-Control-Allow-Headers':
			'Content-Type, Authorization, User-Agent, Accept, Origin, X-Requested-With',
		'Access-Control-Allow-Credentials': 'true',
		'Access-Control-Max-Age': '7200',
	};
}

// ─── Public Directory ────────────────────────────────────────────────────────

export function getPublicDir(): string {
	return join(import.meta.dir, '..', 'public');
}

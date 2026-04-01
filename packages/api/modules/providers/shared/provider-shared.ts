/**
 * Shared utilities for game provider routes (Hacksaw, RedTiger, etc.)
 *
 * Extracted from hacksaw.routes.ts and redtiger.routes.ts to eliminate
 * duplicated auth middleware, error formatting, and type definitions.
 */
import { auth } from '@cashflow/core';
import type { Context, ErrorHandler } from 'hono';
import { createMiddleware } from 'hono/factory';
import { ZodError } from 'zod';
import { logger } from '../../../utils/logger';
import type { ActiveSession } from '../../gameSession';
import { gameSessionService } from '../../gameSession/gameSession.service';
import type { GameUrlParams, GameUrlResult } from './types';

export type { GameUrlParams, GameUrlResult };

export const BASE_URL = 'https://api.cashflowcasino.com';

// Interface definitions moved to ./types.ts

/** Auth session type from Better-Auth */
export type ProviderSession = Awaited<ReturnType<typeof auth.api.getSession>>;

/** Hono context variables for provider routes */
export type ProviderVariables = {
	session: ProviderSession;
	gameSession?: ActiveSession;
};

/** Hono env type for provider apps */
export type ProviderEnv = { Variables: ProviderVariables };

// ============================================================
// Error Formatting
// ============================================================

/** Standardized error response for game providers */
export interface ProviderErrorResponse {
	error: number;
	message: string;
}

/** Error code mapping used by all providers (numeric codes expected by game clients) */
const PROVIDER_ERROR_CODES: Record<string, number> = {
	INSUFFICIENT_FUNDS: 1,
	INVALID_TOKEN: 2,
	SESSION_EXPIRED: 3,
	INVALID_REQUEST: 4,
	INTERNAL_ERROR: 5,
	GAME_NOT_FOUND: 6,
};

/**
 * Format an error into the standardized provider error response.
 * Game clients expect `{ error: number, message: string }`.
 */
export function formatProviderError(
	code: string,
	message: string
): ProviderErrorResponse {
	return {
		error: PROVIDER_ERROR_CODES[code] ?? 5,
		message,
	};
}

// ============================================================
// Auth Middleware
// ============================================================

/**
 * Shared auth middleware for provider Hono apps.
 * - Logs request method/URL
 * - Validates session via Better-Auth
 * - Returns provider-formatted error on auth failure
 * - Sets session on Hono context
 */
export const providerAuthMiddleware = createMiddleware<ProviderEnv>(
	async (c, next) => {
		logger.debug(`[${c.req.method}] ${c.req.url}`);
		const session = await auth.api.getSession({ headers: c.req.raw.headers });
		if (!session) {
			throw new Error('no auth session');
		}
		const gameSession = gameSessionService.getActiveSessionByUserId(
			session.user.id
		);
		if (!gameSession) {
			return c.json(
				formatProviderError('INVALID_TOKEN', 'no game session found'),
				403
			);
		}
		c.set('gameSession', gameSession);
		await next();
	}
);

// ============================================================
// Error Handler
// ============================================================

/**
 * Shared onError handler for provider Hono apps.
 * Handles INSUFFICIENT_FUNDS (200), ZodError (400), and generic errors (500).
 *
 * @param providerName - Used in log prefix (e.g., "Hacksaw", "RedTiger")
 */
export function createProviderErrorHandler(
	providerName: string
): ErrorHandler<ProviderEnv> {
	return (err, c) => {
		logger.error(`❌ [${providerName} Error] at ${c.req.path}: ${err.message}`);

		if (
			err.message === 'INSUFFICIENT_FUNDS' ||
			err.message.includes('INSUFFICIENT_FUNDS')
		) {
			return c.json(
				formatProviderError('INSUFFICIENT_FUNDS', err.message),
				200
			);
		}
		if (err instanceof ZodError) {
			return c.json(formatProviderError('INVALID_REQUEST', err.message), 400);
		}
		return c.json(formatProviderError('INTERNAL_ERROR', err.message), 500);
	};
}

export async function getActiveSessionFromContext(
	c: Context<ProviderEnv>
): Promise<ActiveSession> {
	const session = c.get('gameSession');
	if (!session || !session.user) {
		throw new Error('no auth session');
	}
	const userId = session.user.id;
	logger.debug('[bet] session ' + session.user.id);
	const activeSession = gameSessionService.getActiveSessionByUserId(userId);
	if (!activeSession) {
		throw new Error('No active game session');
	}
	return activeSession;
}

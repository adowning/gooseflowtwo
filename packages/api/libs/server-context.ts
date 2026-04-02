import type { UserContext } from '@cashflow/core';
import type { AppData } from './context';

/**
 * Build authenticated AppData from a Better Auth session.
 * Used for oRPC context in authenticated requests.
 */
export function buildContext(
	session: NonNullable<
		Awaited<ReturnType<typeof import('@cashflow/core').auth.api.getSession>>
	>
): AppData {
	return {
		connectedAt: Date.now(),
		userContext: {
			user: session.user,
			vipInfo: session.vipInfo,
			operator: session.operator,
			activeWallet: session.user.activeWallet,
		} as AppData['userContext'],
		sessionId: session.session.id || '',
		userId: session.user.id || '',
		token: session.session.token || '',
		topics: [],
		messageQueue: [],
		lastSeen: Date.now(),
	};
}

/**
 * Build unauthenticated AppData.
 * Used for oRPC context in public requests (e.g., updater routes).
 */
export function unauthedContext(): AppData {
	return {
		connectedAt: Date.now(),
		userContext: {} as AppData['userContext'],
		sessionId: '',
		userId: '',
		token: '',
		topics: [],
		messageQueue: [],
		lastSeen: Date.now(),
	};
}

/**
 * WebSocket Type Guards
 *
 * Type guard functions for validating WebSocket messages before sending.
 * Ensures type safety when sending messages to clients.
 *
 * @module @cashflow/api/utils
 */

import type {
	OutboundBalance,
	OutboundBomb,
	OutboundCapture,
	OutboundError,
	OutboundFire,
	OutboundLogin,
	OutboundPlayerJoin,
	OutboundPlayerLeave,
	OutboundPong,
	OutboundPool,
	OutboundRemove,
	OutboundRoomInfo,
	OutboundSceneReady,
	OutboundSceneSwitch,
	OutboundSpawn,
	OutboundTide,
} from '@cashflow/api/modules/arcade/engine/types';
import type {
	BalanceUpdateData,
	BlackjackOutboundMessage,
	CommonOutboundMessage,
	ConnectionMetadata,
	ErrorData,
	FishGameOutboundMessage,
	NetGameOutboundMessage,
	NolimitOutboundMessage,
	NolimitRefreshResponse,
	NolimitServerMessage,
	WebSocketInboundMessage,
	WebSocketOutboundMessage,
} from '@cashflow/api/types/websocket-messages';

// ============================================================================
// OUTBOUND MESSAGE TYPE GUARDS
// ============================================================================

/**
 * Validates that a message has the expected structure of a WebSocket outbound message.
 * Use this before attempting to narrow down to specific source types.
 */
export function isOutboundMessage(
	msg: unknown
): msg is WebSocketOutboundMessage {
	if (typeof msg !== 'object' || msg === null) return false;
	if (!('source' in msg)) return false;
	const source = (msg as Record<string, unknown>).source;
	return (
		source === 'fish_game' ||
		source === 'blackjack' ||
		source === 'nolimit' ||
		source === 'netgame'
	);
}

/**
 * Validates a Fish Game outbound message.
 */
export function isFishGameOutboundMessage(
	msg: WebSocketOutboundMessage
): msg is { source: 'fish_game'; message: FishGameOutboundMessage } {
	return msg.source === 'fish_game';
}

/**
 * Validates a Blackjack outbound message.
 */
export function isBlackjackOutboundMessage(
	msg: WebSocketOutboundMessage
): msg is { source: 'blackjack'; message: BlackjackOutboundMessage } {
	return msg.source === 'blackjack';
}

/**
 * Validates a Nolimit outbound message.
 */
export function isNolimitOutboundMessage(
	msg: WebSocketOutboundMessage
): msg is { source: 'nolimit'; message: NolimitOutboundMessage } {
	return msg.source === 'nolimit';
}

/**
 * Validates a NetGame outbound message.
 */
export function isNetGameOutboundMessage(
	msg: WebSocketOutboundMessage
): msg is { source: 'netgame'; message: NetGameOutboundMessage } {
	return msg.source === 'netgame';
}

// ============================================================================
// COMMON OUTBOUND MESSAGE TYPE GUARDS
// ============================================================================

/**
 * Validates a balance_update message.
 */
export function isBalanceUpdate(
	msg: unknown
): msg is { type: 'balance_update'; data: BalanceUpdateData } {
	return (
		typeof msg === 'object' &&
		msg !== null &&
		(msg as Record<string, unknown>).type === 'balance_update' &&
		'data' in msg &&
		typeof (msg as { data: unknown }).data === 'object'
	);
}

/**
 * Validates an error message.
 */
export function isErrorMessage(
	msg: unknown
): msg is { type: 'error'; data: ErrorData } {
	return (
		typeof msg === 'object' &&
		msg !== null &&
		(msg as Record<string, unknown>).type === 'error' &&
		'data' in msg &&
		typeof (msg as { data: unknown }).data === 'object'
	);
}

/**
 * Validates a connection_metadata message.
 */
export function isConnectionMetadata(
	msg: unknown
): msg is { type: 'connection_metadata'; data: ConnectionMetadata } {
	return (
		typeof msg === 'object' &&
		msg !== null &&
		(msg as Record<string, unknown>).type === 'connection_metadata' &&
		'data' in msg &&
		typeof (msg as { data: unknown }).data === 'object'
	);
}

/**
 * Validates a common outbound message (balance_update, error, or connection_metadata).
 */
export function isCommonOutboundMessage(
	msg: unknown
): msg is CommonOutboundMessage {
	return (
		isBalanceUpdate(msg) || isErrorMessage(msg) || isConnectionMetadata(msg)
	);
}

// ============================================================================
// FISH GAME OUTBOUND TYPE GUARDS
// ============================================================================

export function isOutboundLogin(
	msg: FishGameOutboundMessage
): msg is OutboundLogin {
	return msg.type === 'login';
}

export function isOutboundBalance(
	msg: FishGameOutboundMessage
): msg is OutboundBalance {
	return msg.type === 'balance';
}

export function isOutboundRoomInfo(
	msg: FishGameOutboundMessage
): msg is OutboundRoomInfo {
	return msg.type === 'roomInfo';
}

export function isOutboundSpawn(
	msg: FishGameOutboundMessage
): msg is OutboundSpawn {
	return msg.type === 'spawn';
}

export function isOutboundRemove(
	msg: FishGameOutboundMessage
): msg is OutboundRemove {
	return msg.type === 'remove';
}

export function isOutboundFire(
	msg: FishGameOutboundMessage
): msg is OutboundFire {
	return msg.type === 'fire';
}

export function isOutboundCapture(
	msg: FishGameOutboundMessage
): msg is OutboundCapture {
	return msg.type === 'capture';
}

export function isOutboundBomb(
	msg: FishGameOutboundMessage
): msg is OutboundBomb {
	return msg.type === 'bomb';
}

export function isOutboundPool(
	msg: FishGameOutboundMessage
): msg is OutboundPool {
	return msg.type === 'pool';
}

export function isOutboundPlayerJoin(
	msg: FishGameOutboundMessage
): msg is OutboundPlayerJoin {
	return msg.type === 'playerJoin';
}

export function isOutboundPlayerLeave(
	msg: FishGameOutboundMessage
): msg is OutboundPlayerLeave {
	return msg.type === 'playerLeave';
}

export function isOutboundSceneReady(
	msg: FishGameOutboundMessage
): msg is OutboundSceneReady {
	return msg.type === 'sceneReady';
}

export function isOutboundSceneSwitch(
	msg: FishGameOutboundMessage
): msg is OutboundSceneSwitch {
	return msg.type === 'sceneSwitch';
}

export function isOutboundTide(
	msg: FishGameOutboundMessage
): msg is OutboundTide {
	return msg.type === 'tide';
}

export function isOutboundPong(
	msg: FishGameOutboundMessage
): msg is OutboundPong {
	return msg.type === 'pong';
}

export function isOutboundError(
	msg: FishGameOutboundMessage
): msg is OutboundError {
	return msg.type === 'error';
}

// ============================================================================
// BLACKJACK OUTBOUND TYPE GUARDS
// ============================================================================

/**
 * Validates a blackjack.table message.
 */
export function isBlackjackTable(msg: BlackjackOutboundMessage): msg is {
	type: 'blackjack.table';
	data: BlackjackOutboundMessage extends {
		type: 'blackjack.table';
		data: infer D;
	}
		? D
		: never;
} {
	return msg.type === 'blackjack.table';
}

/**
 * Validates a blackjack.error message.
 */
export function isBlackjackError(
	msg: BlackjackOutboundMessage
): msg is { type: 'blackjack.error'; data: { code: string; message: string } } {
	return msg.type === 'blackjack.error';
}

export function isNolimitServerMessage(
	msg: NolimitOutboundMessage
): msg is NolimitServerMessage {
	return 'game' in msg && 'messages' in msg;
}

export function isNolimitRefreshResponse(
	msg: NolimitOutboundMessage
): msg is NolimitRefreshResponse {
	return 'refresh' in msg && (msg as NolimitRefreshResponse).refresh === true;
}

// ============================================================================
// INBOUND MESSAGE TYPE GUARDS (re-exported for convenience)
// ============================================================================

export function isFishGameMessage(msg: WebSocketInboundMessage): msg is {
	source: 'fish_game';
	message: WebSocketInboundMessage extends {
		source: 'fish_game';
		message: infer M;
	}
		? M
		: never;
} {
	return msg.source === 'fish_game';
}

export function isBlackjackMessage(msg: WebSocketInboundMessage): msg is {
	source: 'blackjack';
	message: WebSocketInboundMessage extends {
		source: 'blackjack';
		message: infer M;
	}
		? M
		: never;
} {
	return msg.source === 'blackjack';
}

export function isNolimitMessage(msg: WebSocketInboundMessage): msg is {
	source: 'nolimit';
	message: WebSocketInboundMessage extends {
		source: 'nolimit';
		message: infer M;
	}
		? M
		: never;
} {
	return msg.source === 'nolimit';
}

export function isNetGameMessage(msg: WebSocketInboundMessage): msg is {
	source: 'netgame';
	message: WebSocketInboundMessage extends {
		source: 'netgame';
		message: infer M;
	}
		? M
		: never;
} {
	return msg.source === 'netgame';
}

// ============================================================================
// INBOUND MESSAGE TYPE GUARDS - Fish Game
// ============================================================================

import type {
	NormalizedAuth,
	NormalizedBalance,
	NormalizedBomb,
	NormalizedChangeBet,
	NormalizedChangeWeapon,
	NormalizedFire,
	NormalizedHit,
	NormalizedJoinRoom,
	NormalizedLeaveRoom,
	NormalizedPing,
} from '@cashflow/api/modules/arcade/engine/types';

/**
 * Guard for fish_game auth message.
 */
export function isFishGameAuth(msg: {
	source: 'fish_game';
	message: unknown;
}): msg is { source: 'fish_game'; message: NormalizedAuth } {
	return (msg.message as Record<string, unknown>)?.type === 'auth';
}

/**
 * Guard for fish_game balance message.
 */
export function isFishGameBalance(msg: {
	source: 'fish_game';
	message: unknown;
}): msg is { source: 'fish_game'; message: NormalizedBalance } {
	return (msg.message as Record<string, unknown>)?.type === 'balance';
}

/**
 * Guard for fish_game join room message.
 */
export function isFishGameJoin(msg: {
	source: 'fish_game';
	message: unknown;
}): msg is { source: 'fish_game'; message: NormalizedJoinRoom } {
	return (msg.message as Record<string, unknown>)?.type === 'join';
}

/**
 * Guard for fish_game leave room message.
 */
export function isFishGameLeave(msg: {
	source: 'fish_game';
	message: unknown;
}): msg is { source: 'fish_game'; message: NormalizedLeaveRoom } {
	return (msg.message as Record<string, unknown>)?.type === 'leave';
}

/**
 * Guard for fish_game fire message.
 */
export function isFishGameFire(msg: {
	source: 'fish_game';
	message: unknown;
}): msg is { source: 'fish_game'; message: NormalizedFire } {
	return (msg.message as Record<string, unknown>)?.type === 'fire';
}

/**
 * Guard for fish_game hit message.
 */
export function isFishGameHit(msg: {
	source: 'fish_game';
	message: unknown;
}): msg is { source: 'fish_game'; message: NormalizedHit } {
	return (msg.message as Record<string, unknown>)?.type === 'hit';
}

/**
 * Guard for fish_game bomb message.
 */
export function isFishGameBomb(msg: {
	source: 'fish_game';
	message: unknown;
}): msg is { source: 'fish_game'; message: NormalizedBomb } {
	return (msg.message as Record<string, unknown>)?.type === 'bomb';
}

/**
 * Guard for fish_game ping message.
 */
export function isFishGamePing(msg: {
	source: 'fish_game';
	message: unknown;
}): msg is { source: 'fish_game'; message: NormalizedPing } {
	return (msg.message as Record<string, unknown>)?.type === 'ping';
}

/**
 * Guard for fish_game changeBet message.
 */
export function isFishGameChangeBet(msg: {
	source: 'fish_game';
	message: unknown;
}): msg is { source: 'fish_game'; message: NormalizedChangeBet } {
	return (msg.message as Record<string, unknown>)?.type === 'changeBet';
}

/**
 * Guard for fish_game changeWeapon message.
 */
export function isFishGameChangeWeapon(msg: {
	source: 'fish_game';
	message: unknown;
}): msg is { source: 'fish_game'; message: NormalizedChangeWeapon } {
	return (msg.message as Record<string, unknown>)?.type === 'changeWeapon';
}

// ============================================================================
// INBOUND MESSAGE TYPE GUARDS - Blackjack
// ============================================================================

/**
 * Guard for blackjack.join message.
 */
export function isBlackjackJoin(msg: {
	source: 'blackjack';
	message: unknown;
}): msg is {
	source: 'blackjack';
	message: { type: 'blackjack.join'; data: { table: number; seat: number } };
} {
	return (msg.message as Record<string, unknown>)?.type === 'blackjack.join';
}

/**
 * Guard for blackjack.bet message.
 */
export function isBlackjackBet(msg: {
	source: 'blackjack';
	message: unknown;
}): msg is {
	source: 'blackjack';
	message: {
		type: 'blackjack.bet';
		data: {
			table: number;
			bets: Array<{
				seat: number;
				amount: { amount: number; currency: string };
			}>;
		};
	};
} {
	return (msg.message as Record<string, unknown>)?.type === 'blackjack.bet';
}

/**
 * Guard for blackjack.clear message.
 */
export function isBlackjackClear(msg: {
	source: 'blackjack';
	message: unknown;
}): msg is {
	source: 'blackjack';
	message: { type: 'blackjack.clear'; data: { table: number } };
} {
	return (msg.message as Record<string, unknown>)?.type === 'blackjack.clear';
}

/**
 * Guard for blackjack.insurance message.
 */
export function isBlackjackInsurance(msg: {
	source: 'blackjack';
	message: unknown;
}): msg is {
	source: 'blackjack';
	message: {
		type: 'blackjack.insurance';
		data: { table: number; insurance: boolean };
	};
} {
	return (
		(msg.message as Record<string, unknown>)?.type === 'blackjack.insurance'
	);
}

/**
 * Guard for blackjack.hit message.
 */
export function isBlackjackHit(msg: {
	source: 'blackjack';
	message: unknown;
}): msg is {
	source: 'blackjack';
	message: { type: 'blackjack.hit'; data: { table: number; seat: number } };
} {
	return (msg.message as Record<string, unknown>)?.type === 'blackjack.hit';
}

/**
 * Guard for blackjack.stand message.
 */
export function isBlackjackStand(msg: {
	source: 'blackjack';
	message: unknown;
}): msg is {
	source: 'blackjack';
	message: { type: 'blackjack.stand'; data: { table: number; seat: number } };
} {
	return (msg.message as Record<string, unknown>)?.type === 'blackjack.stand';
}

/**
 * Guard for blackjack.split message.
 */
export function isBlackjackSplit(msg: {
	source: 'blackjack';
	message: unknown;
}): msg is {
	source: 'blackjack';
	message: { type: 'blackjack.split'; data: { table: number; seat: number } };
} {
	return (msg.message as Record<string, unknown>)?.type === 'blackjack.split';
}

/**
 * Guard for blackjack.double message.
 */
export function isBlackjackDouble(msg: {
	source: 'blackjack';
	message: unknown;
}): msg is {
	source: 'blackjack';
	message: { type: 'blackjack.double'; data: { table: number; seat: number } };
} {
	return (msg.message as Record<string, unknown>)?.type === 'blackjack.double';
}

/**
 * Guard for blackjack.getData message.
 */
export function isBlackjackGetData(msg: {
	source: 'blackjack';
	message: unknown;
}): msg is {
	source: 'blackjack';
	message: { type: 'blackjack.getData'; data: Record<string, never> };
} {
	return (msg.message as Record<string, unknown>)?.type === 'blackjack.getData';
}

// ============================================================================
// INBOUND MESSAGE TYPE GUARDS - NetGame
// ============================================================================

import type { NetGameRequest } from '@cashflow/api/modules/providers/netgame/netgame.types';

/**
 * Guard for NetGame APIVersionRequest.
 */
export function isNetGameApiVersion(msg: {
	source: 'netgame';
	message: unknown;
}): msg is {
	source: 'netgame';
	message: NetGameRequest & { action: 'APIVersionRequest' };
} {
	return (
		(msg.message as Record<string, unknown>)?.action === 'APIVersionRequest'
	);
}

/**
 * Guard for NetGame AuthRequest.
 */
export function isNetGameAuth(msg: {
	source: 'netgame';
	message: unknown;
}): msg is {
	source: 'netgame';
	message: NetGameRequest & { action: 'AuthRequest' };
} {
	return (msg.message as Record<string, unknown>)?.action === 'AuthRequest';
}

/**
 * Guard for NetGame BalanceRequest.
 */
export function isNetGameBalance(msg: {
	source: 'netgame';
	message: unknown;
}): msg is {
	source: 'netgame';
	message: NetGameRequest & { action: 'BalanceRequest' };
} {
	return (msg.message as Record<string, unknown>)?.action === 'BalanceRequest';
}

/**
 * Guard for NetGame SyncTime.
 */
export function isNetGameSyncTime(msg: {
	source: 'netgame';
	message: unknown;
}): msg is {
	source: 'netgame';
	message: NetGameRequest & { action: 'SyncTime' };
} {
	return (msg.message as Record<string, unknown>)?.action === 'SyncTime';
}

/**
 * Guard for NetGame FishGameJoinTable.
 */
export function isNetGameFishGameJoinTable(msg: {
	source: 'netgame';
	message: unknown;
}): msg is {
	source: 'netgame';
	message: NetGameRequest & { action: 'FishGameJoinTable' };
} {
	return (
		(msg.message as Record<string, unknown>)?.action === 'FishGameJoinTable'
	);
}

/**
 * Guard for NetGame FishGameFire.
 */
export function isNetGameFishGameFire(msg: {
	source: 'netgame';
	message: unknown;
}): msg is {
	source: 'netgame';
	message: NetGameRequest & { action: 'FishGameFire' };
} {
	return (msg.message as Record<string, unknown>)?.action === 'FishGameFire';
}

/**
 * Guard for NetGame FishGameHit.
 */
export function isNetGameFishGameHit(msg: {
	source: 'netgame';
	message: unknown;
}): msg is {
	source: 'netgame';
	message: NetGameRequest & { action: 'FishGameHit' };
} {
	return (msg.message as Record<string, unknown>)?.action === 'FishGameHit';
}

/**
 * Guard for NetGame FishGamePing.
 */
export function isNetGameFishGamePing(msg: {
	source: 'netgame';
	message: unknown;
}): msg is {
	source: 'netgame';
	message: NetGameRequest & { action: 'FishGamePing' };
} {
	return (msg.message as Record<string, unknown>)?.action === 'FishGamePing';
}

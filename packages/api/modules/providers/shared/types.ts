import type { ServerWebSocket } from 'bun';
import type { WebSocketData } from '../../../types/websocket';
import type { ActiveSession } from '../../gameSession';

export interface GameUrlParams {
	gameName: string;
	gameId?: string | null;
	token: string;
	sessionId: string;
	version?: string;
	session?: ActiveSession;
}

export interface GameUrlResult {
	gameUrl: string;
	session?: ActiveSession;
	token: string;
}

/**
 * Standard interface for game provider WebSocket handlers.
 * Each provider (NetGame, Nolimit, Skywind, etc.) implements this contract.
 */
export interface ProviderHandler {
	open(ws: ServerWebSocket<WebSocketData>): void;
	message(
		ws: ServerWebSocket<WebSocketData>,
		message: string | Buffer
	): Promise<void> | void;
	close(
		ws: ServerWebSocket<WebSocketData>,
		code?: number,
		reason?: string
	): void;
}

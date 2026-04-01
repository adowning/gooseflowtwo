import type { User, Wallet } from '@cashflow/core';
import type { PrefixHandler } from '@cashflow/core/events/types';
import type { AbstractPlayer } from '../modules/arcade/services/players/AbstractPlayer';

export interface WebSocketData {
	userId: string;
	user: User;
	activeWallet: Wallet;
	gameSessionId: string;
	gameName: string;
	token: string;
	player?: AbstractPlayer;
	nolimitSessionKey?: string;
	messageQueue: Array<string | Buffer>;
	backendSocket?: WebSocket;
	pendingBet?: number;
	eventHandler?: PrefixHandler;
}

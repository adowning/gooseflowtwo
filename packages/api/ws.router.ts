/**
 * WebSocket Router that uses the native WebSocket API to control the WebSocket
 * @author Davood Najafi <davood@najafi.cc>
 */

import { auth, type CustomSessionData, eventBus, type PrefixHandler } from '@cashflow/core';
import type { Server, ServerWebSocket } from 'bun';
import type { AbstractPlayer } from './modules/arcade/services/players/AbstractPlayer';
import { BlackjackPlayer } from './modules/arcade/services/players/BlackjackPlayer';
import { KAPlayer } from './modules/arcade/services/players/KAPlayer';
import { RTPEngine } from './modules/arcade/services/RTPEngine';
import { WalletCache } from './modules/arcade/services/WalletCache';
import type { CreateSessionOptions } from './modules/gameSession';
import type { GameSessionService } from './modules/gameSession/gameSession.service';
import { gameSessionService } from './modules/gameSession/gameSession.service';
import {
	netgameHandler,
	netgameLocalHandler,
	nolimitService,
} from './modules/providers';
import type { WebSocketData } from './types/websocket';
import { type Logger, logger } from './utils/logger';

export type { WebSocketData } from './types/websocket';

interface WebSocketRouterDeps {
	gameSessionService: GameSessionService;
	logger: Logger;
}

export class WebSocketRouter {
	private readonly gameSessionService: GameSessionService;
	private readonly logger: Logger;

	private constructor(deps: WebSocketRouterDeps) {
		this.gameSessionService = deps.gameSessionService;
		this.logger = deps.logger;
	}

	static create(deps: WebSocketRouterDeps): WebSocketRouter {
		return new WebSocketRouter(deps);
	}

	/**
	 * Handles the WebSocket upgrade request.
	 * Returns `true` on successful upgrade, or a `Response` on failure.
	 */
	async upgrade(
		req: Request,
		server: Server<WebSocketData>,
		csession: CustomSessionData
	): Promise<true | false | Response> {
		const url = new URL(req.url);
		// 1. Auth check
		const result = await auth.api.getSession({
			headers: req.headers,
			returnHeaders: true,
		});

		if (!result.response) {
			return new Response('Unauthorized', { status: 401 });
		}
		let gameSession = this.gameSessionService.getActiveSessionByUserId(
			csession.user.id
		);
		const parsedGameName = req.url.split('://')[1]?.split(':')[1]?.split('?')[0];
		logger.debug(`[WS] Parsed gameName from URL: ${parsedGameName ?? 'FAILED - using unknown'}`);
		if (!gameSession) {
			// return new Response("Game Session not found", { status: 409 });
				const gameNameFromUrl = req.url
				.split('://')[1]?.split(':')[1]?.split('?')[0];
			const opts: CreateSessionOptions = {
				userId: csession.user.id,
				gameName: gameNameFromUrl ?? 'unknown',
				walletId: csession.user.activeWallet.id,
				token: csession.session.token as string,
				authSessionId: csession.session.id as string,
				operatorId: csession.operator.id as string,
			};
			gameSession = await this.gameSessionService.createGameSession(opts);
		}
		// Bun's server.upgrade() accepts standard Request directly
		const nolimitSessionKey = url.searchParams.get('data');
		const success = server.upgrade(req, {
			data: {
				userId: gameSession.user.id,
				user: gameSession.user,
				activeWallet: gameSession.activeWallet,
				gameSessionId: gameSession.gameSessionId,
				gameName: gameSession.gameName,
				token: gameSession.token,
				nolimitSessionKey: nolimitSessionKey || undefined,
				messageQueue: [],
			},
		});
		return success;
	}

	/**
	 * Returns the Bun WebSocket handler object with open/message/close/drain hooks.
	 */
	handlers(): {
		open: (ws: ServerWebSocket<WebSocketData>) => void;
		message: (
			ws: ServerWebSocket<WebSocketData>,
			message: string | ArrayBuffer | Uint8Array
		) => void;
		close: (
			ws: ServerWebSocket<WebSocketData>,
			code: number,
			reason: string
		) => void;
		drain: (ws: ServerWebSocket<WebSocketData>) => void;
		perMessageDeflate: boolean;
	} {
		const svc = this.gameSessionService;
		const logger = this.logger;

		return {
			async open(ws) {
				const { gameSessionId, user, gameName, token } = ws.data;
				// 1. Subscribe this socket to the global presence topic

				// 2. Register connection for reference counting
				let player: AbstractPlayer | undefined;
				//console.log("gameName ", gameName);
				if (gameName.endsWith('KA')) {
					player = new KAPlayer(ws);
					if (player.modSystem) {
						player.modSystem.userId = user.id;
						player.modSystem.gameName = gameName;
						player.modSystem.user = user;
						player.modSystem.sessionToken = token;
					}
					ws.data.player = player;

					const walletCache = WalletCache.getInstance();
					const activeSession = svc.getActiveSessionByUserId(gameSessionId);
					walletCache.loadWallet(user.id, token, activeSession);
					// const operatorFromDb = await db.query.operators.findFirst({
					//   where: { id: user.activeOperatorId },
					//   columns: {
					//     id: true,
					//     balance: true,
					//   },
					// });
					// if (operatorFromDb?.balance !== undefined) {
					//   walletCache.setOperatorBalance(
					//     operatorFromDb.id,
					//     Number(operatorFromDb.balance),
					//   );
					//   RTPEngine.setOperatorRTP(operatorFromDb.id, 85);
					// }
					const operatorBalance = await walletCache.getOperatorBalanceSafe(
						user.activeOperatorId
					);

					if (operatorBalance !== undefined) {
						RTPEngine.setOperatorRTP(user.activeOperatorId, 85);
					}
					svc.attachWs(gameSessionId, ws, player);
					player.start();
				} else if (gameName === 'Blackjack') {
					player = new BlackjackPlayer(ws);
					if (player.modSystem) {
						player.modSystem.userId = user.id;
						player.modSystem.gameName = gameName;
						player.modSystem.user = user;
						player.modSystem.sessionToken = token;
					}
					ws.data.player = player;

					const walletCache = WalletCache.getInstance();
					const activeSession = svc.getActiveSessionByUserId(gameSessionId);
					walletCache.loadWallet(user.id, token, activeSession);

					svc.attachWs(gameSessionId, ws, player);
					player.start();
				} else {
					if (gameName.endsWith('NG')) {
						netgameHandler.open(ws);
						netgameLocalHandler.open(ws);
						svc.attachWs(gameSessionId, ws);
					}
					if (gameName.endsWith('NLC')) {
						nolimitService.open(ws);
						svc.attachWs(gameSessionId, ws);
					} else {
						const handler: PrefixHandler = (_eventType: string, payload: unknown) => {
							try {
								ws.send(JSON.stringify(payload));
							} catch {
								// Ignore send errors
							}
						};
						ws.data.eventHandler = handler;
						// eventBus.onAny(handler);
						svc.attachWs(gameSessionId, ws);
					}
				}
			},

			message(ws, message) {
				const { gameSessionId, gameName } = ws.data;
				svc.touch(gameSessionId);
				if (gameName.endsWith('KA') || gameName === 'Blackjack') {
					ws.data.player?.handleMessage(message as ArrayBuffer | string);
				}
				if (gameName.endsWith('NLC')) {
					nolimitService.message(ws, message as string | Buffer);
				}
				if (gameName.endsWith('NG')) {
					netgameHandler.message(ws, message as string | Buffer);
				}
			},

			close(ws, code, reason) {
				const { gameSessionId, user, gameName } = ws.data;
				logger.info(
					`[WS] Disconnected: ${user.email} (session: ${gameSessionId}) code=${code} reason=${reason}`
				);

				svc.detachWs(gameSessionId);

				if (gameName.endsWith('KA') || gameName === 'Blackjack') {
					const walletCache = WalletCache.getInstance();
					walletCache.flush(user.id);
					ws.data.player?.cleanup();
				}
				if (gameName.endsWith('NLC')) {
					nolimitService.close(ws, code, reason);
				}
				if (gameName.endsWith('NG')) {
					netgameHandler.close(ws);
				}
				if (ws.data.eventHandler) {
					eventBus.offAny(ws.data.eventHandler);
				}
			},

			drain(ws) {
				logger.debug(`[WS] Backpressure relieved for ${ws.data.userId}`);
			},

			perMessageDeflate: true,
		};
	}
}

let _wsRouter: WebSocketRouter | null = null;

export const wsRouter = {
	get instance() {
		if (!_wsRouter) {
			_wsRouter = WebSocketRouter.create({ gameSessionService, logger });
		}
		return _wsRouter;
	},
	upgrade: (...args: Parameters<WebSocketRouter['upgrade']>) =>
		wsRouter.instance.upgrade(...args),
	handlers: (...args: Parameters<WebSocketRouter['handlers']>) =>
		wsRouter.instance.handlers(...args),
};

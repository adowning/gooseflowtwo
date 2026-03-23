/**
 * WebSocket Router that uses the native WebSocket API to control the WebSocket
 * @author Davood Najafi <davood@najafi.cc>
 */

import { type CustomSessionData, eventBus, type User, type Wallet } from "@cashflow/core";
import type { Server, ServerWebSocket } from "bun";
import type { AbstractPlayer } from "./modules/arcade/services/players/AbstractPlayer";
import { BlackjackPlayer } from "./modules/arcade/services/players/BlackjackPlayer";
import { KAPlayer } from "./modules/arcade/services/players/KAPlayer";
import { RTPEngine } from "./modules/arcade/services/RTPEngine";
import { WalletCache } from "./modules/arcade/services/WalletCache";
import type { CreateSessionOptions } from "./modules/gameSession";
import type { GameSessionService } from "./modules/gameSession/gameSession.service";
import { gameSessionService } from "./modules/gameSession/gameSession.service";
import { netgameHandler, netgameLocalHandler, nolimitService } from "./modules/providers";
import { type Logger, logger } from "./utils/logger";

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
  eventHandler?: (event: any) => void;
}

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
    csession: CustomSessionData,
  ): Promise<true | false | Response> {
    const url = new URL(req.url);
    // 1. Auth check
    // const result = await auth.api.getSession({
    //   headers: req.headers,
    //   returnHeaders: true,
    // })

    // if (!result.response) {
    //   return new Response('Unauthorized', { status: 401 })
    // }
    let gameSession = this.gameSessionService.getActiveSessionByUserId(csession.user.id);
    console.log(req.url.split("://")[1]!.split(":")[1]!.split("?")[0]);
    if (!gameSession) {
      // return new Response("Game Session not found", { status: 409 });
      const opts: CreateSessionOptions = {
        userId: csession.user.id,
        gameName: req.url.split("://")[1]!.split(":")[1]!.split("?")[0] as string,
        walletId: csession.user.activeWallet.id,
        token: csession.session.token as string,
        authSessionId: csession.session.id as string,
        operatorId: csession.operator.id as string,
      };
      gameSession = await this.gameSessionService.createGameSession(opts);
    }
    const rawReq = (req as any).raw || req;
    const nolimitSessionKey = url.searchParams.get("data");
    const success = server.upgrade(rawReq, {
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
    // // const userId = result.response.user.id
    // try {
    //   // 2. Validate game session
    //   let gameSessionId = url.searchParams.get("gameSessionId");
    //   let gameName = url.pathname.split("/")[2];
    //   if (
    //     gameName &&
    //     !gameName.endsWith("KA") &&
    //     !gameName.startsWith("nolimit") &&
    //     !gameName.startsWith("netgame")
    //   )
    //     gameName = gameName + "KA";
    //   if (gameName && gameName.startsWith("nolimit") || gameName && gameName.startsWith("netgame")) {
    //     gameName = gameName.split(":")[1];
    //   }
    //   let gameSession = this.gameSessionService.get(session.user.id!);
    //   // //console.log("gameSession ", gameSession);
    //   if (gameName?.includes("user")) gameName = "Lobby";
    //   // if (gameSessionId === 'lobby') {
    //   //console.log("trying ", gameName);
    //   gameSession = await this.gameSessionService.createGameSession({
    //     userId: session.user.id,
    //     gameName: gameName || "Lobby",
    //     token: session.session.token!,
    //     walletId: session.user.activeWalletId,
    //     operatorId: session.user.activeOperatorId,
    //     authSessionId: session.session.id!,
    //   });
    //   gameSessionId = gameSession?.gameSessionId;
    //   //console.log("lobby session", gameSessionId);
    //   // }
    //   if (!gameSessionId) {
    //     //console.log("no gameSessionID");
    //     return new Response("Bad Request: Missing gameSessionId", {
    //       status: 400,
    //     });
    //   }
    //   const activeSession = this.gameSessionService.get(gameSessionId);
    //   if (!activeSession) {
    //     //console.log("no active session");
    //     return new Response("Game session not found or expired", {
    //       status: 404,
    //     });
    //   }

    //   if (activeSession.userId !== session.user.id) {
    //     //console.log("bad ids not matching");
    //     return new Response("Forbidden: session does not belong to this user", {
    //       status: 403,
    //     });
    //   }

    //   // 3. Fetch full user record
    //   const [user] = await db
    //     .select()
    //     .from(users)
    //     .where(eq(users.id, session.user.id))
    //     .limit(1);

    //   if (!user) {
    //     //console.log("no user");
    //     return new Response("User not found", { status: 404 });
    //   }

    //   // 4. Fetch wallet for balance and operatorId
    //   const [wallet] = await db
    //     .select()
    //     .from(wallets)
    //     .where(eq(wallets.id, user.activeWalletId))
    //     .limit(1);

    //   if (!wallet) {
    //     //console.log("no wallet");
    //     return new Response("Wallet not found", { status: 404 });
    //   }

    //   // 5. Extract token from URL query params (WS upgrades don't have Authorization header)
    //   const token = url.searchParams.get("token") || "";

    //   // 6. Build composite user with balance + operatorId for legacy game handlers
    //   const compositeUser = {
    //     ...user,
    //     balance: wallet.creditBalance,
    //     operatorId: wallet.operatorId,
    //   };
    //   let messageQueue: string[] = [];
    //   let nolimitSessionKey;
    //   if (gameName && gameName.endsWith("NLC")) {
    //     nolimitSessionKey = url.searchParams.get("data");
    //   }
    //   //console.log('sesionkey ', nolimitSessionKey)
    //   if (nolimitSessionKey == null) nolimitSessionKey = undefined;
    //   // 7. Upgrade

    //   try {

    //     const rawReq = (req as any).raw || req;

    //     let success = false;
    //     try {
    //       success = server.upgrade(rawReq, {
    //         data: {
    //           userId: user.id,
    //           user: compositeUser,
    //           activeWallet: wallet,
    //           gameSessionId,
    //           gameName: activeSession.gameName,
    //           token,
    //           nolimitSessionKey,
    //           messageQueue,
    //         },
    //       });
    //     } catch (upgradeError: unknown) {
    //       console.log('UPGRADE EXCEPTION:', upgradeError);
    //       if (upgradeError instanceof Error && upgradeError.stack) {
    //         console.log('UPGRADE EXCEPTION stack:', upgradeError.stack);
    //       }
    //     }

    //     if (!success) {
    //       return new Response("WebSocket upgrade failed", { status: 500 });
    //     }

    //     return true;
    //   } catch (e) {
    //     console.log(e)
    //   }
    // } catch (e) {
    //   console.log(e);
    //   return false;
    // }
    // return false
  }

  /**
   * Returns the Bun WebSocket handler object with open/message/close/drain hooks.
   */
  handlers(): {
    open: (ws: ServerWebSocket<WebSocketData>) => void;
    message: (
      ws: ServerWebSocket<WebSocketData>,
      message: string | ArrayBuffer | Uint8Array,
    ) => void;
    close: (ws: ServerWebSocket<WebSocketData>, code: number, reason: string) => void;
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
        if (gameName.endsWith("KA")) {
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
          const operatorBalance = await walletCache.getOperatorBalanceSafe(user.activeOperatorId);

          if (operatorBalance !== undefined) {
            RTPEngine.setOperatorRTP(user.activeOperatorId, 85);
          }
          svc.attachWs(gameSessionId, ws, player);
          player.start();
        } else if (gameName === "Blackjack") {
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
          if (gameName.endsWith("NG")) {
            netgameHandler.open(ws);
            netgameLocalHandler.open(ws)j
            svc.attachWs(gameSessionId, ws);
          }
          if (gameName.endsWith("NLC")) {
            nolimitService.open(ws);
            svc.attachWs(gameSessionId, ws);
          } else {
            const handler = (event: any) => {
              try {
                ws.send(JSON.stringify(event));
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
        if (gameName.endsWith("KA") || gameName === "Blackjack") {
          ws.data.player?.handleMessage(message as ArrayBuffer | string);
        }
        if (gameName.endsWith("NLC")) {
          nolimitService.message(ws, message as any);
        }
        if (gameName === "CandyHeroesNG") {
          netgameHandler.message(ws as any, message as any);
          //netgameLocalHandler.message(ws as any, message as any);
        }
      },

      close(ws, code, reason) {
        const { gameSessionId, user, gameName } = ws.data;
        logger.info(
          `[WS] Disconnected: ${user.email} (session: ${gameSessionId}) code=${code} reason=${reason}`,
        );

        svc.detachWs(gameSessionId);

        if (gameName.endsWith("KA") || gameName === "Blackjack") {
          const walletCache = WalletCache.getInstance();
          walletCache.flush(user.id);
          ws.data.player?.cleanup();
        }
        if (gameName.endsWith("NLC")) {
          nolimitService.close(ws, code, reason);
        }
        if (gameName === "CandyHeroesNG") {
          netgameHandler.close(ws as any);
          //netgameLocalHandler.close(ws as any);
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
  upgrade: (...args: Parameters<WebSocketRouter["upgrade"]>) => wsRouter.instance.upgrade(...args),
  handlers: (...args: Parameters<WebSocketRouter["handlers"]>) =>
    wsRouter.instance.handlers(...args),
};

/**
 * Kickass WebSocket Proxy Controller
 *
 * Handles WebSocket connections for Kickass City games.
 * Acts as a proxy between the client and Kickass's demo server.
 *
 * Flow:
 * 1. Client connects to /ws/proxy?data=KEY
 * 2. We establish connection to Kickass backend with KEY
 * 3. Client sends RC4 encrypted messages
 * 4. We decrypt, validate/debit, forward to backend
 * 5. Backend sends LZW compressed responses
 * 6. We decompress, process bet, modify balance, re-compress, send to client
 */

import { env } from "@cashflow/core/config/server.env";
import { db } from "@cashflow/core/db";
import { repositories } from "@cashflow/core/db";
import type { ServerWebSocket } from "bun";
import type { WsAppData } from "../../../libs/context";
import { KAPlayer } from "../../arcade/services/players/KAPlayer";
import { RTPEngine } from "../../arcade/services/RTPEngine";
import { WalletCache } from "../../arcade/services/WalletCache";

// import { WalletCache } from './modules/arcade/services/wallet.cache';

// const TARGET_WS_URL = 'wss://demo.kickasscity.com/EjsGameWeb/ws/game?data=';

export interface MathConfig {
  minSafeSample: number; // When to start correcting (Prod: 2000, Dev: 10)
  fullStrengthCount: number; // When to be fully aggressive (Prod: 5000, Dev: 50)
  windowLimitCount: number; // When to reset memory (Prod: 50k, Dev: 100)
  correctionFactor: number; // How hard to correct (Standard: 0.5)
}

export const DEV_PROFILE: MathConfig = {
  minSafeSample: 10, // Kick in almost immediately
  fullStrengthCount: 50, // Full aggression after 50 shots
  windowLimitCount: 500, // Reset often
  correctionFactor: 0.8, // Over-correct to make it obvious in logs
};
// --- Logging ---
const debugLog = (message: string, ...args: unknown[]) => {
  if (env.NODE_ENV === "development") {
    console.log(`[KICKASS_WS] ${message}`, ...args);
  }
};

// const debugError = (message: string, ...args: unknown[]) => {
//     if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === undefined) {
//         console.error(`[KICKASS_WS_ERROR] ${message}`, ...args);
//     }
// };

/**
 * Kickass WebSocket Proxy Controller
 */
export const kickassWsController = {
  /**
   * Called when client WebSocket connection opens
   */
  async open(ws: ServerWebSocket<WsAppData>): Promise<void> {
    // const user = await userService.getCurrentUser(ws.data.userContext.user.id)
    const user = ws.data.userContext.user;
    const session = ws.data.userContext.activeGameSession;
    if (!session) throw new Error("no game session");
    const operator = await repositories.operator.findById(session.operatorId);

    if (!operator) throw new Error("no operator");

    const gameName = session.gameName;
    try {
      // 3. Verify Session via External API
      // const apiResponse = await fetch(
      //     `https://api.cashflowcasino.com/api/users/restart-session?token=${token}&gameName=${gameName + 'KA'}`
      // );
      // if (!apiResponse.ok) {
      //     console.error(
      //         "API Auth Failed:",
      //         apiResponse.status,
      //         apiResponse.statusText
      //     );
      //     ws.close(1008, "Unauthorized: Invalid Token");
      //     return;
      // }
      // const authData = await sessionService.restartSession(user as unknown as User, gameName + 'KA', {});
      // if (
      //     !authData.userId
      // ) {
      //     console.error("API Auth Invalid Response:", authData);
      //     ws.close(1008, "Unauthorized: No Active Session");
      //     return;
      // }
      // const session = authData;

      // Map API User to Composite User expected by Legacy Code
      // Legacy expects: user.balance (number), user.operator (object), user.shop (object)
      // const compositeUser = {
      //     ...user,
      //     balance: wallet.creditBalance, // Map UserBalance.realBalance to number
      //     operatorId: session.operatorId, // Ensure operatorId is top-level if needed
      //     operator: { id: session.operatorId }, // Mock operator object for legacy
      //     shop: { id: session.operatorId }, // Mock shop object for legacy
      // };
      console.log(`🔌 Connected: ${user.username} (ID: ${user.id}) playing ${gameName}`);
      if (!gameName) {
        ws.close(1008, "Unauthorized: No Game Name");
        return;
      }
      const player = new KAPlayer(ws);
      // Set player properties directly (no more modSystem)
      // player.userId = user.id;
      // player.gameName = gameName;
      // player.user = compositeUser; // Contains 'balance' and 'shop'

      // Initialize Wallet Service (Pre-warm buffer with Operator ID and Balance)
      if (session.operatorId) {
        const walletCache = WalletCache.getInstance();
        await walletCache.loadWallet(session.userId);

        const operatorFromDb = await db.query.operators.findFirst({
          where: { id: operator.id },
          columns: {
            id: true,
            balance: true,
          },
        });
        console.log("operatorFromDb", operatorFromDb);
        if (operatorFromDb?.balance !== undefined) {
          walletCache.setOperatorBalance(operatorFromDb.id, Number(operatorFromDb.balance));
        }
      }

      // Initialize RTP Engine
      // We need to import RTPEngine to use it here, or handle it in EconomyModule
      // For now, let's assume we can set it globally or per-session if we refactor RTPEngine
      // But RTPEngine is static. Let's add a static setter.

      RTPEngine.setOperatorRTP(operator.id, 85);
      if (env.NODE_ENV === "development") {
        // RTPEngine.configure({
        //     minSafeSample: 10,
        //     fullStrengthCount: 50,
        //     windowLimitCount: 500,
        //     correctionFactor: 0.8
        // });
      }

      ws.data.player = player;

      // Start Game Logic Immediately
      if (typeof (player as KAPlayer).start === "function") {
        (player as KAPlayer).start();
      }

      // Process any messages that were queued while player was initializing
      if (ws.data.messageQueue && ws.data.messageQueue.length > 0) {
        debugLog(`Processing ${ws.data.messageQueue.length} queued messages`);
        for (const queuedMessage of ws.data.messageQueue) {
          player.handleMessage(queuedMessage as ArrayBuffer | string);
        }
        ws.data.messageQueue = [];
      }
    } catch (err) {
      console.error("Handshake Error:", err);
      ws.close(1011, "Internal Server Error");
      return;
    }
  },

  /**
   * Called when client sends a message
   */
  async message(ws: ServerWebSocket<WsAppData>, message: string | Buffer) {
    const player = ws.data.player as KAPlayer | undefined;
    if (!player) {
      // Player not yet initialized, queue the message for later processing
      if (!ws.data.messageQueue) {
        ws.data.messageQueue = [];
      }
      ws.data.messageQueue.push(message);
      console.log(`Player not ready, queued message (queue size: ${ws.data.messageQueue.length})`);
      return;
    }
    player.handleMessage(message as ArrayBuffer | string);
  },

  /**
   * Called when client WebSocket connection closes
   */
  close(ws: ServerWebSocket<WsAppData>) {
    const player = ws.data.player as KAPlayer | undefined;
    if (player) {
      // Force save wallet on disconnect
      // WalletService.forceSave(ws.data.user.id);
      // const walletCache = WalletCache.getInstance();
      // walletCache.flushBets(ws.data.userId);
      // walletCache.flushLosses(ws.data.userId);

      player.cleanup();
    }
  },
};

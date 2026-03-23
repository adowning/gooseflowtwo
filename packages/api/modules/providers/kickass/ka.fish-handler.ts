//@ts-nocheck
/**
 * NetGame Fish Handler (Self-Hosted)
 *
 * Thin adapter that wires NetGame's JSON protocol to the shared fish engine.
 * Replaces the proxy to NetGame's servers.
 *
 * Flow:
 * 1. Client sends NetGame JSON
 * 2. decodeNetGame() → NormalizedInbound
 * 3. Engine processes → NormalizedOutbound
 * 4. encodeNetGame() → NetGame JSON back to client
 *
 * TODO: Implement missing functions: decodeNetGame, encodeNetGame,
 *       buildAPIVersionResponse, buildCheckBrokenGameResponse, buildAuthResponse
 */

import { eventBus } from "@cashflow/core";
import type { ServerWebSocket } from "bun";
import type { WebSocketData } from "../../..";
import { loggingService } from "../../../utils/logging";
import type { NormalizedInbound, NormalizedOutbound } from "../../arcade/engine/types";
import { packetUtils } from "./ka.protocol";

// ============================================================
// SESSION STATE
// ============================================================

interface PlayerSession {
  ws: ServerWebSocket<WebSocketData>;
  userId: string;
  roomId: string | null;
  balance: number;
  currency: string;
  lastActivity: number;
}

// ============================================================
// HANDLER
// ============================================================

class KAGameHandler {
  private sessions = new Map<string, PlayerSession>();
  private pendingBets = new Map<string, number>();

  // --- WebSocket Lifecycle ---

  open(ws: ServerWebSocket<WebSocketData>): void {
    const { user } = ws.data;
    const balance = ws.data.activeWallet?.creditBalance ?? 0;

    const session: PlayerSession = {
      ws,
      userId: user.id,
      roomId: null,
      balance,
      currency: "USD",
      lastActivity: Date.now(),
    };

    this.sessions.set(user.id, session);
    console.log(`[NetGameFish] Player connected: ${user.id}`);
  }

  message(ws: ServerWebSocket<WebSocketData>, raw: ArrayBuffer): void {
    // const msgStr = typeof raw === "string" ? raw : raw.toString()
    const { user } = ws.data;

    // System-level messages (not forwarded to engine)
    // const parsed = JSON.parse(msgStr)
    // const action = parsed.action
    const msg = packetUtils.DecodeMessage(raw);
    console.log(msg);
    const message = JSON.parse(msg);
    console.log(message);
    const action = message.action;

    switch (action) {
      case "APIVersionRequest":
        ws.send(buildAPIVersionResponse());
        return;

      case "CheckBrokenGameRequest":
        ws.send(buildCheckBrokenGameResponse(ws.data.gameSessionId));
        return;

      default:
        break;
    }

    // Decode to normalized type
    const normalized = decodeNetGame(msgStr);
    if (!normalized) {
      console.log(`[NetGameFish] Unhandled action: ${action}`);
      return;
    }

    // Inject userId from session
    normalized.userId = user.id;
    this.handleNormalized(ws, normalized);
  }

  close(ws: ServerWebSocket<WebSocketData>): void {
    const { user } = ws.data;
    const session = this.sessions.get(user.id);

    if (session?.roomId) {
      // Emit leave event to clean up room state
      eventBus.emit("fish.leave", { userId: user.id } as any);
    }

    this.sessions.delete(user.id);
    this.pendingBets.delete(user.id);
    console.log(`[NetGameFish] Player disconnected: ${user.id}`);
  }

  // --- Normalized Message Handling ---

  private handleNormalized(_ws: ServerWebSocket<WebSocketData>, msg: NormalizedInbound): void {
    const session = this.sessions.get(msg.userId);
    if (!session) return;

    session.lastActivity = Date.now();

    switch (msg.type) {
      case "auth": {
        this.handleAuth(session);
        break;
      }

      case "balance": {
        this.handleBalance(session);
        break;
      }

      case "join": {
        this.handleJoin(session, msg);
        break;
      }

      case "leave": {
        this.handleLeave(session);
        break;
      }

      case "fire": {
        this.handleFire(session, msg);
        break;
      }

      case "hit": {
        this.handleHit(session, msg);
        break;
      }

      case "ping": {
        this.handlePing(session, msg);
        break;
      }

      default: {
        // Forward to engine via event bus
        (eventBus as any).emit(`fish.${msg.type}`, msg);
        break;
      }
    }
  }

  private handleAuth(session: PlayerSession): void {
    // Subscribe to outbound events for this player
    const handler = (_eventType: string, payload: any) => {
      if (payload.userId === session.userId || payload.roomId === session.roomId) {
        const encoded = encodeNetGame(payload as NormalizedOutbound);
        try {
          session.ws.send(encoded);
        } catch {
          // Socket may be closed
        }
      }
    };

    eventBus.onPrefix("fish.", handler);

    // Send auth response with real balance
    session.ws.send(buildAuthResponse(session.balance, session.currency));
  }

  private handleBalance(session: PlayerSession): void {
    const encoded = encodeNetGame({
      type: "balance",
      userId: session.userId,
      balance: session.balance,
      credits: Math.round(session.balance * 100),
    });
    session.ws.send(encoded);
  }

  private handleJoin(session: PlayerSession, msg: NormalizedInbound & { type: "join" }): void {
    // Emit join to engine — engine handles room creation/assignment
    eventBus.emit("fish.join", {
      userId: session.userId,
      roomType: msg.roomType,
      pos: msg.pos,
    });

    session.roomId = `room_${msg.roomType}_0`; // Engine assigns actual room
  }

  private handleLeave(session: PlayerSession): void {
    eventBus.emit("fish.leave", {
      userId: session.userId,
    });
    session.roomId = null;
  }

  private handleFire(session: PlayerSession, msg: NormalizedInbound & { type: "fire" }): void {
    // Track bet for balance management
    this.pendingBets.set(session.userId, msg.bet);

    // Forward to engine
    eventBus.emit("fish.fire", {
      userId: session.userId,
      bulletId: msg.bulletId,
      bet: msg.bet,
      angle: msg.angle,
      lockFishId: msg.lockFishId,
    });

    // Log for analytics
    loggingService.saveNetGameAction(
      session.userId,
      "fish-game",
      "fish-game",
      "FishGameFire",
      { action: "FishGameFire", data: { bullet: msg } } as any,
      undefined,
      msg.bet,
      0,
    );
  }

  private handleHit(session: PlayerSession, msg: NormalizedInbound & { type: "hit" }): void {
    eventBus.emit("fish.hit", {
      userId: session.userId,
      bulletId: msg.bulletId,
      fishSerials: msg.fishSerials,
    });
  }

  private handlePing(session: PlayerSession, msg: NormalizedInbound & { type: "ping" }): void {
    const encoded = encodeNetGame({
      type: "pong",
      userId: session.userId,
      serverTime: Date.now(),
      clientTime: msg.clientTime,
    });
    session.ws.send(encoded);
  }
}

export const kickassWsController = new KAGameHandler();

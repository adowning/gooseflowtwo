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
import type { WebSocketData } from "../../../types/websocket";
import { loggingService } from "../../../utils/logging";
import type { NormalizedInbound, NormalizedOutbound } from "../../arcade/engine/types";
import { checkHeartBeat, PacketUtils, handleHandshake } from "./ka.protocol";
import { buildAPIVersionResponse, buildAuthResponse, buildCheckBrokenGameResponse, decodeNetGame, encodeNetGame } from "../netgame/netgame.protocol";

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
  private messageCount = 0
  // --- WebSocket Lifecycle ---

  protected async handleMessage() {
    // this.gameCommand = data.action;
    // switch (this.gameCommand) {
    //   case "heart":
    //     await this.Ping(data);
    //     break;
    //   case "connector.accountHandler.twLogin":
    //     await this.Login(data);
    //     break;
    //   case "playerControl.tableHandler.searchTableAndJoin":
    //     await this.EnterRoom(data);
    //     break;
    //   case "connector.accountHandler.onPingBalance":
    //     await this.Ping(data);
    //     break;
    //   case "fishHunter.areaHandler.onFire":
    //     await this.Fire(data);
    //     break;
    //   case "playerControl.areaHandler.onCollider":
    //     await this.Hit(data);
    //     break;
    //   case "areaFishControl.fishHandler.fetchFishInfo":
    //     await this.Info(data);
    //     break;
    //   case "fishHunter.areaHandler.onUpdateCannon":
    //     await this.ChangeBet(data);
    //     break;
    //   case "playerControl.tableHandler.leaveTable":
    //     await this.ExitRoom(data);
    //     break;
    //   default:
    //     break;
    // }
  }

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

  message(ws: ServerWebSocket<WebSocketData>, raw: ArrayBuffer | string): void {
    // const msgStr = typeof raw === "string" ? raw : raw.toString()
    this.messageCount = this.messageCount + 1

    const { user } = ws.data;
    let messageView: Int8Array;
    let msgStr: string;

    if (typeof raw === "string") {
      // Should not happen in Bun websocket binary mode usually, but safety check
      msgStr = raw;
      messageView = new Int8Array(PacketUtils.EncodeMessage(raw));
    } else {
      messageView = new Int8Array(raw);
      msgStr = PacketUtils.DecodeMessage(raw);
    }
    let carryOn = true
    if (this.messageCount === 1) {
      carryOn = handleHandshake(ws, ws.data.gameName)
    }
    carryOn = checkHeartBeat(messageView, msgStr, ws)

    if (!carryOn) {
      return
    }
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(msgStr);
    } catch {
      throw new Error('ack!')
    }

    switch (data.action) {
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
      console.log(`[NetGameFish] Unhandled action: ${data.action}`);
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
      eventBus.emit("fish.leave", { userId: user.id });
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
        eventBus.emit(`fish.${msg.type}`, msg);
        break;
      }
    }
  }

  private handleAuth(session: PlayerSession): void {
    // Subscribe to outbound events for this player
    const handler = (_eventType: string, payload: unknown) => {
      const p = payload as { userId?: string; roomId?: string | null };
      if (p.userId === session.userId || p.roomId === session.roomId) {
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
      { action: "FishGameFire", data: { bullet: msg } },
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

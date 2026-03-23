/**
 * NetGame Protocol Adapter
 *
 * Converts NetGame's JSON WebSocket protocol to/from normalized fish game types.
 * This is a thin adapter — no game logic, just wire format conversion.
 *
 * NetGame protocol: JSON messages with {action, data, sesId, result}
 * Normalized: Standardized types defined in arcade/engine/types.ts
 */

import type {
  NormalizedAuth,
  NormalizedFire,
  NormalizedHit,
  NormalizedInbound,
  NormalizedJoinRoom,
  NormalizedLeaveRoom,
  NormalizedOutbound,
  NormalizedPing,
  // NormalizedChangeBet,
  // OutboundLogin,
  // OutboundBalance,
  // OutboundRoomInfo,
  // OutboundSpawn,
  // OutboundRemove,
  // OutboundCapture,
  // OutboundFire,
  // OutboundPong,
  // OutboundError,
  // SpawnedFish,
  // PlayerInfo,
} from "../../arcade/engine/types";

// ============================================================
// NETGAME RAW TYPES (what comes over the wire)
// ============================================================

interface NetGameMessage {
  action: string;
  sesId?: string | false;
  result?: boolean;
  data?: Record<string, unknown>;
}

interface NetGameSpawnFish {
  born_time: number;
  life_time: number;
  path_id: number;
  serial: string;
  start_point: { x: number; y: number };
  type: number;
  velocity: number;
}

interface NetGamePlayerInfo {
  balance: string;
  credits: number;
  coin_value: number;
  bet: number;
  cannon_config_id: number;
  cannon_kind: number;
  seat: number;
  user_id: string;
  username: string;
}

interface NetGameRoute {
  id: number;
  positions: Array<{ x: number; y: number }>;
}

// interface NetGamePayout {
//   id: number;
//   mask: number;
//   pays: number[];
// }

// ============================================================
// DECODER: NetGame JSON → Normalized Inbound
// ============================================================

/**
 * Decode a raw NetGame WebSocket message into a normalized inbound event.
 * Returns null if the message is a system-level response (not a game action).
 */
export function decodeNetGame(raw: string): NormalizedInbound | null {
  let msg: NetGameMessage;
  try {
    msg = JSON.parse(raw) as NetGameMessage;
  } catch {
    return null;
  }

  const data = msg.data as Record<string, unknown> | undefined;

  switch (msg.action) {
    case "APIVersionRequest": {
      // Pass-through — handled by the handler, not the engine
      return null;
    }

    case "CheckBrokenGameRequest": {
      return null;
    }

    case "AuthRequest": {
      const authData = data as { accessCode?: unknown; gameId?: unknown };
      return {
        type: "auth",
        userId: String(authData.accessCode ?? ""),
        gameId: String(authData.gameId ?? ""),
      } satisfies NormalizedAuth;
    }

    case "BalanceRequest": {
      return {
        type: "balance",
        userId: "", // Handler fills this in from session
      };
    }

    case "FishGameRequestTableList": {
      return null;
    }

    case "FishGameJoinTable": {
      const joinData = data as { board_id?: number; seat?: number };
      const boardId = joinData.board_id ?? 0;
      return {
        type: "join",
        userId: "", // Handler fills from session
        roomType: boardId,
        pos: joinData.seat,
      } satisfies NormalizedJoinRoom;
    }

    case "FishGameDropFromTable": {
      return {
        type: "leave",
        userId: "",
      } satisfies NormalizedLeaveRoom;
    }

    case "FishGameFire": {
      const fireData = data as { bullet?: { bullet_id?: number; bet?: number; x?: number; target_serial?: number } };
      const bullet = fireData.bullet;
      if (!bullet) return null;
      return {
        type: "fire",
        userId: "",
        bulletId: bullet.bullet_id ?? 0,
        bet: Number(bullet.bet ?? 0),
        angle: Number(bullet.x ?? 0), // NetGame sends angle as x coord
        lockFishId: bullet.target_serial,
      } satisfies NormalizedFire;
    }

    case "FishGameHit": {
      const hitData = data as { request?: { targets?: { serial: unknown }[]; bullet_id?: number } };
      const targets = hitData.request?.targets;
      const fishSerials: string[] = [];
      if (Array.isArray(targets)) {
        for (const t of targets) {
          fishSerials.push(String(t.serial));
        }
      }
      return {
        type: "hit",
        userId: "",
        bulletId: hitData.request?.bullet_id ?? 0,
        fishSerials,
      } satisfies NormalizedHit;
    }

    case "FishGamePing": {
      const pingData = data as { client_time?: unknown };
      return {
        type: "ping",
        userId: "",
        clientTime: Number(pingData.client_time ?? Date.now()),
      } satisfies NormalizedPing;
    }

    case "SyncTime": {
      const syncData = data as { client_time?: unknown };
      return {
        type: "ping",
        userId: "",
        clientTime: Number(syncData.client_time ?? Date.now()),
      } satisfies NormalizedPing;
    }

    default:
      return null;
  }
}

// ============================================================
// ENCODER: Normalized Outbound → NetGame JSON
// ============================================================

/**
 * Encode a normalized outbound event into a NetGame JSON string.
 */
export function encodeNetGame(msg: NormalizedOutbound): string {
  switch (msg.type) {
    case "login": {
      return JSON.stringify({
        action: "AuthResponse",
        result: true,
        sesId: false,
        data: {
          accountData: {
            balance: msg.balance,
            credits: msg.credits,
            currency: msg.currency,
            activeBet: 1,
            activeCoinValue: msg.denom,
            availableBets: msg.betLevels,
            availableCoinValues: [msg.denom],
            availableLines: [1],
            betMultiplier: 1.0,
            clientInfo: { maxWin: 1000 },
            rtp: "0.00",
          },
          gameData: {
            fish_custom_data: [], // Will be populated from path library
            player_id: 0,
          },
        },
      });
    }

    case "balance": {
      return JSON.stringify({
        action: "BalanceResponse",
        result: true,
        sesId: false,
        data: {
          balance: msg.balance,
          credits: msg.credits,
        },
      });
    }

    case "roomInfo": {
      const playersInfo: NetGamePlayerInfo[] = msg.players.map((p) => ({
        balance: "0",
        credits: 0,
        coin_value: 0.01,
        bet: p.betLevel,
        cannon_config_id: 0,
        cannon_kind: 0,
        seat: p.pos,
        user_id: p.userId,
        username: p.username,
      }));

      const routes: NetGameRoute[] = msg.paths.map((p) => ({
        id: p.id,
        positions: p.x.map((x, i) => ({ x, y: p.y[i] ?? 0 })),
      }));

      const fishes: NetGameSpawnFish[] = msg.fishes.map((f) => ({
        born_time: f.age ?? 0,
        life_time: f.lifeTime,
        path_id: f.pathId,
        serial: f.serial,
        start_point: f.startPoint,
        type: f.type,
        velocity: f.velocity,
      }));

      return JSON.stringify({
        action: "FishGameJoinTable",
        result: true,
        sesId: false,
        data: {
          board: { board_id: msg.roomType },
          players_info: playersInfo,
          fishes: fishes,
          fishes_with_custom_data: [],
          routes: routes,
          goldPool: msg.goldPool,
        },
      });
    }

    case "spawn": {
      const fishes: NetGameSpawnFish[] = msg.fishes.map((f) => ({
        born_time: f.age ?? 0,
        life_time: f.lifeTime,
        path_id: f.pathId,
        serial: f.serial,
        start_point: f.startPoint,
        type: f.type,
        velocity: f.velocity,
      }));

      return JSON.stringify({
        action: "FishGameSpawnFish",
        result: true,
        sesId: false,
        data: {
          damaged_fishes: [],
          fishes: fishes,
          fishes_with_custom_data: [],
        },
      });
    }

    case "remove": {
      return JSON.stringify({
        action: "FishGameRemoveFish",
        result: true,
        sesId: false,
        data: {
          serials: msg.serials,
        },
      });
    }

    case "fire": {
      return JSON.stringify({
        action: "FishGameFire",
        result: true,
        sesId: false,
        data: {
          seat: msg.pos,
          bullet: {
            bullet_id: msg.bulletId,
            x: msg.angle,
            y: 0,
          },
        },
      });
    }

    case "capture": {
      const winAmount = msg.totalWin;
      return JSON.stringify({
        action: "FishGameHit",
        result: true,
        sesId: false,
        data: {
          winAmount,
          players_info: [
            {
              seat: msg.pos,
              balance: msg.newBalance.toFixed(2),
              credits: Math.round(msg.newBalance * 100),
            },
          ],
        },
      });
    }

    case "pong": {
      return JSON.stringify({
        action: "SyncTime",
        result: true,
        sesId: false,
        data: {
          client_time: String(msg.clientTime),
          server_time: String(msg.serverTime),
        },
      });
    }

    case "error": {
      return JSON.stringify({
        action: "Error",
        result: false,
        sesId: false,
        data: {
          code: msg.code,
          message: msg.message,
        },
      });
    }

    case "playerJoin":
    case "playerLeave":
    case "pool":
    case "sceneReady":
    case "sceneSwitch":
    case "tide":
    case "bomb": {
      // These are broadcasts — encode as custom NetGame messages
      // The client may not have handlers for all of these,
      // but they're useful for multiplayer features
      return JSON.stringify({
        action: `FishGame${msg.type.charAt(0).toUpperCase() + msg.type.slice(1)}`,
        result: true,
        sesId: false,
        data: msg,
      });
    }

    default:
      return JSON.stringify({
        action: "Error",
        result: false,
        data: { code: "UNKNOWN", message: "Unknown outbound type" },
      });
  }
}

// ============================================================
// HELPERS
// ============================================================

/**
 * Build a NetGame auth response with balance injection.
 * Used during the session handshake.
 */
export function buildAuthResponse(
  balance: number,
  currency: string = "USD",
  betLevels: number[] = [1, 2, 3, 4, 5, 10, 15, 20, 30, 40, 50, 100],
): string {
  return JSON.stringify({
    action: "AuthResponse",
    result: true,
    sesId: false,
    data: {
      accountData: {
        balance,
        credits: Math.round(balance * 100),
        currency,
        activeBet: 1,
        activeCoinValue: 0.01,
        availableBets: betLevels,
        availableCoinValues: [0.01],
        availableLines: [1],
        betMultiplier: 1.0,
        clientInfo: { maxWin: 1000 },
        defaultBetExists: "0",
        mathVersion: "",
        rtp: "0.00",
        sweepMode: false,
      },
      gameData: {
        fish_custom_data: [],
        player_id: 0,
        routes: [],
        payouts: [],
      },
    },
  });
}

/**
 * Build a NetGame API version response.
 */
export function buildAPIVersionResponse(): string {
  return JSON.stringify({
    action: "APIVersionResponse",
    result: true,
    sesId: false,
    data: {
      router: "v3.17",
      transportConfig: { reconnectTimeout: 15000 },
    },
  });
}

/**
 * Build a NetGame check broken game response.
 */
export function buildCheckBrokenGameResponse(sessionId: string): string {
  return JSON.stringify({
    action: "CheckBrokenGameResponse",
    data: { restoredGameId: -1 },
    result: true,
    sesId: sessionId,
  });
}

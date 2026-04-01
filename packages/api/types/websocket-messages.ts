/**
 * WebSocket Message Type Definitions
 *
 * Typed interfaces for all WebSocket message types used across the platform.
 * Separated into inbound (client → server) and outbound (server → client) messages.
 *
 * @module @cashflow/api/types
 */

import type {
  NormalizedInbound,
  NormalizedOutbound,
} from "../modules/arcade/engine/types";
import type {
  NetGameRequest,
  NetGameResponse,
} from "../modules/providers/netgame/netgame.types";
import type {
  NolimitClientMessage,
  NolimitRefreshResponse,
  NolimitServerMessage,
} from "../modules/providers/nolimit/nolimit.types";
import type {
  BetAmount,
  BlackjackGameType,
  Card,
  FairData,
  GameState,
  PlayerBet,
} from "@cashflow/core";

export { type NormalizedInbound, type NormalizedOutbound } from "../modules/arcade/engine/types";

export type FishGameInboundMessage = NormalizedInbound;
export type FishGameOutboundMessage = NormalizedOutbound;

export interface BlackjackJoinData {
  table: number;
  seat: number;
}

export interface BlackjackBetData {
  table: number;
  bets: Array<{ seat: number; amount: BetAmount }>;
}

export interface BlackjackClearData {
  table: number;
}

export interface BlackjackInsuranceData {
  table: number;
  insurance: boolean;
}

export interface BlackjackHitData {
  table: number;
  seat: number;
}

export interface BlackjackStandData {
  table: number;
  seat: number;
}

export interface BlackjackSplitData {
  table: number;
  seat: number;
}

export interface BlackjackDoubleData {
  table: number;
  seat: number;
}

export interface BlackjackGetDataData {}

export type BlackjackInboundMessage =
  | { type: "blackjack.join"; data: BlackjackJoinData }
  | { type: "blackjack.bet"; data: BlackjackBetData }
  | { type: "blackjack.clear"; data: BlackjackClearData }
  | { type: "blackjack.insurance"; data: BlackjackInsuranceData }
  | { type: "blackjack.hit"; data: BlackjackHitData }
  | { type: "blackjack.stand"; data: BlackjackStandData }
  | { type: "blackjack.split"; data: BlackjackSplitData }
  | { type: "blackjack.double"; data: BlackjackDoubleData }
  | { type: "blackjack.getData"; data: BlackjackGetDataData };

export interface BlackjackPlayerInfo {
  seat: number;
  user: {
    id: string;
    username: string;
    avatar?: string;
    balance?: number;
  };
  bet: PlayerBet | null;
}

export interface BlackjackTableData {
  table: number;
  game: {
    id: string;
    type: BlackjackGameType;
    state: GameState | "pending";
    dealerCards: Card[];
    fair: FairData;
    updatedAt: Date;
  };
  players: BlackjackPlayerInfo[];
  playersPos: number | null;
}

export type BlackjackOutboundMessage =
  | { type: "blackjack.table"; data: BlackjackTableData }
  | { type: "blackjack.error"; data: { code: string; message: string } };

export type NolimitInboundMessage = NolimitClientMessage;
export type NolimitOutboundMessage = NolimitServerMessage | NolimitRefreshResponse;

export { type NolimitServerMessage, type NolimitRefreshResponse } from "../modules/providers/nolimit/nolimit.types";

export type NetGameInboundMessage = NetGameRequest;
export type NetGameOutboundMessage = NetGameResponse;

export {
  type NetGameRequest,
  type NetGameResponse,
  type NetGameMessage,
} from "../modules/providers/netgame/netgame.types";

export type WebSocketInboundMessage =
  | { source: "fish_game"; message: FishGameInboundMessage }
  | { source: "blackjack"; message: BlackjackInboundMessage }
  | { source: "nolimit"; message: NolimitInboundMessage }
  | { source: "netgame"; message: NetGameInboundMessage };

export type WebSocketOutboundMessage =
  | { source: "fish_game"; message: FishGameOutboundMessage }
  | { source: "blackjack"; message: BlackjackOutboundMessage }
  | { source: "nolimit"; message: NolimitOutboundMessage }
  | { source: "netgame"; message: NetGameOutboundMessage };

export interface BalanceUpdateData {
  balance: number;
  credits: number;
  delta?: number;
  reason?: string;
}

export interface ErrorData {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ConnectionMetadata {
  gameSessionId: string;
  gameName: string;
  userId: string;
}

export type CommonOutboundMessage =
  | { type: "balance_update"; data: BalanceUpdateData }
  | { type: "error"; data: ErrorData }
  | { type: "connection_metadata"; data: ConnectionMetadata };

export function isFishGameMessage(msg: WebSocketInboundMessage): msg is { source: "fish_game"; message: FishGameInboundMessage } {
  return msg.source === "fish_game";
}

export function isBlackjackMessage(msg: WebSocketInboundMessage): msg is { source: "blackjack"; message: BlackjackInboundMessage } {
  return msg.source === "blackjack";
}

export function isNolimitMessage(msg: WebSocketInboundMessage): msg is { source: "nolimit"; message: NolimitInboundMessage } {
  return msg.source === "nolimit";
}

export function isNetGameMessage(msg: WebSocketInboundMessage): msg is { source: "netgame"; message: NetGameInboundMessage } {
  return msg.source === "netgame";
}

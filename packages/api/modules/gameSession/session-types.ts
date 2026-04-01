import type { GameSessionWithGame, User, VipInfo, Wallet } from "@cashflow/core";
import type { ServerWebSocket } from "bun";
import type { WebSocketData } from "../../types/websocket";
import type { AbstractPlayer } from "../arcade/services/players/AbstractPlayer";

/**
 * Core session identity - minimal fields needed to identify a session
 */
export interface SessionIdentity {
  gameSessionId: string;
  userId: string;
  gameId: string;
}

/**
 * Session metadata - game-related info that rarely changes
 */
export interface SessionMetadata {
  gameName: string;
  gameVersion: string;
  developer: string;
  operatorId: string;
  /** Bet levels available for the current game (set during provider authenticate) */
  betLevels: string[];
}

/**
 * Session state - fields that change frequently
 */
export interface SessionState {
  lastActivityAt: number;
  disconnectedAt: number | null;
}

/**
 * Session references - pointers to external resources
 */
export interface SessionReferences {
  activeWallet: Wallet;
  ws: ServerWebSocket<WebSocketData> | null;
  player: AbstractPlayer | null;
  gameSession: GameSessionWithGame | null;
  vipInfo: VipInfo | null;
  user: User;
  authSessionId: string | null;
  token: string;
}

/**
 * Active session combining all aspects
 */
export interface ActiveSession
  extends SessionIdentity, SessionMetadata, SessionState, SessionReferences {}

/**
 * Simplified presence entry for broadcasting
 */
export interface PresenceEntry {
  gameSessionId: string;
  userId: string;
  gameName: string;
  gameId: string;
  connectedVia: "ws" | "http";
  lastActivityAt: number;
}

/**
 * Options for creating a new session
 */
export interface CreateSessionOptions {
  userId: string;
  gameName: string;
  walletId: string;
  token: string;
  authSessionId: string | null;
  operatorId: string;
  player?: AbstractPlayer;
}

/**
 * Timeout configuration
 */
export interface TimeoutConfig {
  inactivityMs: number;
  reconnectGraceMs: number;
  sweepIntervalMs: number;
}

/**
 * Default timeout configuration
 */
export const DEFAULT_TIMEOUT_CONFIG: TimeoutConfig = {
  inactivityMs: 5 * 60 * 1000, // 5 minutes
  reconnectGraceMs: 60 * 1000, // 1 minute
  sweepIntervalMs: 15 * 1000, // 15 seconds
};

/**
 * Presence topic constant
 */
export const PRESENCE_TOPIC = "presence";

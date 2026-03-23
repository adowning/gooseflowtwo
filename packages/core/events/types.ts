/**
 * Event type definitions for the Cashflow event bus.
 * @module @cashflow/core/events
 */

import type { ActionResponse, TableUpdateResponse } from "../config/blackjack";

// ============================================
// SESSION EVENTS
// ============================================

export type SessionEventType = "session.invalidated" | "user.online" | "user.offline";

export interface SessionInvalidatedPayload {
  userId: string;
  operatorId?: string;
  sessionId: string;
  reason: string;
}

export interface UserOnlinePayload {
  userId: string;
  operatorId: string;
  avatar: string;
  username: string;
  activeGameSessionId: string;
}

export interface UserOfflinePayload {
  userId: string;
  operatorId: string;
}

// ============================================
// GAMEPLAY EVENTS
// ============================================

export interface SessionUpdatePayload {
  userId: string;
  operatorId: string;
  gameId: string;
  gameName: string;
  avatar: string;
  username: string;
  activeGameSessionId: string;
}

// ============================================
// VIP EVENTS
// ============================================

export interface XpIncreasePayload {
  userId: string;
  oldXp: number;
  newXp: number;
  xpEarned: number;
  levelUp: boolean;
  newLevel: number;
  oldLevel: number;
  rankUp: boolean;
  percentToNextLevel: number;
}

// ============================================
// WALLET EVENTS
// ============================================

export interface WalletBalanceUpdatedPayload {
  oldBalance: number;
  newBalance: number;
  userId: string;
  operatorId?: string;
  delta: number;
  reason?: string;
}

export interface WalletInsufficientFundsPayload {
  userId: string;
  requiredAmount: number;
  currentBalance: number;
}

// ============================================
// FINANCIAL EVENTS
// ============================================

export interface DepositCompletedPayload {
  userId: string;
  operatorId: string;
  amountCents: number;
  bonusCents: number;
  depositId: string;
  username?: string;
  avatar?: string;
}

export interface WithdrawalCompletedPayload {
  userId: string;
  operatorId: string;
  amountCents: number;
  withdrawalId: string;
  username?: string;
  avatar?: string;
}

// ============================================
// CHAT EVENTS
// ============================================

export interface ChatMessagePayload {
  messageId: string;
  channelId: string | null;
  channelType: "channel" | "dm";
  dmKey: string | null;
  senderId: string;
  senderUsername: string;
  senderAvatar: string | null;
  content: string;
  createdAt: string;
  targetUserId?: string;
}

// ============================================
// ERROR EVENTS
// ============================================

export type SessionExpiredPayload = {};

// ============================================
// FISH GAME PAYLOADS
// ============================================

export interface FishAuthPayload {
  userId: string;
  gameId: string;
}

export interface FishBalancePayload {
  userId: string;
  balance: number;
  credits: number;
}

export interface FishJoinPayload {
  userId: string;
  roomType: number;
  pos?: number;
}

export interface FishLeavePayload {
  userId: string;
}

export interface FishFirePayload {
  userId: string;
  bulletId: number;
  bet: number;
  angle: number;
  lockFishId?: number;
}

export interface FishHitPayload {
  userId: string;
  bulletId: number;
  fishSerials: string[];
}

export interface FishBombPayload {
  userId: string;
  bombId: number;
  fishSerials: string[];
}

export interface FishPingPayload {
  userId: string;
  clientTime: number;
}

export interface FishChangeBetPayload {
  userId: string;
  betLevel: number;
}

export interface FishChangeWeaponPayload {
  userId: string;
  weaponIndex: number;
}

export interface FishLoginPayload {
  userId: string;
  balance: number;
  credits: number;
  currency: string;
  betLevels: number[];
  denom: number;
}

export interface FishSpawnPayload {
  roomId: string;
  fishes: Array<{
    serial: string;
    type: number;
    pathId: number;
    startPoint: { x: number; y: number };
    velocity: number;
    lifeTime: number;
    score: number;
  }>;
}

export interface FishRemovePayload {
  roomId: string;
  serials: string[];
}

export interface FishCapturePayload {
  roomId: string;
  pos: number;
  bulletId: number;
  results: Array<{
    serial: string;
    killed: boolean;
    winAmount: number;
  }>;
  totalWin: number;
  newBalance: number;
}

export interface FishPoolPayload {
  roomId: string;
  goldPool: number;
}

export interface FishPlayerJoinPayload {
  roomId: string;
  pos: number;
  userId: string;
  username: string;
}

export interface FishPlayerLeavePayload {
  roomId: string;
  pos: number;
}

export interface FishSceneReadyPayload {
  roomId: string;
  secondsUntilSwitch: number;
}

export interface FishSceneSwitchPayload {
  roomId: string;
  sceneId: number;
}

export interface FishTidePayload {
  roomId: string;
  paths: Array<{ id: number; kind: number }>;
}

export interface FishPongPayload {
  userId: string;
  serverTime: number;
  clientTime: number;
}

export interface FishErrorPayload {
  userId: string;
  code: string;
  message: string;
}

// ============================================
// EVENT PAYLOADS MAP
// ============================================

export interface EventPayloads {
  "session.invalidated": SessionInvalidatedPayload;
  "user.online": UserOnlinePayload;
  "user.offline": UserOfflinePayload;

  "session.update": SessionUpdatePayload;

  "vip.xp_increase": XpIncreasePayload;

  "wallet.balance_updated": WalletBalanceUpdatedPayload;
  "wallet.insufficient_funds": WalletInsufficientFundsPayload;

  "deposit.completed": DepositCompletedPayload;
  "withdrawal.completed": WithdrawalCompletedPayload;

  "chat.message": ChatMessagePayload;

  "gameplay.bet": WalletBalanceUpdatedPayload;
  "gameplay.collect": WalletBalanceUpdatedPayload;
  "gameplay.nsf": WalletInsufficientFundsPayload;
  "gameplay.lower_bet": WalletInsufficientFundsPayload;

  "error.session_expired": SessionExpiredPayload;

  // ============================================
  // GAME BLACKJACK EVENTS (Server → Client WS)
  // ============================================
  "game:blackjack.table": TableUpdateResponse;
  "game:blackjack.join": ActionResponse;
  "game:blackjack.bet": ActionResponse;
  "game:blackjack.clear": ActionResponse;
  "game:blackjack.insurance": ActionResponse;
  "game:blackjack.hit": ActionResponse;
  "game:blackjack.stand": ActionResponse;
  "game:blackjack.split": ActionResponse;
  "game:blackjack.double": ActionResponse;

  // ============================================
  // OPERATOR EVENTS (Client-local remappings from SSE)
  // ============================================
  "operator:balance_updated": WalletBalanceUpdatedPayload;
  "operator:deposit_completed": DepositCompletedPayload;
  "operator:withdrawal_completed": WithdrawalCompletedPayload;
  "operator:user_online": UserOnlinePayload;
  "operator:user_offline": UserOfflinePayload;
  "operator:session_update": SessionUpdatePayload;

  // ============================================
  // BET EVENTS
  // ============================================
  "bet.won": Record<string, never>;

  // ============================================
  // BLACKJACK CLIENT->SERVER MESSAGES (WS send)
  // These are outbound messages, not event bus events
  // ============================================
  "blackjack.getData": unknown;
  "blackjack.join": unknown;
  "blackjack.bet": unknown;
  "blackjack.clear": unknown;
  "blackjack.insurance": unknown;
  "blackjack.hit": unknown;
  "blackjack.stand": unknown;
  "blackjack.split": unknown;
  "blackjack.double": unknown;

  // ============================================
  // FISH GAME EVENTS (Normalized)
  // ============================================

  // Inbound: Player → Engine
  "fish.auth": FishAuthPayload;
  "fish.balance": FishBalancePayload;
  "fish.join": FishJoinPayload;
  "fish.leave": FishLeavePayload;
  "fish.fire": FishFirePayload;
  "fish.hit": FishHitPayload;
  "fish.ping": FishPingPayload;
  "fish.bomb": FishBombPayload;
  "fish.changeBet": FishChangeBetPayload;
  "fish.changeWeapon": FishChangeWeaponPayload;

  // Outbound: Engine → Player
  "fish.login": FishLoginPayload;
  "fish.spawn": FishSpawnPayload;
  "fish.remove": FishRemovePayload;
  "fish.capture": FishCapturePayload;
  "fish.pool": FishPoolPayload;
  "fish.playerJoin": FishPlayerJoinPayload;
  "fish.playerLeave": FishPlayerLeavePayload;
  "fish.sceneReady": FishSceneReadyPayload;
  "fish.sceneSwitch": FishSceneSwitchPayload;
  "fish.tide": FishTidePayload;
  "fish.pong": FishPongPayload;
  "fish.error": FishErrorPayload;
}

// ============================================
// TYPE UTILITIES
// ============================================

export type PayloadFor<T extends keyof EventPayloads> = EventPayloads[T];

export type EventHandler<T extends keyof EventPayloads> = (
  payload: EventPayloads[T],
) => void | Promise<void>;

export type PrefixHandler = (eventType: string, payload: unknown) => void | Promise<void>;

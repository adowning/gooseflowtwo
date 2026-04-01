/**
 * Zod schemas for event payload runtime validation.
 * @module @cashflow/core/events/schemas
 */

import { z } from "zod";
import {
  CardSchema,
  PlayerSchema,
  PlayerBetSchema,
  PlayerUserSchema,
  BlackjackTableSchema,
  BlackjackGameStateSchema,
  GameStateSchema,
  BlackjackGameTypeSchema,
} from "../config/blackjack";

// ============================================
// SESSION EVENTS
// ============================================

export const SessionInvalidatedPayloadSchema = z.object({
  userId: z.string(),
  operatorId: z.string().optional(),
  sessionId: z.string(),
  reason: z.string(),
});

export const UserOnlinePayloadSchema = z.object({
  userId: z.string(),
  operatorId: z.string(),
  avatar: z.string(),
  username: z.string(),
  activeGameSessionId: z.string(),
});

export const UserOfflinePayloadSchema = z.object({
  userId: z.string(),
  operatorId: z.string(),
});

// ============================================
// GAMEPLAY EVENTS
// ============================================

export const SessionUpdatePayloadSchema = z.object({
  userId: z.string(),
  operatorId: z.string(),
  gameId: z.string(),
  gameName: z.string(),
  avatar: z.string(),
  username: z.string(),
  activeGameSessionId: z.string(),
});

// ============================================
// VIP EVENTS
// ============================================

export const XpIncreasePayloadSchema = z.object({
  userId: z.string(),
  oldXp: z.number(),
  newXp: z.number(),
  xpEarned: z.number(),
  levelUp: z.boolean(),
  newLevel: z.number(),
  oldLevel: z.number(),
  rankUp: z.boolean(),
  percentToNextLevel: z.number(),
});

// ============================================
// WALLET EVENTS
// ============================================

export const WalletBalanceUpdatedPayloadSchema = z.object({
  oldBalance: z.number(),
  newBalance: z.number(),
  userId: z.string(),
  operatorId: z.string().optional(),
  delta: z.number(),
  reason: z.string().optional(),
});

export const WalletInsufficientFundsPayloadSchema = z.object({
  userId: z.string(),
  requiredAmount: z.number(),
  currentBalance: z.number(),
});

// ============================================
// FINANCIAL EVENTS
// ============================================

export const DepositCompletedPayloadSchema = z.object({
  userId: z.string(),
  operatorId: z.string(),
  amountCents: z.number(),
  bonusCents: z.number(),
  depositId: z.string(),
  username: z.string().optional(),
  avatar: z.string().optional(),
});

export const WithdrawalCompletedPayloadSchema = z.object({
  userId: z.string(),
  operatorId: z.string(),
  amountCents: z.number(),
  withdrawalId: z.string(),
  username: z.string().optional(),
  avatar: z.string().optional(),
});

// ============================================
// CHAT EVENTS
// ============================================

export const ChatMessagePayloadSchema = z.object({
  messageId: z.string(),
  channelId: z.string().nullable(),
  channelType: z.enum(["channel", "dm"]),
  dmKey: z.string().nullable(),
  senderId: z.string(),
  senderUsername: z.string(),
  senderAvatar: z.string().nullable(),
  content: z.string(),
  createdAt: z.string(),
  targetUserId: z.string().optional(),
});

// ============================================
// ERROR EVENTS
// ============================================

export const SessionExpiredPayloadSchema = z.object({});

// ============================================
// FISH GAME PAYLOADS
// ============================================

export const FishAuthPayloadSchema = z.object({
  userId: z.string(),
  gameId: z.string(),
});

export const FishBalancePayloadSchema = z.object({
  userId: z.string(),
  balance: z.number(),
  credits: z.number(),
});

export const FishJoinPayloadSchema = z.object({
  userId: z.string(),
  roomType: z.number(),
  pos: z.number().optional(),
});

export const FishLeavePayloadSchema = z.object({
  userId: z.string(),
});

export const FishFirePayloadSchema = z.object({
  userId: z.string(),
  bulletId: z.number(),
  bet: z.number(),
  angle: z.number(),
  lockFishId: z.number().optional(),
});

export const FishHitPayloadSchema = z.object({
  userId: z.string(),
  bulletId: z.number(),
  fishSerials: z.array(z.string()),
});

export const FishBombPayloadSchema = z.object({
  userId: z.string(),
  bombId: z.number(),
  fishSerials: z.array(z.string()),
});

export const FishPingPayloadSchema = z.object({
  userId: z.string(),
  clientTime: z.number(),
});

export const FishChangeBetPayloadSchema = z.object({
  userId: z.string(),
  betLevel: z.number(),
});

export const FishChangeWeaponPayloadSchema = z.object({
  userId: z.string(),
  weaponIndex: z.number(),
});

export const FishLoginPayloadSchema = z.object({
  userId: z.string(),
  balance: z.number(),
  credits: z.number(),
  currency: z.string(),
  betLevels: z.array(z.number()),
  denom: z.number(),
});

export const FishSpawnPayloadSchema = z.object({
  roomId: z.string(),
  fishes: z.array(
    z.object({
      serial: z.string(),
      type: z.number(),
      pathId: z.number(),
      startPoint: z.object({
        x: z.number(),
        y: z.number(),
      }),
      velocity: z.number(),
      lifeTime: z.number(),
      score: z.number(),
    }),
  ),
});

export const FishRemovePayloadSchema = z.object({
  roomId: z.string(),
  serials: z.array(z.string()),
});

export const FishCapturePayloadSchema = z.object({
  roomId: z.string(),
  pos: z.number(),
  bulletId: z.number(),
  results: z.array(
    z.object({
      serial: z.string(),
      killed: z.boolean(),
      winAmount: z.number(),
    }),
  ),
  totalWin: z.number(),
  newBalance: z.number(),
});

export const FishPoolPayloadSchema = z.object({
  roomId: z.string(),
  goldPool: z.number(),
});

export const FishPlayerJoinPayloadSchema = z.object({
  roomId: z.string(),
  pos: z.number(),
  userId: z.string(),
  username: z.string(),
});

export const FishPlayerLeavePayloadSchema = z.object({
  roomId: z.string(),
  pos: z.number(),
});

export const FishSceneReadyPayloadSchema = z.object({
  roomId: z.string(),
  secondsUntilSwitch: z.number(),
});

export const FishSceneSwitchPayloadSchema = z.object({
  roomId: z.string(),
  sceneId: z.number(),
});

export const FishTidePayloadSchema = z.object({
  roomId: z.string(),
  paths: z.array(
    z.object({
      id: z.number(),
      kind: z.number(),
    }),
  ),
});

export const FishPongPayloadSchema = z.object({
  userId: z.string(),
  serverTime: z.number(),
  clientTime: z.number(),
});

export const FishErrorPayloadSchema = z.object({
  userId: z.string(),
  code: z.string(),
  message: z.string(),
});

// ============================================
// BLACKJACK EVENTS (Server → Client WS)
// ============================================

export const TableUpdateResponseSchema = z.object({
  type: z.literal("table"),
  table: BlackjackTableSchema,
});

export const ActionResponseSchema = z.object({
  type: z.string(),
  success: z.boolean(),
  error: z.string().optional(),
  balance: z.number().optional(),
});

// ============================================
// BET EVENTS
// ============================================

export const BetWonPayloadSchema = z.record(z.string(), z.any());

// ============================================
// EVENT SCHEMAS MAP
// ============================================

/**
 * Map of event names to their corresponding Zod schemas.
 * Use for runtime validation with emitValidated.
 */
export const EventSchemas = {
  // Session events
  "session.invalidated": SessionInvalidatedPayloadSchema,
  "user.online": UserOnlinePayloadSchema,
  "user.offline": UserOfflinePayloadSchema,

  // Gameplay events
  "session.update": SessionUpdatePayloadSchema,

  // VIP events
  "vip.xp_increase": XpIncreasePayloadSchema,

  // Wallet events
  "wallet.balance_updated": WalletBalanceUpdatedPayloadSchema,
  "wallet.insufficient_funds": WalletInsufficientFundsPayloadSchema,

  // Financial events
  "deposit.completed": DepositCompletedPayloadSchema,
  "withdrawal.completed": WithdrawalCompletedPayloadSchema,

  // Chat events
  "chat.message": ChatMessagePayloadSchema,

  // Gameplay (bet-related)
  "gameplay.bet": WalletBalanceUpdatedPayloadSchema,
  "gameplay.collect": WalletBalanceUpdatedPayloadSchema,
  "gameplay.nsf": WalletInsufficientFundsPayloadSchema,
  "gameplay.lower_bet": WalletInsufficientFundsPayloadSchema,

  // Error events
  "error.session_expired": SessionExpiredPayloadSchema,

  // Blackjack events
  "game:blackjack.table": TableUpdateResponseSchema,
  "game:blackjack.join": ActionResponseSchema,
  "game:blackjack.bet": ActionResponseSchema,
  "game:blackjack.clear": ActionResponseSchema,
  "game:blackjack.insurance": ActionResponseSchema,
  "game:blackjack.hit": ActionResponseSchema,
  "game:blackjack.stand": ActionResponseSchema,
  "game:blackjack.split": ActionResponseSchema,
  "game:blackjack.double": ActionResponseSchema,

  // Operator events (client-local remappings from SSE)
  "operator:balance_updated": WalletBalanceUpdatedPayloadSchema,
  "operator:deposit_completed": DepositCompletedPayloadSchema,
  "operator:withdrawal_completed": WithdrawalCompletedPayloadSchema,
  "operator:user_online": UserOnlinePayloadSchema,
  "operator:user_offline": UserOfflinePayloadSchema,
  "operator:session_update": SessionUpdatePayloadSchema,

  // Bet events
  "bet.won": BetWonPayloadSchema,

  // Blackjack client->server (outbound, unknown schema)
  "blackjack.getData": z.unknown(),
  "blackjack.join": z.unknown(),
  "blackjack.bet": z.unknown(),
  "blackjack.clear": z.unknown(),
  "blackjack.insurance": z.unknown(),
  "blackjack.hit": z.unknown(),
  "blackjack.stand": z.unknown(),
  "blackjack.split": z.unknown(),
  "blackjack.double": z.unknown(),

  // Fish game events (inbound: Player → Engine)
  "fish.auth": FishAuthPayloadSchema,
  "fish.balance": FishBalancePayloadSchema,
  "fish.join": FishJoinPayloadSchema,
  "fish.leave": FishLeavePayloadSchema,
  "fish.fire": FishFirePayloadSchema,
  "fish.hit": FishHitPayloadSchema,
  "fish.ping": FishPingPayloadSchema,
  "fish.bomb": FishBombPayloadSchema,
  "fish.changeBet": FishChangeBetPayloadSchema,
  "fish.changeWeapon": FishChangeWeaponPayloadSchema,

  // Fish game events (outbound: Engine → Player)
  "fish.login": FishLoginPayloadSchema,
  "fish.spawn": FishSpawnPayloadSchema,
  "fish.remove": FishRemovePayloadSchema,
  "fish.capture": FishCapturePayloadSchema,
  "fish.pool": FishPoolPayloadSchema,
  "fish.playerJoin": FishPlayerJoinPayloadSchema,
  "fish.playerLeave": FishPlayerLeavePayloadSchema,
  "fish.sceneReady": FishSceneReadyPayloadSchema,
  "fish.sceneSwitch": FishSceneSwitchPayloadSchema,
  "fish.tide": FishTidePayloadSchema,
  "fish.pong": FishPongPayloadSchema,
  "fish.error": FishErrorPayloadSchema,
} as const;

// ============================================
// TYPE EXPORTS
// ============================================

export type EventSchemas = typeof EventSchemas;

import type { InferInsertModel, InferSelectModel } from "drizzle-orm";

export * from "./base-types";

import type { GameCategory, JackpotGroupType, Provider } from "./base-types";
import type * as bonus from "./bonus/daily_login";
import type * as betLogs from "./financial/bet_logs";
import type * as depositLogs from "./financial/deposit_logs";
import type * as wallets from "./financial/wallets";
import type * as withdrawalLogs from "./financial/withdrawal_logs";
import type * as gameSessions from "./gameplay/game_sessions";
import type * as games from "./gameplay/games";
import type * as operatorDailyStats from "./operators/operator_daily_stats";
import type * as operators from "./operators/operators";
import type * as products from "./operators/products";
import type * as auth from "./users/auth";
import type * as users from "./users/users";
import type * as affiliateWithdrawals from "./vip-affiliate/affiliate_withdrawals";
import type * as luckyReels from "./vip-affiliate/lucky_reels";
import type * as vipRanks from "./vip-affiliate/vip_ranks";
import type * as vipRewardLogs from "./vip-affiliate/vip_reward_logs";

export type { Game } from "./gameplay/games";

// ==========================================
// CORE DOMAIN
// ==========================================

import type { User, UserDraft } from "./users/users";

export type { User, UserDraft };

export type AuthSession = InferSelectModel<typeof auth.authSessions>;

export type Operator = InferSelectModel<typeof operators.operators>;
export type OperatorWithProducts = InferSelectModel<typeof operators.operators> & {
  products: Product[];
};
export type OperatorDraft = InferInsertModel<typeof operators.operators>;

export type OperatorDailyStats = InferSelectModel<typeof operatorDailyStats.operatorDailyStats>;
export type OperatorDailyStatsDraft = InferInsertModel<
  typeof operatorDailyStats.operatorDailyStats
>;
export type Wallet = InferSelectModel<typeof wallets.wallets>;
export type WalletDraft = InferInsertModel<typeof wallets.wallets>;

export type BetLog = InferSelectModel<typeof betLogs.betLogs>;
export type BetLogDraft = InferInsertModel<typeof betLogs.betLogs>;

export type WithdrawalLog = InferSelectModel<typeof withdrawalLogs.withdrawalLogs>;
export type WithdrawalLogDraft = InferInsertModel<typeof withdrawalLogs.withdrawalLogs>;

export type Product = InferSelectModel<typeof products.products>;
export type ProductDraft = InferInsertModel<typeof products.products>;

export type DepositLog = InferSelectModel<typeof depositLogs.depositLogs>;
export type DepositLogDraft = InferInsertModel<typeof depositLogs.depositLogs>;

// ==========================================
// GAMEPLAY DOMAIN
// ==========================================

export type VipRewardLog = InferSelectModel<typeof vipRewardLogs.vipRewardLogs>;
export type VipRewardLogDraft = InferInsertModel<typeof vipRewardLogs.vipRewardLogs>;

export type VipRank = InferSelectModel<typeof vipRanks.vipRanks>;
export type VipRankDraft = InferInsertModel<typeof vipRanks.vipRanks>;

export type AffiliateWithdrawal = InferSelectModel<
  typeof affiliateWithdrawals.affiliateWithdrawals
>;
export type AffiliateWithdrawalDraft = InferInsertModel<
  typeof affiliateWithdrawals.affiliateWithdrawals
>;

export type LuckyReelsClaim = typeof luckyReels.luckyReelsClaims.$inferSelect;
export type LuckyReelsClaimDraft = typeof luckyReels.luckyReelsClaims.$inferInsert;

export type DailyLoginStreak = InferSelectModel<typeof bonus.dailyLoginStreaks>;
export type DailyLoginStreakDraft = InferInsertModel<typeof bonus.dailyLoginStreaks>;
export type DailyLoginReward = InferSelectModel<typeof bonus.dailyLoginRewards>;
export type DailyLoginRewardDraft = InferInsertModel<typeof bonus.dailyLoginRewards>;
export type OperatorDailyBonusConfig = InferSelectModel<typeof bonus.operatorDailyBonusConfigs>;
export type OperatorDailyBonusConfigDraft = InferInsertModel<
  typeof bonus.operatorDailyBonusConfigs
>;

// Prize segment types for daily login bonus
export type PrizeSegment = {
  segmentId: string;
  label: string;
  rewardType: "cash" | "free_spins";
  rewardAmount: number;
  probability: number;
};

export type PrizeDayConfig = PrizeSegment[];

// ==========================================
// CONSTRUCTS
// ==========================================

export type UserContext = {
  user: User;
  activeWallet: Wallet;
  vipInfo: VipInfo;
  activeGameSession?: GameSessionWithGame;
};
export type UserWithRelations = InferSelectModel<typeof users.users> & {
  activeWallet: Wallet;
  activeGameSession: gameSessions.GameSession | undefined | null;
};

/**
 * The most common aggregate: a user and their active wallet together.
 * User fields are spread in directly; wallet is a named property.
 * Prefer this over fetching them separately when both are needed.
 */
export type UserWithWallet = User & {
  activeWallet: Wallet;
};

export type GameSessionWithRelations = gameSessions.GameSession & {
  user: UserWithRelations;
  game: games.Game;
  activeWallet?: Wallet;
  operator?: OperatorWithProducts;
};
export type GameSessionWithGame = gameSessions.GameSession & {
  game: games.Game;
};
export type VipLevel = {
  levelName: string;
  levelNumber: number;
  xp: number;
  dailyBonusMultiplier: number;
  maxBetUnlock?: number;
};

export type GameSummary = {
  id: string;
  name: string;
  title: string;
  version: string | null;
  developer: Provider;
  totalBets: number;
  totalWins: number;
  isActive: boolean;
  isFeatured: boolean | null;
  orientation: "portrait" | "landscape";
  isPortrait: boolean;
  currentRtp: number;
  jackpotGroupType: JackpotGroupType;
  thumbnailUrl: string | null;
  category: GameCategory;
  rtp: string; // From API calculation
  volatility: number;
};

export type GameSessionStatus =
  | "active"
  | "completed"
  | "expired"
  | "abandoned"
  | "timeout"
  | "shutdown";

export type LeaderboardState = "active" | "ended" | "cancelled";

export type {
  BalanceDetail,
  GameProviderResponse,
  HacksawAccountBalance,
  HacksawAction,
  HacksawC,
  HacksawData,
  HacksawEvent,
  HacksawRound,
  HacksawSpinResponse,
  InstantWin,
  NetGameResponse,
  NolimitBalances,
  NolimitGame,
  NolimitRealityCheck,
  NolimitSpinResponse,
  RedtigerSpinResponse,
  RelaxBigSymbol,
  RelaxCoordinate,
  RelaxGamingResponse,
  RelaxGeneration,
  RelaxStats,
  SpinBalance,
  SpinGame,
  SpinResult,
  SpinTransactions,
  SpinUser,
  VaultWin,
  WinDetails,
} from "../types/providers";

export interface VipInfo {
  userId: string;
  xp: number;
  betExp: number;
  depositExp: number;
  nextLevel: number;
  levelInRank: number;
  rank: {
    id: string;
    name: string;
    icon: string | null;
  };
  level: number;
  levelConfig: VipLevel;
  xpToNextLevel: number;
  progressPercent: number;
  benefits: {
    dailyBonusMultiplier: number;
    maxBetUnlock: number;
  };
}

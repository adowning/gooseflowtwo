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

export type GameSession = InferSelectModel<typeof gameSessions.gameSessions>;
export type GameSessionDraft = InferInsertModel<typeof gameSessions.gameSessions>;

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
  activeGameSession: GameSession | undefined | null;
};

/**
 * The most common aggregate: a user and their active wallet together.
 * User fields are spread in directly; wallet is a named property.
 * Prefer this over fetching them separately when both are needed.
 */
export type UserWithWallet = User & {
  activeWallet: Wallet;
};

export type GameSessionWithRelations = GameSession & {
  user: UserWithRelations;
  game: games.Game;
  activeWallet?: Wallet;
  operator?: OperatorWithProducts;
};
export type GameSessionWithGame = GameSession & {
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
// Provider Response Types

// --- Nolimit Types ---
export interface NolimitBalances {
  TOTAL_BALANCE: string | number;
}

export interface NolimitRealityCheck {
  winnings: number;
}

export interface NolimitGame {
  reels: Array<string[]>;
  evaluatedArea: Array<string[]>;
  betWayWins: unknown[];
  totalSpinWinnings: number;
  accumulatedRoundWin: number;
  playedBetValue: number;
  mode: string;
  nextMode: string;
  wasFeatureBuy: boolean;
  brokeTheBank: boolean;
  freespinsTriggeredThisSpin: boolean;
  freespinsPlayed: number;
  freespinsLeft: number;
  boostedBet: boolean;
  serverTestInfo: unknown;
  totalSpinsPlayed: number;
  symbolSizes: Array<number[]>;
  removedSymbols: Array<string[]>;
  multiplier: number;
  coinValuesPreviousSpin: Array<number[]>;
  coinValues: Array<number[]>;
  upgradeColumn: boolean[];
  accumulatedFSRoundWin: number;
  dynamiteHitCoordinates: unknown[];
  necromancerHitCoordinates: unknown[];
  waysWonTotalRound: number;
  beforeFreespinsArea: unknown[];
  scatterCount: number;
  reelsAfterCollapse: unknown[];
  wildMiningTriggered: boolean;
}

export interface NolimitSpinResponse {
  messages: unknown[];
  game: NolimitGame;
  features: { available: unknown[] };
  remainingFreeSpins: number;
  balances: NolimitBalances;
  balance: string;
  realityCheck: NolimitRealityCheck;
  id: string;
  extPlayerKey: string;
}

// --- Hacksaw Types ---
export interface HacksawSpinResponse {
  round: HacksawRound;
  promotionNoLongerAvailable: boolean;
  promotionWin: number | null;
  offer: unknown | null;
  freeRoundOffer: unknown | null;
  statusCode: number;
  statusMessage: string;
  accountBalance: HacksawAccountBalance;
  statusData: unknown | null;
  dialog: unknown | null;
  customData: unknown | null;
  serverTime: string;
}

export type HacksawAccountBalance = {
  currencyCode: string;
  balance: string;
  realBalance: string | null;
  bonusBalance: string | null;
};

export type HacksawRound = {
  status: string;
  jackpotWin: number | null;
  roundId: string;
  possibleActions: string[];
  events: HacksawEvent[];
};

export type HacksawEvent = {
  et: number;
  etn: string;
  en: string;
  ba: string;
  bc: string;
  wa: string;
  wc: string;
  awa: string;
  awc: string;
  c: HacksawC;
};

export type HacksawC = {
  actions?: HacksawAction[];
  reelSet: string;
  stops?: string[];
  grid: string;
};

export type HacksawAction = {
  at: string;
  data: HacksawData;
};

export type HacksawData = {
  winAmount?: string;
  symbol?: string;
  mask: string;
  count?: string;
};

// --- Redtiger Types ---
export interface RedtigerSpinResponse {
  success: boolean;
  result: SpinResult;
}

export type SpinResult = {
  transactions: SpinTransactions;
  user: SpinUser;
  game: SpinGame;
  jackpots: unknown | null;
  bonusChance: unknown | null;
};

export type SpinTransactions = {
  roundId: number;
};

export type SpinUser = {
  balance: SpinBalance;
  canGamble: boolean;
  userId: number;
  sessionId: string;
  sessionNetPosition: string;
  token: string;
  bonuses: unknown[];
  tournaments: unknown[];
  vouchers: unknown[];
  messages: unknown[];
  limits: { betThresholdTime: number };
  serverTime: string;
};

export type SpinBalance = {
  cash: BalanceDetail;
  freeBets: BalanceDetail;
  bonus: BalanceDetail;
  sessionCash: BalanceDetail;
  sessionFreeBets: BalanceDetail;
};

export type BalanceDetail = {
  atStart: string;
  afterBet: string;
  atEnd: string;
};

export type SpinGame = {
  win: WinDetails;
  winsMultipliers: WinDetails;
  stake: string;
  multiplier: number;
  winLines: unknown[];
  spinMode: string;
  instantWin: InstantWin;
  scatters: unknown[];
  vaultWin: VaultWin;
  reelsBuffer: number[][][];
  features: unknown[];
  gameMode: number;
  rngResults: number[];
  hasState: boolean;
};

export type WinDetails = {
  instantWin: string;
  lines: string;
  total: string;
};

export type InstantWin = {
  count: string;
  amount: string;
  multiplier: string;
  options: unknown[];
};

export type VaultWin = {
  multiplier: string;
  amount: string;
  tiles: number[];
};

// --- Relax Gaming ---
export interface RelaxGamingResponse {
  correspondingBa: number;
  generations: RelaxGeneration[];
  winCapReached: boolean;
  superFreespins: boolean;
  stats: RelaxStats;
  betMode: number;
  payTokens: boolean;
  ended: boolean;
  subgameTriggered: boolean;
  roundType: string;
  buyFeature: boolean;
  buyFeatureMode: number;
  roundId: number;
  win: number;
  ba: number;
}

export type RelaxGeneration = {
  multiplierAfter: number;
  symbolsAfter: string[][];
  removedSymbols: RelaxCoordinate[];
  multiplier: number;
  reelHeight: number;
  winnings: unknown[];
  symbols: string[][];
  bigSymbols: RelaxBigSymbol[];
  runningTotal: number;
  initialRemove: RelaxCoordinate[];
  ways: number;
  superFreespins: boolean;
  freespins_triggered: boolean;
  fullSymbols: string[][];
  bigSymbolsAfter: RelaxBigSymbol[];
  fullSymbolsAfter: string[][];
  reelHeightsAfter: number;
};

export type RelaxStats = {
  b: number;
  fm: number;
  currency: string;
  realityCheck: {
    result: number;
    sessionMinutes: number;
    lossLimit: null;
    winSum: number;
    resetedResult: number;
    hardErrors: boolean;
    totalSessionMinutes: number;
    sessionLimitSeconds: null;
    betSum: number;
    containedRoundBetSum: number;
    containedRoundWinSum: number;
    status: string;
  };
};

export type RelaxBigSymbol = {
  dropedCoordinates: RelaxCoordinate;
  symbol: string;
  multiplierIncrement: number;
  size: number;
  coordinates: RelaxCoordinate;
  symbolsBefore?: string[][];
  wildTransformations?: RelaxWildTransformation[];
  remove?: RelaxCoordinate[];
};

export type RelaxWildTransformation = {
  coordinate: RelaxCoordinate;
  symbolAfter: string;
  symbolBefore?: string;
  multiplier?: number;
};

export type RelaxCoordinate = {
  x: number;
  y: number;
};

// --- NetGame Types ---
export interface NetGameResponse {
  action: string;
  result?: boolean;
  sesId?: string | false;
  data?: unknown;
}

export type GameProviderResponse =
  | HacksawSpinResponse
  | RedtigerSpinResponse
  | RelaxGamingResponse
  | NolimitSpinResponse
  | NetGameResponse;

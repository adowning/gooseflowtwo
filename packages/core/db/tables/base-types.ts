export type UserRole =
  | "player"
  | "cashier"
  | "operator"
  | "admin"
  | "super_admin"
  | "partner"
  | "agent";
export type UserStatus = "active" | "banned" | "pending_kyc" | "suspended";
export type WalletStatus = "active" | "suspended" | "closed";
export type WalletType = "cash" | "bonus";
export type EntityType = "user" | "operator" | "wallet" | "bet";
export type TrackedType = "user" | "operator" | "wallet" | "bet";
export type UserType =
  | "admin"
  | "player"
  | "prospective_operator"
  | "operator"
  | "operator_head"
  | "operator_admin"
  | "operator_cashier"
  | "guest"
  | "bot";
export type UserGender = "male" | "female" | "unknown";
export type NotificationOption = "task_completed_atrium" | "task_completed_telegram";
export type PermissionCode =
  | "product:view"
  | "product:edit"
  | "product:delete"
  | "product:image:edit"
  | "post:view"
  | "post:edit"
  | "post:delete"
  | "post:image:edit"
  | "print:edit"
  | "print:file:edit"
  | "print:delete"
  | "operator:agreement:edit"
  | "operator:invoice:edit";
export type BetLogStatus = "pending" | "completed" | "failed" | "void";
export type BetLogType = "slots" | "blackjack" | "poker" | "baccarat" | "roulette";
export type DepositMethod = "deposit_cashapp" | "deposit_instore_cash" | "deposit_instore_card";
export type WithdrawalMethod = "bank_transfer" | "crypto" | "cashapp" | "balance";
export type ProductType = "DEPOSIT_PACKAGE" | "OTHER";
export type DepositStatus = "pending" | "completed" | "failed" | "cancelled" | "active";
export type JackpotGroupType = "mega" | "major" | "minor" | "none";
export type GameCategory = "slots" | "fish" | "table" | "live" | "arcade" | "other";
export type Orientation = "portrait" | "landscape";
export type GameStatus = "active" | "inactive" | "maintenance";
export type GameType = "slots" | "fish" | "table" | "crash" | "arcade";

// Arcade-specific types
export type ArcadeTournamentStatus = "pending" | "active" | "completed";
export type ArcadeJackpotTriggerType = "progressive" | "random" | "fixed";
export type ArcadeProvider = "cq9" | "kickass";
export type Provider = "hacksaw" | "redtiger" | "nolimit" | "relaxg" | "netgame";

export type BlackjackGameTypeDb = "single_player" | "multi_player" | "tournament";
export type BlackjackGameStateDb = "waiting" | "playing" | "completed" | "cancelled";

// Daily Wheel types
export type DailyWheelPrizeType = "cash" | "free_spins" | "bonus";
export type DailyWheelPrizeTier = "common" | "rare" | "epic" | "legendary";

export type DailyWheelPrize = {
  id: string;
  label: string;
  type: DailyWheelPrizeType;
  amount: number;
  probability: number;
  tier: DailyWheelPrizeTier;
};

export type DailyWheelConfig = {
  segmentCount: number;
  cooldownHours: number;
  minVipLevel: number;
  prizes: DailyWheelPrize[];
};

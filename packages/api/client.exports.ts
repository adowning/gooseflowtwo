export * from "@cashflow/core/db/schema";
export type { Game, Operator, Product, User } from "@cashflow/core/db";
export type { EventPayloads } from "@cashflow/core/events";
export type { WalletBalanceUpdatedPayload, XpIncreasePayload } from "@cashflow/core/events/types";
export type { AppRouter, AppRouterClient } from "./orpc.router";
export type XpIncreaseType = {
  userId: string;
  oldXp: number;
  newXp: number;
  xpEarned: number;
  levelUp: boolean;
  newLevel: number;
  oldLevel: number;
  rankUp: boolean;
  percentToNextLevel: number;
  increasePercent?: number;
};

export type DeductCreditsType = {
  userId?: string;
  amount?: number;
  newBalance?: number;
  oldBalance?: number;
  decrementAmount?: number;
  changeAmount?: number;
  newCreditBalance?: number;
  oldCreditBalance?: number;
};

export type IncrementCreditsType = {
  userId?: string;
  amount?: number;
  newBalance?: number;
  oldBalance?: number;
  incrementAmount?: number;
  changeAmount?: number;
  newCreditBalance?: number;
  oldCreditBalance?: number;
};

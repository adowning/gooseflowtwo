import { boolean, integer, jsonb, numeric, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createId } from "@paralleldrive/cuid2";

import type * as entities from "../base-types";

export const operators = pgTable("operators", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  ggrSharePercent: numeric("ggr_share_percent", { precision: 5, scale: 2 }).default("15").notNull(),
  loyaltyContributionPercent: numeric("loyalty_contribution_percent", {
    precision: 5,
    scale: 2,
  })
    .default("5")
    .notNull(),
  wagerMultiplier: integer("wager_multiplier").default(10).notNull(),
  weeklyTurnoverCredits: integer("weekly_turnover_credits").default(0).notNull(),
  weeklyPayoutCredits: integer("weekly_payout_credits").default(0).notNull(),
  weeklyNetGgrCredits: integer("weekly_net_ggr_credits").default(0).notNull(),
  weeklyGgrBonusCredits: integer("weekly_ggr_bonus_credits").default(0).notNull(),
  weeklyGgrRealCredits: integer("weekly_ggr_real_credits").default(0).notNull(),
  totalLoyaltyContributionCents: integer("total_loyalty_contribution_cents").default(0).notNull(),
  currentBankCreditBalance: integer("current_bank_credit_balance").default(0).notNull(),
  totalCreditsIssuedFromBank: integer("total_credits_issued_from_bank").default(0).notNull(),
  lifetimeGrossCashInCents: integer("lifetime_gross_cash_in_cents").default(0).notNull(),
  totalDiscountsGrantedCents: integer("total_discounts_granted_cents").default(0).notNull(),
  currentPlayerLiabilityCredits: integer("current_player_liability_credits").default(0).notNull(),
  emergencyStop: boolean("emergency_stop").default(false).notNull(),
  priceLevel: integer("price_level").notNull().default(0),
  prestige: integer("prestige").notNull().default(0),
  balance: numeric("balance").notNull().default("0"),
  isActive: boolean("is_active").notNull().default(true),
  city: text("city"),
  dailyWheel: jsonb("daily_wheel").$type<entities.DailyWheelConfig>(),

  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type * as entities from "../base-types";
import { createId } from "@paralleldrive/cuid2";

export const wallets = pgTable("wallets", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),

  userId: text("user_id"),
  operatorId: text("operator_id").notNull(),

  creditBalance: integer("credit_balance").default(0).notNull(),
  betCount: integer("bet_count").default(0).notNull(),
  totalCreditsBet: integer("total_credits_bet").default(0).notNull(),
  totalCreditsWon: integer("total_credits_won").default(0).notNull(),

  wagerRemaining: integer("wager_remaining_in_cents").default(0).notNull(),
  wagerRequirement: integer("wager_requirement_in_cents").default(0).notNull(),

  totalFiatDeposited: integer("total_fiat_deposited").default(0).notNull(),
  totalCreditsFromDeposits: integer("total_credits_from_deposits").default(0).notNull(),
  totalFiatCashedOut: integer("total_fiat_cashed_out").default(0).notNull(),

  status: text("status").$type<entities.WalletStatus>().default("active").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

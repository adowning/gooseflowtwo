import { integer, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import { operators } from "./operators";

export const operatorDailyStats = pgTable(
  "operator_daily_stats",
  {
    operatorId: text("operator_id")
      .notNull()
      .references(() => operators.id, { onDelete: "restrict" }),
    date: timestamp({ mode: "string" }).notNull().defaultNow(),
    totalTurnoverCredits: integer("total_turnover_credits").default(0).notNull(),
    totalPayoutCredits: integer("total_payout_credits").default(0).notNull(),
    ggrGrossCredits: integer("ggr_gross_credits").default(0).notNull(),
    ggrRealCredits: integer("ggr_real_credits").default(0).notNull(),
    ggrBonusCredits: integer("ggr_bonus_credits").default(0).notNull(),
    beginningBankBalance: integer("beginning_bank_balance").default(0).notNull(),
    endingBankBalance: integer("ending_bank_balance").default(0).notNull(),
    totalFiatCashInCents: integer("total_fiat_cash_in_cents").default(0).notNull(),
    totalBets: integer("total_bets").default(0).notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => {
    return {
      pk: primaryKey({ columns: [table.operatorId, table.date] }),
    };
  },
);

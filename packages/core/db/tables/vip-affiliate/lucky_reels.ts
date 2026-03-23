import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createId } from "@paralleldrive/cuid2";

/**
 * Lucky Reels Claims Table
 *
 * Tracks Lucky Reels reward eligibility and results.
 * - RNG happens when user pulls the lever (interaction time)
 * - Supports "superstitious gambler" UX - user spins when they feel lucky
 * - Prevents hoarding via deposit 8 hard block
 */
export const luckyReelsClaims = pgTable(
  "lucky_reels_claims",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    userId: text("user_id").notNull(),
    walletId: text("wallet_id").notNull(),

    // The 5 deposits that qualify for this spin (stored as JSON array of deposit IDs)
    eligibleDepositIds: text("eligible_deposit_ids").array().notNull(),

    // Populated when user spins (RNG runs at interaction time, not deposit time)
    selectedDepositId: text("selected_deposit_id"), // NULL until spun
    percentageApplied: integer("percentage_applied"), // NULL until spun (10, 20, 30, 40, 50)
    amountWonInCents: integer("amount_won_in_cents"), // NULL until spun

    // Status tracking
    status: text("status")
      .$type<"eligible" | "spinning" | "completed">()
      .notNull()
      .default("eligible"),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    completedAt: timestamp("completed_at"),
  },
  (table) => ({
    // Index for quick lookup of user's pending spins
    userIdStatusIdx: index("lr_claims_user_status_idx").on(table.userId, table.status),
    // Index for finding claims by deposit
    selectedDepositIdx: index("lr_claims_selected_deposit_idx").on(table.selectedDepositId),
  }),
);

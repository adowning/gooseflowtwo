import { index, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type * as entities from "../base-types";
import { operators } from "../operators/operators";
import { users } from "../users/users";
import { createId } from "@paralleldrive/cuid2";
import { luckyReelsClaims } from "../vip-affiliate/lucky_reels";
import { wallets } from "./wallets";

export const depositLogs = pgTable(
  "deposit_logs",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    walletId: text("wallet_id")
      .notNull()
      .references(() => wallets.id, { onDelete: "restrict" }),
    operatorId: text("operator_id")
      .notNull()
      .references(() => operators.id, { onDelete: "restrict" }),
    amountPaidInCents: integer("amount_paid_in_cents").notNull(),
    totalAmountReceivedInCents: integer("total_amount_received_in_cents").default(0).notNull(),
    bonusAmountReceivedInCents: integer("bonus_amount_received_in_cents").default(0).notNull(),
    realAmountReceivedInCents: integer("real_amount_received_in_cents").default(0).notNull(),
    method: text("method").$type<entities.DepositMethod>().notNull(),
    status: text("status").$type<entities.DepositStatus>().default("pending").notNull(),
    totalAmountBefore: integer("total_amount_before").notNull(),
    totalAmountAfter: integer("total_amount_after").notNull(),
    depositWageringRequiredBefore: integer("deposit_wagering_required_before"),
    depositWageringRequiredAfter: integer("deposit_wagering_required_after"),
    completedAt: timestamp("completed_at").notNull().defaultNow(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),

    cashtag: text("cashtag"),
    product: jsonb(),

    // Lucky Reels tracking - which claim this deposit was counted toward
    luckyReelsClaimId: text("lucky_reels_claim_id").references(() => luckyReelsClaims.id, {
      onDelete: "set null",
    }),
    luckyReelsCountedAt: timestamp("lucky_reels_counted_at"),
  },
  (table) => ({
    // Index for finding unclaimed deposits for Lucky Reels eligibility
    userIdStatusClaimIdx: index("deposit_logs_user_status_claim_idx").on(
      table.userId,
      table.status,
      table.luckyReelsClaimId,
    ),
  }),
);

// Alias for backward compatibility
export const deposits = depositLogs;

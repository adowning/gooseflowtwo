import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type * as entities from "../base-types";
import { operators } from "../operators/operators";
import { users } from "../users/users";
import { createId } from "@paralleldrive/cuid2";
import { wallets } from "./wallets";

export type WithdrawalStatus =
  | "pending"
  | "processing"
  | "completed"
  | "rejected"
  | "cancelled"
  | "approved";

export const withdrawalLogs = pgTable("withdrawal_logs", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  operatorId: text("operator_id")
    .notNull()
    .references(() => operators.id, { onDelete: "restrict" }),
  walletId: text("wallet_id")
    .notNull()
    .references(() => wallets.id, { onDelete: "restrict" }),
  amountCents: integer("amount_cents").notNull(),
  status: text().notNull().$type<WithdrawalStatus>().default("pending"),
  method: text().$type<entities.WithdrawalMethod>(),
  destination: text(),
  adminNote: text("admin_note"),
  processedBy: text("processed_by").references(() => users.id, {
    onDelete: "set null",
  }),
  processedAt: timestamp("processed_at", { mode: "string" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Alias for backward compatibility
export const withdrawals = withdrawalLogs;

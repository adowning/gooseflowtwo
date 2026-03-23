import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "../users/users";
import { createId } from "@paralleldrive/cuid2";

export const affiliateWithdrawals = pgTable("affiliate_withdrawals", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  agentId: text("agent_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  amountCents: integer("amount_cents").notNull(),
  method: text("method")
    .$type<"bank_transfer" | "crypto" | "cashapp" | "internal_balance">()
    .notNull(),
  destination: text("destination").notNull(),
  status: text("status")
    .$type<"pending" | "processing" | "completed" | "rejected" | "cancelled">()
    .notNull()
    .default("pending"),
  adminNote: text("admin_note"),
  processedBy: text("processed_by").references(() => users.id),
  processedAt: timestamp("processed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

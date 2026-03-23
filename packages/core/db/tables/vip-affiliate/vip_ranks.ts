import { integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { operators } from "../operators/operators";
import type { VipLevel } from "../types";
import { createId } from "@paralleldrive/cuid2";

export const vipRanks = pgTable("vip_ranks", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  operatorId: text("operator_id")
    .notNull()
    .references(() => operators.id, { onDelete: "restrict" }),
  name: text().notNull(),
  icon: text(),
  minXp: integer("min_xp").notNull(),
  maxBet: integer("max_bet").default(100),
  dailyCashbackMax: integer("daily_cashback_max").default(0),
  vipSpinMaxAmount: integer("vip_spin_max_amount").default(0),
  levels: jsonb().notNull().$type<VipLevel[]>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

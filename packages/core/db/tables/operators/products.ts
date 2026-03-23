import { boolean, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createId } from "@paralleldrive/cuid2";
import { operators } from "./operators";

export const products = pgTable("products", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  title: text().notNull(),
  operatorId: text("operator_id")
    .notNull()
    .references(() => operators.id),
  priceInCents: integer("price_in_cents").notNull(),
  amountToReceiveInCredits: integer("amount_to_receive_in_credits").notNull(),
  bonusTotalInCredits: integer("bonus_total_in_credits").default(0).notNull(),
  totalDiscountInCents: integer("total_discount_in_cents").default(0).notNull(),
  bonusSpins: integer("bonus_spins").default(0).notNull(),
  bestValue: boolean("best_value").default(false).notNull(),
  url: text(),
  isActive: boolean("is_active").default(true).notNull(),
  isFeatured: boolean("is_featured").default(false).notNull(),
  // UI extended fields
  image: text(),
  targeting: text("targeting").default("all").notNull(), // 'all' | 'new' | 'existing'
  minDeposits: integer("min_deposits").default(0).notNull(),
  availability: text("availability").default("both").notNull(), // 'online' | 'store' | 'both'
  themeColor: text("theme_color").default("purple").notNull(), // 'purple' | 'green' | 'pink'
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

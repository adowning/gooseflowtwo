import { integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createId } from "@paralleldrive/cuid2";

export const blackjackGames = pgTable("blackjack_games", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  table: integer().notNull(),
  type: text().notNull(),
  state: text().notNull(),
  deck: jsonb(),
  dealerCards: jsonb("dealer_cards"),
  fair: jsonb(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

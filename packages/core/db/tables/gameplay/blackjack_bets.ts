import { integer, jsonb, numeric, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "../users/users";
import { createId } from "@paralleldrive/cuid2";
import { blackjackGames } from "./blackjack_games";

export const blackjackBets = pgTable("blackjack_bets", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  amount: jsonb().notNull().$type<{
    main: number;
    sideLeft?: number;
    sideRight?: number;
  }>(),
  payout: numeric("payout", { precision: 16, scale: 2 }).notNull().default("0"),
  multiplier: numeric("multiplier", { precision: 16, scale: 2 }).notNull().default("1"),
  cards: jsonb().$type<{ rank: string; suit: string }[]>(),
  cardsLeft: jsonb("cards_left").$type<{ rank: string; suit: string }[]>(),
  cardsRight: jsonb("cards_right").$type<{ rank: string; suit: string }[]>(),
  actions: jsonb().$type<string[]>(),
  seat: integer(),
  gameId: text("game_id").references(() => blackjackGames.id),
  userId: text("user_id").references(() => users.id),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

import { integer, jsonb, numeric, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type * as entities from "../base-types";
import { createId } from "@paralleldrive/cuid2";

export const spinLogs = pgTable("spin_logs", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  gameId: text("game_id"),
  userId: text("user_id"),
  gameName: text("game_name").notNull(),
  provider: text("provider").$type<entities.Provider>().notNull(),
  betAmount: numeric("bet_amount", { precision: 10, scale: 2 }).notNull(),
  winAmount: numeric("win_amount", { precision: 10, scale: 2 }).notNull(),
  multiplier: integer().notNull(),
  response: jsonb().notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

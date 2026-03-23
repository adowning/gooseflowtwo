import type { InferSelectModel } from "drizzle-orm";
import { boolean, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type * as entities from "../base-types";
import { createId } from "@paralleldrive/cuid2";

// Moved to types.ts

export const games = pgTable("games", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  version: text(),
  isActive: boolean("is_active").default(true).notNull(),
  name: text().notNull(),
  title: text().notNull(),
  // CRITICAL FIX: Mapped to "category"
  category: text("category").$type<entities.GameCategory>().default("slots").notNull(),
  orientation: text("orientation"),
  isPortrait: boolean("is_portrait").default(true).notNull(),
  thumbnailUrl: text("thumbnail_url"),
  currentRtp: integer("current_rtp"),
  targetRtp: integer("target_rtp"),
  gameStatus: text("game_status"),
  url: text(),
  volatility: integer().default(1).notNull(),
  developer: text().notNull().$type<entities.Provider>(),
  totalBetAmount: integer("total_bet_amount").default(0).notNull(),
  totalWonAmount: integer("total_won_amount").default(0).notNull(),
  totalBets: integer("total_bets").default(0).notNull(),
  totalWins: integer("total_wins").default(0).notNull(),
  hitPercentage: integer("hit_percentage").default(0).notNull(),
  totalSecondsPlayed: integer("total_seconds_played").default(0).notNull(),
  reelStrips: jsonb("reel_strips").$type<Record<string, unknown>>().default({ base: {} }),
  distinctPlayers: text("distinct_players").array().default([]),
  startedAt: timestamp("started_at", { mode: "string" }).defaultNow(),
  minBet: integer("min_bet").default(100),
  maxBet: integer("max_bet").default(100000),
  isFeatured: boolean("is_featured").default(false),
  goldsvetData: jsonb("goldsvet_data").$type<Record<string, unknown>>(),
  relaxData: jsonb("relax_data").$type<Record<string, unknown>>(),
  hacksawData: jsonb("hacksaw_data").$type<Record<string, unknown>>(),
  paytable: jsonb().$type<Record<string, unknown>>(),
  linesPercentConfig: jsonb("lines_percent_config").$type<Record<string, unknown>>(),
  jackpotGroupType: text("jackpot_group_type")
    .$type<entities.JackpotGroupType>()
    .default("none")
    .notNull(),
  createdAt: timestamp("created_at", { mode: "string" }).defaultNow(),
  updatedAt: timestamp("updated_at", { mode: "string" }).defaultNow(),
});

export type Game = InferSelectModel<typeof games>;

import { boolean, integer, jsonb, numeric, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createId } from "@paralleldrive/cuid2";
import { games } from "./games";

// ============================================================================
// ARCADE GAME TABLES
// ============================================================================

export const arcadeTournaments = pgTable("arcade_tournaments", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  name: text("name").notNull(),
  gameId: text("game_id").references(() => games.id),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  entryFee: numeric("entry_fee", { precision: 10, scale: 2 }).default("0"),
  prizePool: numeric("prize_pool", { precision: 10, scale: 2 }).default("0"),
  status: text("status").$type<"pending" | "active" | "completed">().default("pending"),
  rules: jsonb("rules").default({}),
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const arcadePlayers = pgTable("arcade_players", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  userId: text("user_id").notNull(),
  gameId: text("game_id").references(() => games.id),
  score: integer("score").default(0),
  level: integer("level").default(1),
  lastPlayedAt: timestamp("last_played_at").defaultNow(),
  highScore: integer("high_score").default(0),
  sessionData: jsonb("session_data").default({}),
  achievements: jsonb("achievements").default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const arcadeJackpots = pgTable("arcade_jackpots", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  gameId: text("game_id").references(() => games.id),
  name: text("name").notNull(),
  currentValue: numeric("current_value", { precision: 12, scale: 2 }).default("0"),
  seedValue: numeric("seed_value", { precision: 12, scale: 2 }).default("0"),
  contributionRate: numeric("contribution_rate", {
    precision: 5,
    scale: 4,
  }).default("0.01"),
  lastTriggeredAt: timestamp("last_triggered_at"),
  triggerType: text("trigger_type")
    .$type<"progressive" | "random" | "fixed">()
    .default("progressive"),
  psumThreshold: numeric("psum_threshold", { precision: 12, scale: 2 }).default("10000"),
  bssumThreshold: numeric("bssum_threshold", {
    precision: 12,
    scale: 2,
  }).default("5000"),
  isActive: boolean("is_active").default(true),
  metadata: jsonb("metadata").default({ psum: 0, bssum: 0 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const arcadeSessions = pgTable("arcade_sessions", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  userId: text("user_id").notNull(),
  gameId: text("game_id").references(() => games.id),
  sessionData: jsonb("session_data").default({}),
  finalScore: integer("final_score").default(0),
  isTournament: boolean("is_tournament").default(false),
  tournamentId: text("tournament_id").references(() => arcadeTournaments.id),
  jackpotTriggered: boolean("jackpot_triggered").default(false),
  jackpotWon: numeric("jackpot_won", { precision: 12, scale: 2 }).default("0"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Type exports
export type ArcadeTournament = typeof arcadeTournaments.$inferSelect;
export type ArcadePlayer = typeof arcadePlayers.$inferSelect;
export type ArcadeJackpot = typeof arcadeJackpots.$inferSelect;
export type ArcadeSession = typeof arcadeSessions.$inferSelect;

import { integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type { LeaderboardState } from "../../../tables/types";
import { createId } from "../../../tables/utils";

export const leaderboards = pgTable("leaderboards", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),

  // Array of winner objects with prize, points, and user reference
  winners: jsonb("winners")
    .notNull()
    .$type<
      {
        prize: number;
        points: number;
        userId: string;
      }[]
    >()
    .default([]),

  // Duration of the leaderboard in seconds/minutes (depending on business logic)
  duration: integer("duration").notNull(),

  // Type of leaderboard (e.g., 'daily', 'weekly', 'monthly', 'tournament', 'event')
  type: text("type").notNull(),

  // State of the leaderboard (e.g., 'active', 'ended', 'cancelled')
  state: text("state").$type<LeaderboardState>().default("active").notNull(),

  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Type exports for leaderboards table
// export type Leaderboard = typeof leaderboards.$inferSelect;
// export type LeaderboardDraft = typeof leaderboards.$inferInsert;

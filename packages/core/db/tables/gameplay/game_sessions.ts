import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import { boolean, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { wallets } from "../financial/wallets";
import { operators } from "../operators/operators";
import type { GameSessionStatus } from "../types";
import { users } from "../users/users";
import { createId } from "@paralleldrive/cuid2";
import { games } from "./games";

export const gameSessions = pgTable("game_sessions", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  gameId: text("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "restrict" }),
  authSessionId: text("auth_session_id"),
  developer: text("developer").notNull(),
  walletId: text("wallet_id")
    .notNull()
    .references(() => wallets.id, { onDelete: "restrict" }),
  operatorId: text("operator_id")
    .notNull()
    .references(() => operators.id, { onDelete: "restrict" }),
  gameName: text("game_name").notNull(),
  isBot: boolean("is_bot").default(false).notNull(),
  status: text("status").$type<GameSessionStatus>().default("active").notNull(),
  totalWagered: integer("total_wagered").default(0).notNull(),
  totalWon: integer("total_won").default(0).notNull(),
  totalBets: integer("total_bets").default(0).notNull(),
  gameSessionRtp: integer("game_session_rtp").default(0).notNull(),
  playerStartingBalance: integer("player_starting_balance"),
  playerEndingBalance: integer("player_ending_balance"),
  durationSeconds: integer("duration").notNull().default(0),

  sessionData: jsonb("session_data"),
  metadata: jsonb().default({ gameData: {}, jackpots: {} }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type GameSession = InferSelectModel<typeof gameSessions>;
export type GameSessionDraft = InferInsertModel<typeof gameSessions>;

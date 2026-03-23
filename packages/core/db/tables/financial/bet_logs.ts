import { integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type * as entities from "../base-types";
import { gameSessions } from "../gameplay/game_sessions";
import { games } from "../gameplay/games";
import { operators } from "../operators/operators";
import { users } from "../users/users";
import { createId } from "@paralleldrive/cuid2";
import { wallets } from "./wallets";

export const betLogs = pgTable("bet_logs", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  walletId: text("wallet_id")
    .notNull()
    .references(() => wallets.id, { onDelete: "restrict" }),
  operatorId: text("operator_id")
    .notNull()
    .references(() => operators.id, { onDelete: "restrict" }),
  gameSessionId: text("game_session_id")
    .notNull()
    .references(() => gameSessions.id, { onDelete: "cascade" }),
  gameId: text("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "restrict" }),
  affiliateId: text("affiliate_id").references(() => users.id, {
    onDelete: "set null",
  }),
  gameName: text("game_name").notNull(),
  betLogType: text("bet_log_type").$type<entities.BetLogType>(),
  status: text("status").$type<entities.BetLogStatus>(),
  creditsBet: integer("credits_bet").notNull(),
  creditsWon: integer("credits_won").notNull(),
  netCreditDelta: integer("net_credit_delta").notNull(),
  jackpotContribution: integer("jackpot_contribution").default(0).notNull(),
  vipPointsAdded: integer("vip_points_added").default(0).notNull(),
  processingTimeMs: integer("processing_time_ms"),
  spinTime: timestamp("spin_time", { withTimezone: true, mode: "string" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  gameData: jsonb("game_data"),
});

// Alias for backward compatibility
export const bets = betLogs;

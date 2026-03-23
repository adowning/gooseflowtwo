import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "../../../tables/users/users";
import { createId } from "../../../tables/utils";
import { gameSessions } from "../../../tables/gameplay/game_sessions";
import { games } from "../../../tables/gameplay/games";

export const providerSessions = pgTable("provider_sessions", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  gameId: text("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "restrict" }),
  gameSessionId: text("game_session_id")
    .notNull()
    .references(() => gameSessions.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(),
  data: jsonb("data").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

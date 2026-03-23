import {
  index as _index,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { operators } from "../operators/operators";
import { users } from "../users/users";

export const providerResponses = pgTable("provider_responses", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
  operatorId: text("operator_id").references(() => operators.id, {
    onDelete: "restrict",
  }),
  provider: varchar("provider", { length: 50 }).notNull(),
  gameId: varchar("game_id", { length: 100 }).notNull(),
  gameName: varchar("game_name", { length: 100 }).notNull(),
  action: varchar("action", { length: 50 }).notNull(),
  betAmount: numeric("bet_amount", { precision: 20, scale: 4 }).notNull(),
  winAmount: numeric("win_amount", { precision: 20, scale: 4 }).notNull(),
  multiplier: numeric("multiplier", { precision: 10, scale: 4 }).notNull(),
  responseData: jsonb("response_data").notNull(),
  requestData: jsonb("request_data"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

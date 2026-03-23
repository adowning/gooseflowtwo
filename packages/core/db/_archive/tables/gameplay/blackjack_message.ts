import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createId } from "../../../tables/utils";

export const blackjackMessage = pgTable("blackjack_message", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  event: text(),
  requestId: text("request_id"),
  payload: jsonb(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

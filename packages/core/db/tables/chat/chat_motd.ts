import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "../users/users";

export const chatMotd = pgTable("chat_motd", {
  id: text("id").primaryKey(),
  content: text("content").notNull(),
  updatedBy: text("updated_by").references(() => users.id),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

import { boolean, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const chatChannels = pgTable("chat_channels", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

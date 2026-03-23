import { boolean, index, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "../users/users";
import { createId } from "@paralleldrive/cuid2";

export const chatBans = pgTable(
  "chat_bans",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    bannedBy: text("banned_by")
      .notNull()
      .references(() => users.id),
    reason: text("reason"),
    expiresAt: timestamp("expires_at"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    userIdIdx: index("chat_bans_user_id_idx").on(table.userId),
    bannedByIdx: index("chat_bans_banned_by_idx").on(table.bannedBy),
    expiresAtIdx: index("chat_bans_expires_at_idx").on(table.expiresAt),
  }),
);

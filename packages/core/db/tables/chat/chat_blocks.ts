import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "../users/users";
import { createId } from "@paralleldrive/cuid2";

export const chatBlocks = pgTable(
  "chat_blocks",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    blockerId: text("blocker_id")
      .notNull()
      .references(() => users.id),
    blockedId: text("blocked_id")
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    blockerIdIdx: index("chat_blocks_blocker_id_idx").on(table.blockerId),
    blockedIdIdx: index("chat_blocks_blocked_id_idx").on(table.blockedId),
  }),
);

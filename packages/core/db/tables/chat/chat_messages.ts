import { boolean, index, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "../users/users";
import { createId } from "@paralleldrive/cuid2";
import { chatChannels } from "./chat_channels";

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    channelId: text("channel_id").references(() => chatChannels.id),
    channelType: text("channel_type").$type<"channel" | "dm">().notNull(),
    dmKey: text("dm_key"),
    senderId: text("sender_id")
      .notNull()
      .references(() => users.id),
    content: text("content").notNull(),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    senderIdIdx: index("chat_messages_sender_id_idx").on(table.senderId),
    channelIdIdx: index("chat_messages_channel_id_idx").on(table.channelId),
    dmKeyIdx: index("chat_messages_dm_key_idx").on(table.dmKey),
    createdAtIdx: index("chat_messages_created_at_idx").on(table.createdAt),
  }),
);

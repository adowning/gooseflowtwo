import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import { pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { createId } from "@paralleldrive/cuid2";
import { games } from "./games";
import { users } from "../users/users";

export const userFavorites = pgTable(
  "user_favorites",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    gameId: text("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("unique_user_game").on(table.userId, table.gameId),
  ]
);

export type UserFavorite = InferSelectModel<typeof userFavorites>;
export type UserFavoriteDraft = InferInsertModel<typeof userFavorites>;

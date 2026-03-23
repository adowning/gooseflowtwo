import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import { boolean, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

import type * as entities from "../base-types";
import { wallets } from "../financial/wallets";
import { operators } from "../operators/operators";
import { createId } from "@paralleldrive/cuid2";

export type User = InferSelectModel<typeof users>;
export type UserDraft = InferInsertModel<typeof users>;

export const users = pgTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),

  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  // isOnline: boolean("is_online").default(false).notNull(),
  type: text("type").notNull().$type<entities.UserType>().default("player"),
  gender: text("gender").notNull().default("unknown").$type<entities.UserGender>(),
  name: text("name"),
  surname: text("surname").notNull().default(""),
  caption: text("caption").notNull().default(""),
  username: text().notNull(),
  displayUsername: text("display_username").notNull(),
  email: text().notNull(),
  phone: text(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  phoneVerified: boolean("phone_verified").default(false).notNull(),
  avatar: text("avatar_url"),
  category: text(),
  activeWalletId: text("active_wallet_id")
    .notNull()
    .references(() => wallets.id),
  lastActivity: timestamp("last_activity"),
  age: integer().default(18).notNull(),
  location: text().default("Earth, MiddleNowhere").notNull(),
  xp: integer().default(0).notNull(),
  vipLevel: integer("vip_level").default(0).notNull(),
  activeOperatorId: text("active_operator_id")
    .references(() => operators.id)
    .notNull(),
  status: text().default("OFFLINE").notNull(),
  activeGameSessionId: text("active_game_session_id"),
  isBot: boolean("is_bot").default(false),
  roles: text("roles").$type<entities.UserRole>().array().notNull().default(["player"]),
  focusedTaskId: text("focused_task_id"),
  prospectivePoints: integer("prospective_points").notNull().default(0),
  permissions: jsonb("permissions").notNull().default([]).$type<entities.PermissionCode[]>(),
  notifications: jsonb("notifications")
    .notNull()
    .default([])
    .$type<entities.NotificationOption[]>(),
  referralCode: text("referral_code").unique(),
  cashtag: text("cashtag"),
  cashtagName: text("cashtag_name"),
  // lastDailySpin: timestamp("last_daily_spin"),
});

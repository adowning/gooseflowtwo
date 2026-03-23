import { boolean, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { operators } from "../operators/operators";
import { users } from "../users/users";
import { createId } from "@paralleldrive/cuid2";



// =============================================================================
// TABLE: operator_daily_bonus_configs
// Operator-specific prize configuration
// =============================================================================

type PrizeSegment = {
  segmentId: string;
  label: string;
  rewardType: "cash" | "free_spins";
  rewardAmount: number;
  probability: number;
};

type PrizeDayConfig = PrizeSegment[];

export const operatorDailyBonusConfigs = pgTable("operator_daily_bonus_configs", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  operatorId: text("operator_id")
    .notNull()
    .references(() => operators.id, { onDelete: "cascade" }),
  isEnabled: boolean("is_enabled").notNull().default(true),

  // Day 1 configurations (JSON-5 prize arrays)
  day1Config: jsonb("day1_config").notNull().$type<PrizeDayConfig>(),
  day2Config: jsonb("day2_config").notNull().$type<PrizeDayConfig>(),
  day3Config: jsonb("day3_config").notNull().$type<PrizeDayConfig>(),
  day4Config: jsonb("day4_config").notNull().$type<PrizeDayConfig>(),
  day5Config: jsonb("day5_config").notNull().$type<PrizeDayConfig>(),

  // Validation metadata
  lastValidatedAt: timestamp("last_validated_at"),
  validationErrors: jsonb("validation_errors").$type<string[]>(),

  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// =============================================================================
// TABLE: daily_login_streaks
// Tracks user's daily login streak progress
// =============================================================================

export const dailyLoginStreaks = pgTable("daily_login_streaks", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  operatorId: text("operator_id").notNull(), // Which operator's bonus
  currentDay: integer("current_day").notNull().default(1), // 1-5
  lastLoginAt: timestamp("last_login_at").notNull().defaultNow(),
  streakStartAt: timestamp("streak_start_at").notNull().defaultNow(),
  canClaimToday: boolean("can_claim_today").notNull().default(true),
  totalClaims: integer("total_claims").notNull().default(0),

  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// =============================================================================
// TABLE: daily_login_rewards
// Stores earned rewards from claiming a prize
// =============================================================================

export const dailyLoginRewards = pgTable("daily_login_rewards", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  streakId: text("streak_id").references(() => dailyLoginStreaks.id, {
    onDelete: "cascade",
  }),
  dayNumber: integer("day_number").notNull(), // 1-5
  rewardType: text("reward_type").notNull().$type<"cash" | "free_spins">(),
  rewardAmount: integer("reward_amount").notNull(), // cents for cash, count for spins
  claimed: boolean("claimed").notNull().default(false),
  claimedAt: timestamp("claimed_at"),
  expiresAt: timestamp("expires_at"), // 7 days to claim
  metadata: jsonb(), // store prize segment info
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

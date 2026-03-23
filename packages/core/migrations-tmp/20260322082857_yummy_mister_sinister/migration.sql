CREATE TABLE "daily_login_rewards" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"streak_id" text,
	"day_number" integer NOT NULL,
	"reward_type" text NOT NULL,
	"reward_amount" integer NOT NULL,
	"claimed" boolean DEFAULT false NOT NULL,
	"claimed_at" timestamp,
	"expires_at" timestamp,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_login_streaks" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"operator_id" text NOT NULL,
	"current_day" integer DEFAULT 1 NOT NULL,
	"last_login_at" timestamp DEFAULT now() NOT NULL,
	"streak_start_at" timestamp DEFAULT now() NOT NULL,
	"can_claim_today" boolean DEFAULT true NOT NULL,
	"total_claims" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "operator_daily_bonus_configs" (
	"id" text PRIMARY KEY,
	"operator_id" text NOT NULL,
	"is_enabled" boolean DEFAULT true NOT NULL,
	"day1_config" jsonb NOT NULL,
	"day2_config" jsonb NOT NULL,
	"day3_config" jsonb NOT NULL,
	"day4_config" jsonb NOT NULL,
	"day5_config" jsonb NOT NULL,
	"last_validated_at" timestamp,
	"validation_errors" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "daily_login_rewards" ADD CONSTRAINT "daily_login_rewards_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "daily_login_rewards" ADD CONSTRAINT "daily_login_rewards_streak_id_daily_login_streaks_id_fkey" FOREIGN KEY ("streak_id") REFERENCES "daily_login_streaks"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "daily_login_streaks" ADD CONSTRAINT "daily_login_streaks_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "operator_daily_bonus_configs" ADD CONSTRAINT "operator_daily_bonus_configs_operator_id_operators_id_fkey" FOREIGN KEY ("operator_id") REFERENCES "operators"("id") ON DELETE CASCADE;
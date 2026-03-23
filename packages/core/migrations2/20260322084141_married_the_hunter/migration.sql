CREATE TABLE "accounts" (
	"id" text PRIMARY KEY,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"operator_id" text,
	"user_id" text NOT NULL,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "affiliate_withdrawals" (
	"id" text PRIMARY KEY,
	"agent_id" text NOT NULL,
	"amount_cents" integer NOT NULL,
	"method" text NOT NULL,
	"destination" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"admin_note" text,
	"processed_by" text,
	"processed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "agent_profiles" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL UNIQUE,
	"is_super_agent" integer DEFAULT 0,
	"parent_agent_id" text,
	"total_customers" integer DEFAULT 0 NOT NULL,
	"net_customers" integer DEFAULT 0 NOT NULL,
	"net_deposited" integer DEFAULT 0 NOT NULL,
	"total_commission" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "agent_tree" (
	"ancestor_id" text,
	"descendant_id" text,
	"depth" integer NOT NULL,
	CONSTRAINT "agent_tree_pkey" PRIMARY KEY("ancestor_id","descendant_id")
);
--> statement-breakpoint
CREATE TABLE "api_keys" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"key" text NOT NULL,
	"user_id" text NOT NULL,
	"expires_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"metadata" jsonb,
	"enabled" boolean DEFAULT true NOT NULL,
	"permissions" text,
	"refill_interval" integer,
	"refill_amount" integer,
	"last_refill_at" timestamp,
	"rate_limit_enabled" boolean DEFAULT true NOT NULL,
	"rate_limit_time_window" integer,
	"rate_limit_max" integer,
	"request_count" integer DEFAULT 0 NOT NULL,
	"remaining" integer,
	"last_request" timestamp,
	"start" text,
	"prefix" text
);
--> statement-breakpoint
CREATE TABLE "arcade_jackpots" (
	"id" text PRIMARY KEY,
	"game_id" text,
	"name" text NOT NULL,
	"current_value" numeric(12,2) DEFAULT '0',
	"seed_value" numeric(12,2) DEFAULT '0',
	"contribution_rate" numeric(5,4) DEFAULT '0.01',
	"last_triggered_at" timestamp,
	"trigger_type" text DEFAULT 'progressive',
	"psum_threshold" numeric(12,2) DEFAULT '10000',
	"bssum_threshold" numeric(12,2) DEFAULT '5000',
	"is_active" boolean DEFAULT true,
	"metadata" jsonb DEFAULT '{"psum":0,"bssum":0}',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "arcade_players" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"game_id" text,
	"score" integer DEFAULT 0,
	"level" integer DEFAULT 1,
	"last_played_at" timestamp DEFAULT now(),
	"high_score" integer DEFAULT 0,
	"session_data" jsonb DEFAULT '{}',
	"achievements" jsonb DEFAULT '[]',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "arcade_sessions" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"game_id" text,
	"session_data" jsonb DEFAULT '{}',
	"final_score" integer DEFAULT 0,
	"is_tournament" boolean DEFAULT false,
	"tournament_id" text,
	"jackpot_triggered" boolean DEFAULT false,
	"jackpot_won" numeric(12,2) DEFAULT '0',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "arcade_tournaments" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"game_id" text,
	"start_time" timestamp NOT NULL,
	"end_time" timestamp NOT NULL,
	"entry_fee" numeric(10,2) DEFAULT '0',
	"prize_pool" numeric(10,2) DEFAULT '0',
	"status" text DEFAULT 'pending',
	"rules" jsonb DEFAULT '{}',
	"metadata" jsonb DEFAULT '{}',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"operator_id" text,
	"user_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bet_logs" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"wallet_id" text NOT NULL,
	"operator_id" text NOT NULL,
	"game_session_id" text NOT NULL,
	"game_id" text NOT NULL,
	"affiliate_id" text,
	"game_name" text NOT NULL,
	"bet_log_type" text,
	"status" text,
	"credits_bet" integer NOT NULL,
	"credits_won" integer NOT NULL,
	"net_credit_delta" integer NOT NULL,
	"jackpot_contribution" integer DEFAULT 0 NOT NULL,
	"vip_points_added" integer DEFAULT 0 NOT NULL,
	"processing_time_ms" integer,
	"spin_time" timestamp with time zone,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"game_data" jsonb
);
--> statement-breakpoint
CREATE TABLE "blackjack_bets" (
	"id" text PRIMARY KEY,
	"amount" jsonb NOT NULL,
	"payout" numeric(16,2) DEFAULT '0' NOT NULL,
	"multiplier" numeric(16,2) DEFAULT '1' NOT NULL,
	"cards" jsonb,
	"cards_left" jsonb,
	"cards_right" jsonb,
	"actions" jsonb,
	"seat" integer,
	"game_id" text,
	"user_id" text,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "blackjack_games" (
	"id" text PRIMARY KEY,
	"table" integer NOT NULL,
	"type" text NOT NULL,
	"state" text NOT NULL,
	"deck" jsonb,
	"dealer_cards" jsonb,
	"fair" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "blackjack_message" (
	"id" text PRIMARY KEY,
	"event" text,
	"request_id" text,
	"payload" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_bans" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"banned_by" text NOT NULL,
	"reason" text,
	"expires_at" timestamp,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_blocks" (
	"id" text PRIMARY KEY,
	"blocker_id" text NOT NULL,
	"blocked_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_channels" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" text PRIMARY KEY,
	"channel_id" text,
	"channel_type" text NOT NULL,
	"dm_key" text,
	"sender_id" text NOT NULL,
	"content" text NOT NULL,
	"is_deleted" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_motd" (
	"id" text PRIMARY KEY,
	"content" text NOT NULL,
	"updated_by" text,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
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
CREATE TABLE "deposit_logs" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"wallet_id" text NOT NULL,
	"operator_id" text NOT NULL,
	"amount_paid_in_cents" integer NOT NULL,
	"total_amount_received_in_cents" integer DEFAULT 0 NOT NULL,
	"bonus_amount_received_in_cents" integer DEFAULT 0 NOT NULL,
	"real_amount_received_in_cents" integer DEFAULT 0 NOT NULL,
	"method" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"total_amount_before" integer NOT NULL,
	"total_amount_after" integer NOT NULL,
	"deposit_wagering_required_before" integer,
	"deposit_wagering_required_after" integer,
	"completed_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"cashtag" text,
	"product" jsonb,
	"lucky_reels_claim_id" text,
	"lucky_reels_counted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "game_sessions" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"game_id" text NOT NULL,
	"auth_session_id" text,
	"developer" text NOT NULL,
	"wallet_id" text NOT NULL,
	"operator_id" text NOT NULL,
	"game_name" text NOT NULL,
	"is_bot" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"total_wagered" integer DEFAULT 0 NOT NULL,
	"total_won" integer DEFAULT 0 NOT NULL,
	"total_bets" integer DEFAULT 0 NOT NULL,
	"game_session_rtp" integer DEFAULT 0 NOT NULL,
	"player_starting_balance" integer,
	"player_ending_balance" integer,
	"duration" integer DEFAULT 0 NOT NULL,
	"session_data" jsonb,
	"metadata" jsonb DEFAULT '{"gameData":{},"jackpots":{}}',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "games" (
	"id" text PRIMARY KEY,
	"version" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"name" text NOT NULL,
	"title" text NOT NULL,
	"category" text DEFAULT 'slots' NOT NULL,
	"orientation" text,
	"is_portrait" boolean DEFAULT true NOT NULL,
	"thumbnail_url" text,
	"current_rtp" integer,
	"target_rtp" integer,
	"game_status" text,
	"url" text,
	"volatility" integer DEFAULT 1 NOT NULL,
	"developer" text NOT NULL,
	"total_bet_amount" integer DEFAULT 0 NOT NULL,
	"total_won_amount" integer DEFAULT 0 NOT NULL,
	"total_bets" integer DEFAULT 0 NOT NULL,
	"total_wins" integer DEFAULT 0 NOT NULL,
	"hit_percentage" integer DEFAULT 0 NOT NULL,
	"total_seconds_played" integer DEFAULT 0 NOT NULL,
	"reel_strips" jsonb DEFAULT '{"base":{}}',
	"distinct_players" text[] DEFAULT '{}'::text[],
	"started_at" timestamp DEFAULT now(),
	"min_bet" integer DEFAULT 100,
	"max_bet" integer DEFAULT 100000,
	"is_featured" boolean DEFAULT false,
	"goldsvet_data" jsonb,
	"relax_data" jsonb,
	"hacksaw_data" jsonb,
	"paytable" jsonb,
	"lines_percent_config" jsonb,
	"jackpot_group_type" text DEFAULT 'none' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "leaderboards" (
	"id" text PRIMARY KEY,
	"winners" jsonb DEFAULT '[]' NOT NULL,
	"duration" integer NOT NULL,
	"type" text NOT NULL,
	"state" text DEFAULT 'active' NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lucky_reels_claims" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"wallet_id" text NOT NULL,
	"eligible_deposit_ids" text[] NOT NULL,
	"selected_deposit_id" text,
	"percentage_applied" integer,
	"amount_won_in_cents" integer,
	"status" text DEFAULT 'eligible' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp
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
CREATE TABLE "operator_daily_stats" (
	"operator_id" text,
	"date" timestamp DEFAULT now(),
	"total_turnover_credits" integer DEFAULT 0 NOT NULL,
	"total_payout_credits" integer DEFAULT 0 NOT NULL,
	"ggr_gross_credits" integer DEFAULT 0 NOT NULL,
	"ggr_real_credits" integer DEFAULT 0 NOT NULL,
	"ggr_bonus_credits" integer DEFAULT 0 NOT NULL,
	"beginning_bank_balance" integer DEFAULT 0 NOT NULL,
	"ending_bank_balance" integer DEFAULT 0 NOT NULL,
	"total_fiat_cash_in_cents" integer DEFAULT 0 NOT NULL,
	"total_bets" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "operator_daily_stats_pkey" PRIMARY KEY("operator_id","date")
);
--> statement-breakpoint
CREATE TABLE "operators" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"ggr_share_percent" numeric(5,2) DEFAULT '15' NOT NULL,
	"loyalty_contribution_percent" numeric(5,2) DEFAULT '5' NOT NULL,
	"wager_multiplier" integer DEFAULT 10 NOT NULL,
	"weekly_turnover_credits" integer DEFAULT 0 NOT NULL,
	"weekly_payout_credits" integer DEFAULT 0 NOT NULL,
	"weekly_net_ggr_credits" integer DEFAULT 0 NOT NULL,
	"weekly_ggr_bonus_credits" integer DEFAULT 0 NOT NULL,
	"weekly_ggr_real_credits" integer DEFAULT 0 NOT NULL,
	"total_loyalty_contribution_cents" integer DEFAULT 0 NOT NULL,
	"current_bank_credit_balance" integer DEFAULT 0 NOT NULL,
	"total_credits_issued_from_bank" integer DEFAULT 0 NOT NULL,
	"lifetime_gross_cash_in_cents" integer DEFAULT 0 NOT NULL,
	"total_discounts_granted_cents" integer DEFAULT 0 NOT NULL,
	"current_player_liability_credits" integer DEFAULT 0 NOT NULL,
	"emergency_stop" boolean DEFAULT false NOT NULL,
	"price_level" integer DEFAULT 0 NOT NULL,
	"prestige" integer DEFAULT 0 NOT NULL,
	"balance" numeric DEFAULT '0' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"city" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" text PRIMARY KEY,
	"title" text NOT NULL,
	"operator_id" text NOT NULL,
	"price_in_cents" integer NOT NULL,
	"amount_to_receive_in_credits" integer NOT NULL,
	"bonus_total_in_credits" integer DEFAULT 0 NOT NULL,
	"total_discount_in_cents" integer DEFAULT 0 NOT NULL,
	"bonus_spins" integer DEFAULT 0 NOT NULL,
	"best_value" boolean DEFAULT false NOT NULL,
	"url" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"image" text,
	"targeting" text DEFAULT 'all' NOT NULL,
	"min_deposits" integer DEFAULT 0 NOT NULL,
	"availability" text DEFAULT 'both' NOT NULL,
	"theme_color" text DEFAULT 'purple' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "provider_responses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text,
	"operator_id" text,
	"provider" varchar(50) NOT NULL,
	"game_id" varchar(100) NOT NULL,
	"game_name" varchar(100) NOT NULL,
	"action" varchar(50) NOT NULL,
	"bet_amount" numeric(20,4) NOT NULL,
	"win_amount" numeric(20,4) NOT NULL,
	"multiplier" numeric(10,4) NOT NULL,
	"response_data" jsonb NOT NULL,
	"request_data" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "provider_sessions" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"game_id" text NOT NULL,
	"game_session_id" text NOT NULL,
	"provider" text NOT NULL,
	"data" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "spin_logs" (
	"id" text PRIMARY KEY,
	"game_id" text,
	"user_id" text,
	"game_name" text NOT NULL,
	"provider" text NOT NULL,
	"bet_amount" numeric(10,2) NOT NULL,
	"win_amount" numeric(10,2) NOT NULL,
	"multiplier" integer NOT NULL,
	"response" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"type" text DEFAULT 'player' NOT NULL,
	"gender" text DEFAULT 'unknown' NOT NULL,
	"name" text,
	"surname" text DEFAULT '' NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	"username" text NOT NULL,
	"display_username" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"email_verified" boolean DEFAULT false NOT NULL,
	"phone_verified" boolean DEFAULT false NOT NULL,
	"avatar_url" text,
	"category" text,
	"active_wallet_id" text NOT NULL,
	"last_activity" timestamp,
	"age" integer DEFAULT 18 NOT NULL,
	"location" text DEFAULT 'Earth, MiddleNowhere' NOT NULL,
	"xp" integer DEFAULT 0 NOT NULL,
	"vip_level" integer DEFAULT 0 NOT NULL,
	"active_operator_id" text NOT NULL,
	"status" text DEFAULT 'OFFLINE' NOT NULL,
	"active_game_session_id" text,
	"is_bot" boolean DEFAULT false,
	"roles" text[] DEFAULT '{player}'::text[] NOT NULL,
	"focused_task_id" text,
	"prospective_points" integer DEFAULT 0 NOT NULL,
	"permissions" jsonb DEFAULT '[]' NOT NULL,
	"notifications" jsonb DEFAULT '[]' NOT NULL,
	"referral_code" text UNIQUE,
	"cashtag" text,
	"cashtag_name" text
);
--> statement-breakpoint
CREATE TABLE "verifications" (
	"id" text PRIMARY KEY,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vip_ranks" (
	"id" text PRIMARY KEY,
	"operator_id" text NOT NULL,
	"name" text NOT NULL,
	"icon" text,
	"min_xp" integer NOT NULL,
	"max_bet" integer DEFAULT 100,
	"daily_cashback_max" integer DEFAULT 0,
	"vip_spin_max_amount" integer DEFAULT 0,
	"levels" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vip_reward_logs" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"type" text NOT NULL,
	"amount" integer NOT NULL,
	"currency" text DEFAULT 'USD' NOT NULL,
	"claimed" boolean DEFAULT false NOT NULL,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallets" (
	"id" text PRIMARY KEY,
	"user_id" text,
	"operator_id" text NOT NULL,
	"credit_balance" integer DEFAULT 0 NOT NULL,
	"bet_count" integer DEFAULT 0 NOT NULL,
	"total_credits_bet" integer DEFAULT 0 NOT NULL,
	"total_credits_won" integer DEFAULT 0 NOT NULL,
	"wager_remaining_in_cents" integer DEFAULT 0 NOT NULL,
	"wager_requirement_in_cents" integer DEFAULT 0 NOT NULL,
	"total_fiat_deposited" integer DEFAULT 0 NOT NULL,
	"total_credits_from_deposits" integer DEFAULT 0 NOT NULL,
	"total_fiat_cashed_out" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "withdrawal_logs" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"operator_id" text NOT NULL,
	"wallet_id" text NOT NULL,
	"amount_cents" integer NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"method" text,
	"destination" text,
	"admin_note" text,
	"processed_by" text,
	"processed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "agent_tree_depth_idx" ON "agent_tree" ("depth");--> statement-breakpoint
CREATE INDEX "agent_tree_descendant_id_idx" ON "agent_tree" ("descendant_id");--> statement-breakpoint
CREATE INDEX "chat_bans_user_id_idx" ON "chat_bans" ("user_id");--> statement-breakpoint
CREATE INDEX "chat_bans_banned_by_idx" ON "chat_bans" ("banned_by");--> statement-breakpoint
CREATE INDEX "chat_bans_expires_at_idx" ON "chat_bans" ("expires_at");--> statement-breakpoint
CREATE INDEX "chat_blocks_blocker_id_idx" ON "chat_blocks" ("blocker_id");--> statement-breakpoint
CREATE INDEX "chat_blocks_blocked_id_idx" ON "chat_blocks" ("blocked_id");--> statement-breakpoint
CREATE INDEX "chat_messages_sender_id_idx" ON "chat_messages" ("sender_id");--> statement-breakpoint
CREATE INDEX "chat_messages_channel_id_idx" ON "chat_messages" ("channel_id");--> statement-breakpoint
CREATE INDEX "chat_messages_dm_key_idx" ON "chat_messages" ("dm_key");--> statement-breakpoint
CREATE INDEX "chat_messages_created_at_idx" ON "chat_messages" ("created_at");--> statement-breakpoint
CREATE INDEX "deposit_logs_user_status_claim_idx" ON "deposit_logs" ("user_id","status","lucky_reels_claim_id");--> statement-breakpoint
CREATE INDEX "lr_claims_user_status_idx" ON "lucky_reels_claims" ("user_id","status");--> statement-breakpoint
CREATE INDEX "lr_claims_selected_deposit_idx" ON "lucky_reels_claims" ("selected_deposit_id");--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "affiliate_withdrawals" ADD CONSTRAINT "affiliate_withdrawals_agent_id_users_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "affiliate_withdrawals" ADD CONSTRAINT "affiliate_withdrawals_processed_by_users_id_fkey" FOREIGN KEY ("processed_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "agent_profiles" ADD CONSTRAINT "agent_profiles_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "agent_profiles" ADD CONSTRAINT "agent_profiles_parent_agent_id_users_id_fkey" FOREIGN KEY ("parent_agent_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "agent_tree" ADD CONSTRAINT "agent_tree_ancestor_id_users_id_fkey" FOREIGN KEY ("ancestor_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "agent_tree" ADD CONSTRAINT "agent_tree_descendant_id_users_id_fkey" FOREIGN KEY ("descendant_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "api_keys" ADD CONSTRAINT "api_keys_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "arcade_jackpots" ADD CONSTRAINT "arcade_jackpots_game_id_games_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id");--> statement-breakpoint
ALTER TABLE "arcade_players" ADD CONSTRAINT "arcade_players_game_id_games_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id");--> statement-breakpoint
ALTER TABLE "arcade_sessions" ADD CONSTRAINT "arcade_sessions_game_id_games_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id");--> statement-breakpoint
ALTER TABLE "arcade_sessions" ADD CONSTRAINT "arcade_sessions_tournament_id_arcade_tournaments_id_fkey" FOREIGN KEY ("tournament_id") REFERENCES "arcade_tournaments"("id");--> statement-breakpoint
ALTER TABLE "arcade_tournaments" ADD CONSTRAINT "arcade_tournaments_game_id_games_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id");--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "bet_logs" ADD CONSTRAINT "bet_logs_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "bet_logs" ADD CONSTRAINT "bet_logs_wallet_id_wallets_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "bet_logs" ADD CONSTRAINT "bet_logs_operator_id_operators_id_fkey" FOREIGN KEY ("operator_id") REFERENCES "operators"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "bet_logs" ADD CONSTRAINT "bet_logs_game_session_id_game_sessions_id_fkey" FOREIGN KEY ("game_session_id") REFERENCES "game_sessions"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "bet_logs" ADD CONSTRAINT "bet_logs_game_id_games_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "bet_logs" ADD CONSTRAINT "bet_logs_affiliate_id_users_id_fkey" FOREIGN KEY ("affiliate_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "blackjack_bets" ADD CONSTRAINT "blackjack_bets_game_id_blackjack_games_id_fkey" FOREIGN KEY ("game_id") REFERENCES "blackjack_games"("id");--> statement-breakpoint
ALTER TABLE "blackjack_bets" ADD CONSTRAINT "blackjack_bets_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "chat_bans" ADD CONSTRAINT "chat_bans_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "chat_bans" ADD CONSTRAINT "chat_bans_banned_by_users_id_fkey" FOREIGN KEY ("banned_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "chat_blocks" ADD CONSTRAINT "chat_blocks_blocker_id_users_id_fkey" FOREIGN KEY ("blocker_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "chat_blocks" ADD CONSTRAINT "chat_blocks_blocked_id_users_id_fkey" FOREIGN KEY ("blocked_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_channel_id_chat_channels_id_fkey" FOREIGN KEY ("channel_id") REFERENCES "chat_channels"("id");--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_sender_id_users_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "chat_motd" ADD CONSTRAINT "chat_motd_updated_by_users_id_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "daily_login_rewards" ADD CONSTRAINT "daily_login_rewards_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "daily_login_rewards" ADD CONSTRAINT "daily_login_rewards_streak_id_daily_login_streaks_id_fkey" FOREIGN KEY ("streak_id") REFERENCES "daily_login_streaks"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "daily_login_streaks" ADD CONSTRAINT "daily_login_streaks_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "deposit_logs" ADD CONSTRAINT "deposit_logs_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "deposit_logs" ADD CONSTRAINT "deposit_logs_wallet_id_wallets_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "deposit_logs" ADD CONSTRAINT "deposit_logs_operator_id_operators_id_fkey" FOREIGN KEY ("operator_id") REFERENCES "operators"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "deposit_logs" ADD CONSTRAINT "deposit_logs_lucky_reels_claim_id_lucky_reels_claims_id_fkey" FOREIGN KEY ("lucky_reels_claim_id") REFERENCES "lucky_reels_claims"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_game_id_games_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_wallet_id_wallets_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_operator_id_operators_id_fkey" FOREIGN KEY ("operator_id") REFERENCES "operators"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "operator_daily_bonus_configs" ADD CONSTRAINT "operator_daily_bonus_configs_operator_id_operators_id_fkey" FOREIGN KEY ("operator_id") REFERENCES "operators"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "operator_daily_stats" ADD CONSTRAINT "operator_daily_stats_operator_id_operators_id_fkey" FOREIGN KEY ("operator_id") REFERENCES "operators"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_operator_id_operators_id_fkey" FOREIGN KEY ("operator_id") REFERENCES "operators"("id");--> statement-breakpoint
ALTER TABLE "provider_responses" ADD CONSTRAINT "provider_responses_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "provider_responses" ADD CONSTRAINT "provider_responses_operator_id_operators_id_fkey" FOREIGN KEY ("operator_id") REFERENCES "operators"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "provider_sessions" ADD CONSTRAINT "provider_sessions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "provider_sessions" ADD CONSTRAINT "provider_sessions_game_id_games_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "provider_sessions" ADD CONSTRAINT "provider_sessions_game_session_id_game_sessions_id_fkey" FOREIGN KEY ("game_session_id") REFERENCES "game_sessions"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_active_wallet_id_wallets_id_fkey" FOREIGN KEY ("active_wallet_id") REFERENCES "wallets"("id");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_active_operator_id_operators_id_fkey" FOREIGN KEY ("active_operator_id") REFERENCES "operators"("id");--> statement-breakpoint
ALTER TABLE "vip_ranks" ADD CONSTRAINT "vip_ranks_operator_id_operators_id_fkey" FOREIGN KEY ("operator_id") REFERENCES "operators"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "vip_reward_logs" ADD CONSTRAINT "vip_reward_logs_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "withdrawal_logs" ADD CONSTRAINT "withdrawal_logs_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "withdrawal_logs" ADD CONSTRAINT "withdrawal_logs_operator_id_operators_id_fkey" FOREIGN KEY ("operator_id") REFERENCES "operators"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "withdrawal_logs" ADD CONSTRAINT "withdrawal_logs_wallet_id_wallets_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "withdrawal_logs" ADD CONSTRAINT "withdrawal_logs_processed_by_users_id_fkey" FOREIGN KEY ("processed_by") REFERENCES "users"("id") ON DELETE SET NULL;
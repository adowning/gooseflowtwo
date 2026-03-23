CREATE TABLE "accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api_keys" (
	"id" text PRIMARY KEY NOT NULL,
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
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"operator_id" text,
	"user_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verifications" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "operator_daily_stats" (
	"operator_id" text DEFAULT 'house' NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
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
	CONSTRAINT "operator_daily_stats_operator_id_date_pk" PRIMARY KEY("operator_id","date")
);
--> statement-breakpoint
CREATE TABLE "operators" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"ggr_share_percent" numeric(5, 2) DEFAULT '15' NOT NULL,
	"loyalty_contribution_percent" numeric(5, 2) DEFAULT '5' NOT NULL,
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
	"balance" numeric DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"city" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "permissions" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"is_online" boolean DEFAULT false NOT NULL,
	"type" text DEFAULT 'player' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"gender" text DEFAULT 'unknown' NOT NULL,
	"name" text,
	"surname" text DEFAULT '' NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	"username" text NOT NULL,
	"display_username" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"avatar" text,
	"category" text,
	"active_wallet_id" text NOT NULL,
	"last_activity" timestamp,
	"age" integer DEFAULT 18 NOT NULL,
	"location" text DEFAULT 'Earth, MiddleNowhere' NOT NULL,
	"xp" integer DEFAULT 0 NOT NULL,
	"vip_level" integer DEFAULT 0 NOT NULL,
	"active_operator_id" text DEFAULT 'xsygS7w3rf4fCyhouse' NOT NULL,
	"status" text DEFAULT 'OFFLINE' NOT NULL,
	"active_game_session_id" text,
	"is_bot" boolean DEFAULT false,
	"is_agent" boolean DEFAULT false,
	"is_super_agent" boolean DEFAULT false,
	"parent_agent_id" text,
	"total_customers" integer DEFAULT 0,
	"net_customers" integer DEFAULT 0,
	"net_deposited" integer DEFAULT 0,
	"total_commission" integer DEFAULT 0,
	"roles" text[] DEFAULT '{"player"}' NOT NULL,
	"phone" text,
	"avatar_url" text,
	"focused_task_id" text,
	"prospective_points" integer DEFAULT 0 NOT NULL,
	"permissions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"notifications" jsonb DEFAULT '[]'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bet_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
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
	"game_data" jsonb,
	"wallet_id" text
);
--> statement-breakpoint
CREATE TABLE "deposit_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"operator_id" text DEFAULT 'xsygS7wl82MSXdkyH4N9OOiZzCyhouse' NOT NULL,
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
	"cashtag" text NOT NULL,
	"product" jsonb
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" text PRIMARY KEY NOT NULL,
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
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallets" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"operator_id" text NOT NULL,
	"wager_remaining_in_cents" integer DEFAULT 0 NOT NULL,
	"wager_requirement_in_cents" integer DEFAULT 0 NOT NULL,
	"fiat_balance_cents" integer DEFAULT 0 NOT NULL,
	"credit_balance" integer DEFAULT 0 NOT NULL,
	"bonus_balance" integer DEFAULT 0 NOT NULL,
	"total_credits_bet" integer DEFAULT 0,
	"total_credits_won" integer DEFAULT 0,
	"total_credits_socialized" integer DEFAULT 0,
	"total_fiat_deposited" integer DEFAULT 0 NOT NULL,
	"total_fiat_cashed_out" integer DEFAULT 0 NOT NULL,
	"bet_count" integer DEFAULT 0,
	"status" text DEFAULT 'active' NOT NULL,
	"total_current_wagering_remaining" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "withdrawal_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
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
CREATE TABLE "blackjack_games" (
	"id" text PRIMARY KEY NOT NULL,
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
	"id" text PRIMARY KEY NOT NULL,
	"event" text,
	"request_id" text,
	"payload" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "client_levels" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"level" integer NOT NULL,
	"cashback" integer NOT NULL,
	"amount_to_unlock" numeric NOT NULL
);
--> statement-breakpoint
CREATE TABLE "game_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"game_id" text NOT NULL,
	"developer" text NOT NULL,
	"wallet_id" text NOT NULL,
	"operator_id" text NOT NULL,
	"game_name" text NOT NULL,
	"is_bot" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"total_wagered" integer DEFAULT 0,
	"total_won" integer DEFAULT 0,
	"total_bets" integer DEFAULT 0,
	"game_session_rtp" integer DEFAULT 0,
	"player_starting_balance" integer,
	"player_ending_balance" integer,
	"duration" integer DEFAULT 0,
	"session_data" jsonb,
	"metadata" jsonb DEFAULT '{"gameData":{},"jackpots":{}}'::jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "games" (
	"id" text PRIMARY KEY NOT NULL,
	"version" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"name" text NOT NULL,
	"title" text,
	"description" text,
	"category" text DEFAULT 'slots' NOT NULL,
	"thumbnail_url" text,
	"developer_meta" jsonb,
	"url" text,
	"volatility" integer DEFAULT 1 NOT NULL,
	"developer" text,
	"current_rtp" integer DEFAULT 0,
	"target_rtp" integer,
	"game_status" text DEFAULT 'active' NOT NULL,
	"total_bet_amount" integer DEFAULT 0,
	"total_won_amount" integer DEFAULT 0,
	"total_bets" integer DEFAULT 0,
	"total_wins" integer DEFAULT 0,
	"hit_percentage" integer DEFAULT 0,
	"total_seconds_played" integer DEFAULT 0,
	"reel_strips" jsonb DEFAULT '{"base":{}}'::jsonb,
	"distinct_players" text[] DEFAULT '{""}',
	"started_at" timestamp DEFAULT now(),
	"min_bet" integer DEFAULT 100,
	"max_bet" integer DEFAULT 100000,
	"is_featured" boolean DEFAULT false,
	"goldsvet_data" jsonb,
	"relax_data" jsonb,
	"hacksaw_data" jsonb,
	"paytable" jsonb,
	"lines_percent_config" jsonb,
	"settings" jsonb,
	"internal" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "redtiger_settings" (
	"id" text PRIMARY KEY NOT NULL,
	"game_id" text NOT NULL,
	"game_name" text NOT NULL,
	"success" boolean DEFAULT true,
	"raw_data" jsonb,
	"user_id" text NOT NULL,
	"user_token" text NOT NULL,
	"user_session_id" text NOT NULL,
	"user_can_gamble" boolean DEFAULT false,
	"user_country" text,
	"user_casino" text,
	"user_currency_code" text,
	"user_currency_symbol" text,
	"user_server_time" timestamp,
	"user_balance_cash" integer,
	"user_balance_free_bets" integer,
	"user_balance_bonus" integer,
	"user_stakes_default_index" integer,
	"user_stakes_last_index" integer,
	"game_cols" integer,
	"game_rows" integer,
	"game_pays_type" text,
	"game_version" text,
	"game_volatility_index" integer,
	"game_rtp_default" integer,
	"game_has_gamble" boolean,
	"game_has_feature_buy" boolean,
	"launcher_version" text,
	"user_bonuses" jsonb DEFAULT '[]'::jsonb,
	"user_autoplay" jsonb,
	"game_lines" jsonb,
	"game_tiles" jsonb,
	"game_features" jsonb,
	"game_multiplier_sequence" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"response" jsonb
);
--> statement-breakpoint
CREATE TABLE "spin_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"game_id" text NOT NULL,
	"provider" text NOT NULL,
	"bet_amount" numeric(10, 2) NOT NULL,
	"win_amount" numeric(10, 2) NOT NULL,
	"multiplier" integer NOT NULL,
	"user_id" text,
	"response" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"game_name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vip_ranks" (
	"id" text PRIMARY KEY NOT NULL,
	"operator_id" text,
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
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"type" text NOT NULL,
	"amount" integer NOT NULL,
	"currency" text DEFAULT 'USD',
	"claimed" boolean DEFAULT false,
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "api_keys" ADD CONSTRAINT "api_keys_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_active_wallet_id_wallets_id_fk" FOREIGN KEY ("active_wallet_id") REFERENCES "public"."wallets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_active_operator_id_operators_id_fk" FOREIGN KEY ("active_operator_id") REFERENCES "public"."operators"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_operator_id_operators_id_fk" FOREIGN KEY ("operator_id") REFERENCES "public"."operators"("id") ON DELETE no action ON UPDATE no action;
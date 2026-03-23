ALTER TABLE "operators" ALTER COLUMN "balance" SET DEFAULT '0';--> statement-breakpoint
ALTER TABLE "bet_logs" ALTER COLUMN "wallet_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "wallets" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "wallets" ALTER COLUMN "credit_balance" SET DATA TYPE bigint;--> statement-breakpoint
ALTER TABLE "client_levels" ALTER COLUMN "amount_to_unlock" SET DATA TYPE double precision;--> statement-breakpoint
ALTER TABLE "game_sessions" ALTER COLUMN "player_starting_balance" SET DATA TYPE bigint;--> statement-breakpoint
ALTER TABLE "game_sessions" ALTER COLUMN "player_ending_balance" SET DATA TYPE bigint;--> statement-breakpoint
ALTER TABLE "game_sessions" ALTER COLUMN "duration" SET DATA TYPE bigint;--> statement-breakpoint
ALTER TABLE "deposit_logs" ADD COLUMN "wallet_id" text NOT NULL;--> statement-breakpoint
ALTER TABLE "withdrawal_logs" ADD COLUMN "operator_id" text NOT NULL;--> statement-breakpoint
ALTER TABLE "withdrawal_logs" ADD COLUMN "wallet_id" text NOT NULL;--> statement-breakpoint
ALTER TABLE "wallets" DROP COLUMN "total_current_wagering_remaining";
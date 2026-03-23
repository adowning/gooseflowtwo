/**
 * Shared Blackjack types for @cashflow/core
 * Used by both server and client
 */

import { z } from "zod";

// ============================================================================
// Card Types
// ============================================================================

export interface Card {
  rank: string;
  suit: string;
}

export const CardRankSchema = z.enum([
  "A",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
]);
export type CardRank = z.infer<typeof CardRankSchema>;

export const CardSuitSchema = z.enum(["club", "spade", "heart", "diamond"]);
export type CardSuit = z.infer<typeof CardSuitSchema>;

export const CardSchema = z.object({
  rank: z.string(),
  suit: z.string(),
});

// ============================================================================
// Player Types
// ============================================================================

export interface BetAmount {
  main: number;
  sideLeft: number;
  sideRight: number;
}

export const BetAmountSchema = z.object({
  main: z.number(),
  sideLeft: z.number(),
  sideRight: z.number(),
});

export interface PlayerBet {
  _id?: string;
  amount: BetAmount;
  actions: string[];
  cards: Card[];
  cardsLeft?: Card[];
  cardsRight?: Card[];
  payout?: number;
  multiplier?: number;
  seat: number;
}

export const PlayerBetSchema = z.object({
  _id: z.string().optional(),
  amount: BetAmountSchema,
  actions: z.array(z.string()),
  cards: z.array(CardSchema),
  cardsLeft: z.array(CardSchema),
  cardsRight: z.array(CardSchema),
});

export interface PlayerUser {
  id: string;
  username: string;
  avatar?: string;
  balance?: number;
}

export const PlayerUserSchema = z.object({
  id: z.string(),
  username: z.string(),
  avatar: z.string().optional().default(""),
  balance: z.number().optional(),
});

export interface Player {
  seat: number;
  user: PlayerUser;
  bet: PlayerBet | null;
}

export const PlayerSchema = z.object({
  seat: z.number(),
  user: PlayerUserSchema,
  bet: PlayerBetSchema.nullable(),
});

// ============================================================================
// Game Types
// ============================================================================

export type GameState = "created" | "countdown" | "running" | "completed";
export type BlackjackGameType = "standard" | "whale";

export const GameStateSchema = z.enum(["created", "countdown", "running", "completed"]);
export const BlackjackGameTypeSchema = z.enum(["standard", "whale"]);

export interface FairData {
  seedServer: string;
  seedPublic: string;
  hash: string;
  blockId: string;
}

export const FairDataSchema = z.object({
  seedServer: z.string(),
  seedPublic: z.string(),
  hash: z.string(),
  blockId: z.string(),
});

export interface BlackjackGameState {
  id: string;
  type: BlackjackGameType;
  state: GameState;
  updatedAt: string;
  dealerCards: Card[];
  fair?: FairData;
}

export const BlackjackGameStateSchema = z.object({
  id: z.string(),
  type: BlackjackGameTypeSchema,
  state: GameStateSchema,
  updatedAt: z.string(),
  dealerCards: z.array(CardSchema),
  fair: FairDataSchema.optional(),
});

// ============================================================================
// Table Types
// ============================================================================

export interface BlackjackTable {
  table: number;
  game: BlackjackGameState;
  players: Player[];
  playersPos: number | "all" | null;
}

export const BlackjackTableSchema = z.object({
  table: z.number(),
  game: BlackjackGameStateSchema,
  players: z.array(PlayerSchema),
  playersPos: z.union([z.number(), z.literal("all")]).nullable(),
});

// ============================================================================
// Action Payloads
// ============================================================================

export interface JoinPayload {
  table: number;
  seat: number;
}

export const JoinPayloadSchema = z.object({
  table: z.number(),
  seat: z.number(),
});

export interface BetPayload {
  table: number;
  bets: Array<{
    seat: number;
    amount: BetAmount;
  }>;
}

export const BetPayloadSchema = z.object({
  table: z.number(),
  bets: z.array(
    z.object({
      seat: z.number(),
      amount: BetAmountSchema,
    }),
  ),
});

export interface ClearPayload {
  table: number;
}

export const ClearPayloadSchema = z.object({
  table: z.number(),
});

export interface InsurancePayload {
  table: number;
  insurance: boolean;
}

export const InsurancePayloadSchema = z.object({
  table: z.number(),
  insurance: z.boolean(),
});

export interface HitPayload {
  table: number;
  seat: number;
}

export const HitPayloadSchema = z.object({
  table: z.number(),
  seat: z.number(),
});

export interface StandPayload {
  table: number;
  seat: number;
}

export const StandPayloadSchema = z.object({
  table: z.number(),
  seat: z.number(),
});

export interface SplitPayload {
  table: number;
  seat: number;
}

export const SplitPayloadSchema = z.object({
  table: z.number(),
  seat: z.number(),
});

export interface DoublePayload {
  table: number;
  seat: number;
}

export const DoublePayloadSchema = z.object({
  table: z.number(),
  seat: z.number(),
});

// ============================================================================
// Response Types
// ============================================================================

export interface ActionResponse {
  type: string;
  success: boolean;
  error?: string;
  balance?: number;
}

export interface TableUpdateResponse {
  type: "table";
  table: BlackjackTable;
}

// ============================================================================
// Client Types
// ============================================================================

export interface RecentBet {
  seat: number;
  amount: number;
}

import type { Game } from "@cashflow/core";
import z from "zod";

type BetLogWithUser = {
  id: string;
  userId: string;
  gameName: string;
  creditsBet: number;
  creditsWon: number;
  createdAt: string;
  username: string | null;
  displayUsername: string | null;
  avatar: string | null;
};

type ProviderResponseWithUser = {
  id: string;
  gameName: string;
  betAmount: string;
  winAmount: string;
  multiplier: string;
  createdAt: string;
};

export type GetGameDetailsResponse = {
  game: Game;
  betLogs: BetLogWithUser[];
  providerResponses: ProviderResponseWithUser[];
};

export const BASE_URL = "https://api.cashflowcasino.com";

export const GameNameSchema = z.object({
  name: z.string().min(1, "Game name is required"),
  version: z.string().optional(),
});

export type GameEnterInput = z.infer<typeof GameNameSchema>;

export const PaginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  perPage: z.coerce.number().min(1).max(100).default(20),
});

export const SearchSchema = z
  .object({
    query: z.string().optional(),
    category: z.string().optional(),
    developer: z.string().optional(),
    isFeatured: z.boolean().optional(),
  })
  .merge(PaginationSchema);

import { z } from "zod";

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
  rank: CardRankSchema,
  suit: CardSuitSchema,
});
export type Card = z.infer<typeof CardSchema>;

export const PlayerSchema = z.object({
  seat: z.number(),
  user: z.object({
    id: z.string(),
    username: z.string(),
    avatar: z.string(),
  }),
  bet: z
    .object({
      amount: z.object({
        main: z.number(),
        sideLeft: z.number(),
        sideRight: z.number(),
      }),
      actions: z.array(z.string()),
      cards: z.array(CardSchema),
      cardsLeft: z.array(CardSchema),
      cardsRight: z.array(CardSchema),
    })
    .nullable(),
});
export type Player = z.infer<typeof PlayerSchema>;

export const BlackjackGameSchema = z.object({
  id: z.string(),
  type: z.enum(["standard", "whale"]),
  state: z.enum(["created", "countdown", "running", "completed"]),
  updatedAt: z.string(),
  dealerCards: z.array(CardSchema),
});
export type BlackjackGame = z.infer<typeof BlackjackGameSchema>;

export const BlackjackTableSchema = z.object({
  table: z.number(),
  game: BlackjackGameSchema,
  players: z.array(PlayerSchema),
  playersPos: z.union([z.number(), z.literal("all")]).nullable(),
});
export type BlackjackTable = z.infer<typeof BlackjackTableSchema>;

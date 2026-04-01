// ============================================================
// Relax Gaming Types
// ============================================================

import z from "zod";
import type { UnifiedAuthRequest } from "../../gameSession/schema";

// Re-aliased to match what it was likely intended for
type UniversalGameRequest = Record<string, unknown>;

export const RelaxSpinRequestSchema = z
  .object({
    g: z.string().min(1, "Game code is required"),
    sid: z.string(),
    ba: z.number().optional(),
    ga: z.string().optional(),
    timestamp: z.number().optional(),
  })
  .passthrough();

export type RelaxSpinRequest = z.infer<typeof RelaxSpinRequestSchema>;

export const RelaxGameFinishedRequestSchema = z.object({
  g: z.string(),
  sid: z.string(),
  restoreVersion: z.number().optional(),
});

export type RelaxGameFinishedRequest = z.infer<typeof RelaxGameFinishedRequestSchema>;

export const RelaxPingRequestSchema = z.object({
  sid: z.string(),
});

export type RelaxPingRequest = z.infer<typeof RelaxPingRequestSchema>;

export const RelaxSettingsRequestSchema = z
  .object({
    sid: z.string(),
    savedSettings: z.string().optional(),
  })
  .passthrough();

export type RelaxSettingsRequest = z.infer<typeof RelaxSettingsRequestSchema>;

export interface RelaxGeneration {
  multiplierAfter: number;
  symbolsAfter: string[][];
  removedSymbols: unknown[];
  multiplier: number;
  reelHeight: number;
  winnings: unknown[];
  symbols: string[][];
  bigSymbols: unknown[];
  runningTotal: number;
  initialRemove: unknown[];
  ways: number;
  superFreespins: boolean;
  freespins_triggered: boolean;
  fullSymbols: string[][];
  bigSymbolsAfter: unknown[];
  fullSymbolsAfter: string[][];
  reelHeightsAfter: number;
}

export interface RelaxRealityCheck {
  result: number;
  sessionMinutes: number;
  lossLimit: number | null;
  winSum: number;
  resetedResult: number;
  hardErrors: boolean;
  totalGameSessionMinutes: number;
  sessionLimitSeconds: number | null;
  betSum: number;
  containedRoundBetSum: number;
  containedRoundWinSum: number;
  status: string;
}

export interface RelaxStats {
  b: number;
  fm: number;
  currency: string;
  realityCheck: RelaxRealityCheck;
}

// export interface RelaxSpinResponse {
//   correspondingBa: number;
//   generations: RelaxGeneration[];
//   winCapReached: boolean;
//   superFreespins: boolean;
//   stats: RelaxStats;
//   betMode: number;
//   payTokens: boolean;
//   ended: boolean;
//   subgameTriggered: boolean;
//   roundType: string;
//   buyFeature: boolean;
//   buyFeatureMode: number;
//   roundId: number;
//   win: number;
//   ba: number;
//   sid: string;
// }

export interface RelaxGameFinishedResponse {
  b: number;
  fm: number;
  currency: string;
  updated: boolean;
}

export interface RelaxInitResponse {
  country: string;
  savedSettings: string;
  stats: RelaxStats;
  refresh: unknown;
  specialSessionConfig: unknown;
  exchangeRateToEur: number;
  betMultiplier: number;
  enabledContainedGameroundGames: unknown;
  version: string;
  config: unknown;
  limits: {
    defaultBet: number;
    legalBets: number[];
    tokenRoundCost: number;
    maxFeaturePurchasePrice: number;
  };
  sid: string;
}

export interface RelaxErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export const RelaxInitRequestSchema = z
  .object({
    userid: z.string().nullish(),
    mode: z.string().nullish(),
    partnerid: z.string().nullish(),
    channel: z.string().nullish(),
    clientid: z.string().nullish(),
    g: z.string().nullish(),
    immediatePayouts: z.boolean().nullish(),
    clientversion: z.string().nullish(),
    jurisdiction: z.string().nullish(),
    // RedTiger-specific fields for play requests
    token: z.string().nullable().optional(),
    sessionId: z.string().optional(),
    playMode: z.string().optional(),
    gameId: z.string().optional(),
    stake: z.number().optional(),
    bonusId: z.string().optional(),
    extras: z.string().optional(),
    gameMode: z.number().optional(),
    userData: z
      .object({
        userId: z.union([z.string(), z.number()]),
        hash: z.string(),
        affiliate: z.string(),
        lang: z.string(),
        channel: z.string(),
        userType: z.string(),
        fingerprint: z.string(),
      })
      .optional(),
    custom: z
      .object({
        siteId: z.string().optional(),
        extras: z.string().optional(),
        context: z.unknown().optional(),
      })
      .optional(),
  })
  .passthrough();

export type RelaxInitRequest = z.infer<typeof RelaxInitRequestSchema>;

export const RelaxSourceSchema = z.object({
  g: z.string().min(1, "Game code is required"),
  sid: z.string(),
  ba: z.number().optional(), // Bet Amount
  ga: z.string().optional(), // Game Action
  timestamp: z.number().optional(),
  // Win amount is sometimes included in Relax play requests or gamefinished
  win: z.number().optional(),
});

export function mapRelaxToUnified(input: RelaxInitRequest): UnifiedAuthRequest {
  return {
    // no security risk this is a wellknown demo token
    token: "123131",
    userId: input.userid ?? null,
    gameId: input.g ?? "",
    channel: input.channel ?? null,
    mode: input.mode ?? null,
    jurisdiction: input.jurisdiction ?? null,
    currency: null, // Derived from response
    gameVersion: null,
    languageCode: null,
    partner: null,
    seq: null,
    userAgent: null,
    partnerId: input.partnerid ?? null,
    clientId: input.clientid ?? null,
    clientVersion: input.clientversion ?? null,
    immediatePayouts: input.immediatePayouts ?? null,
    provider: "relax",
  };
}
// ============================================================
// play Handler (Spin)
// ============================================================
export function mapRelaxToUniversal(
  input: z.infer<typeof RelaxSourceSchema>,
): UniversalGameRequest {
  const isGameFinished = !!input.win; // Simple heuristic, refine based on 'ga' if needed

  return {
    providerId: "relax",
    sessionId: input.sid,
    gameId: input.g,
    // Relax often starts a round without an ID, so we generate or use a placeholder
    // If this is a 'gamefinished' call, we might need to look up the round ID from the DB
    roundId: `relax-${input.timestamp || Date.now()}`,

    wagerAmount: input.ba || 0, // Relax usually sends cents (integer)
    winAmount: input.win || 0,

    actionType: isGameFinished ? "WIN" : "BET",

    metadata: {
      rawAction: input.ga,
      isAutoplay: false, // Relax doesn't send autoplay flag in this payload
    },
  };
}

export const RedTigerRequestSchema = z
  .object({
    token: z.string().nullable(),
    sessionId: z.string(),
    playMode: z.string(),
    gameId: z.string(),
    userData: z.object({
      userId: z.number(),
      hash: z.string(),
      affiliate: z.string(),
      lang: z.string(),
      channel: z.string(),
      userType: z.string(),
      fingerprint: z.string().uuid().or(z.string()),
    }),
    custom: z.object({
      siteId: z.string(),
      extras: z.string(),
      context: z.unknown().optional(),
    }),
    bonusId: z.string(),
    gameMode: z.number(),
    temporary: z
      .object({
        _rtgFullUrl: z.string().optional(),
      })
      .optional()
      .default({}),
    // Financials (sometimes present in spin requests)
    stake: z.number().optional(),
  })
  .passthrough();

export type RedTigerRequest = z.infer<typeof RedTigerRequestSchema>;

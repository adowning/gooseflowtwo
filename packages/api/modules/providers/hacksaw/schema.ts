import type { HacksawAccountBalance, HacksawSpinResponse } from "@cashflow/core";
import { z } from "zod";
import type { UnifiedAuthRequest } from "../../gameSession/schema";

// ============================================================
// Hacksaw Types
// ============================================================
// branding
// "default"
// channel
// 1
// currency
// "EUR"
// gameId
// 1562
// gameVersion
// "1.42.2"
// languageCode
// "en-us"
// mode
// 2
// partner
// "demo"
// seq
// 1
// token
// "fCWCke1GiYfkl7Rsfq1XjPEjBOuraQ8L"
// userAgent;
export const HacksawAuthenticateRequestSchema = z.object({
  branding: z.string(),
  channel: z.number(),
  currency: z.string(),
  gameId: z.number(),
  gameVersion: z.string(),
  languageCode: z.string(),
  mode: z.number(),
  partner: z.string(),
  seq: z.number(),
  token: z.string(),
  userAgent: z.string(),
});

export type HacksawAuthenticateRequest = z.infer<typeof HacksawAuthenticateRequestSchema>;

export const HacksawBetRequestSchema = z.object({
  autoplay: z.boolean().optional(),
  bets: z
    .array(
      z.object({
        betAmount: z.string(),
      }),
    )
    .optional(),
  offerId: z.string().nullable().optional(),
  promotionId: z.string().nullable().optional(),
  seq: z.number().optional(),
  sessionUuid: z.string().optional(),
  roundId: z.string().optional(),
  continueInstructions: z
    .object({
      action: z.string(),
    })
    .optional(),
});

export type HacksawBetRequest = z.infer<typeof HacksawBetRequestSchema>;

export const HacksawWinRequestSchema = z.object({
  seq: z.number(),
  sessionUuid: z.string(),
  roundId: z.string(),
  continueInstructions: z.object({
    action: z.string(),
  }),
  bets: z
    .array(
      z.object({
        betAmount: z.string(),
      }),
    )
    .optional(),
});

export type HacksawWinRequest = z.infer<typeof HacksawWinRequestSchema>;

export const HacksawSourceSchema = z.object({
  autoplay: z.boolean().optional(),
  bets: z
    .array(
      z.object({
        betAmount: z.string(), // Note: Hacksaw sends numbers as strings
      }),
    )
    .optional(),
  offerId: z.string().nullable().optional(),
  promotionId: z.string().nullable().optional(),
  seq: z.number().optional(),
  sessionUuid: z.string().optional(),
  roundId: z.string().optional(),
  continueInstructions: z
    .object({
      action: z.string(),
    })
    .optional(),
});

export interface HacksawGameSettings {
  branding: string | null;
  brandingName: string | null;
}

export interface HacksawBonusGame {
  bonusGameId: string;
  betCostMultiplier: string;
  expectedRtp: number;
}

export interface HacksawAuthenticateResponse {
  gameId: string;
  partnerId: string;
  roundId: string;
  roundStatus: string | null;
  gameState: string | null;
  freeRoundOffer: string | null;
  pendingWin: string;
  events: unknown | null;
  progressionData: unknown | null;
  playerId: string;
  name: string;
  languageCode: string;
  sessionUuid: string;
  jurisdiction: string;
  cheatsEnabled: boolean;
  betLevels: string[];
  defaultBetLevel: string;
  autoPlayAlternatives: string[];
  disableRoundHistory: boolean;
  minimumRoundDuration: string;
  autoplayLossLimitRequired: boolean;
  autoplayWinLimitRequired: boolean;
  autoplayDisabled: boolean;
  turboDisabled: boolean;
  superTurboDisabled: boolean;
  slamStopDisabled: boolean;
  sessionRescueEnabled: boolean;
  keepAliveInterval: string;
  rm: string;
  autoCollectAfter: string;
  rollbackAfter: string;
  clearOldRoundImmediatelyOnNewRound: boolean;
  bonusGames: HacksawBonusGame[];
  stopAutoplayOnFeatureWin: boolean;
  displayRtp: boolean;
  displaySessionTimer: boolean;
  displayNetPosition: boolean;
  disableBetWhenScreensAreOpen: boolean;
  spacebarDisabled: boolean;
  sessionTimeoutSeconds: string;
  maxFeatureCost: string;
  maxFeatureSpinCost: string;
  backendGameVersion: string;
  serverVersion: string;
  maxExposure: string;
  rememberBetLevel: boolean;
  hideGameInfoRtp: boolean;
  disableWinHistory: boolean;
  displayMaxWinOdds: boolean;
  displayMaxWinMultiplier: boolean;
  hideGameInfoInterrupted: boolean;
  availableTournament: unknown | null;
  availableMission: unknown | null;
  availableMysteryPrize: unknown | null;
  offlinePromotionWins: unknown | null;
  replayLinkDisabled: boolean;
  displayGameInfoRtpRange: boolean;
  parallelRoundsSupportDisabled: boolean;
  hideGameInfoDate: boolean;
  displayPayoutTableOnGameLaunch: boolean;
  displayPayoutTableAsMultipliers: boolean;
  disableMidRoundFullScreenMenus: boolean;
  disableExternalLinks: boolean;
  disableKeybinds: boolean;
  roundInProgressCurrency: string | null;
  geo: string;
  gameSettings: HacksawGameSettings;
  statusCode: number;
  statusMessage: string;
  accountBalance: HacksawAccountBalance;
  statusData: unknown | null;
  dialog: unknown | null;
  customData: unknown | null;
  serverTime: string;
}

// export interface HacksawEvent {
//   et: number;
//   etn: string;
//   en: string;
//   ba: string;
//   bc: string;
//   wa: string;
//   wc: string;
//   awa: string;
//   awc: string;
//   c?: {
//     actions?: Array<{
//       at: string;
//       data: {
//         winAmount: string;
//         symbol: string;
//         mask: string;
//         count: string;
//       };
//     }>;
//     reelSet?: string;
//     stops?: string[];
//     grid?: string;
//   };
// }

// export interface HacksawRound {
//   status: string;
//   jackpotWin: unknown | null;
//   roundId: string;
//   possibleActions: unknown[];
//   events: HacksawEvent[];
// }

export function mapHacksawToUnified(input: HacksawAuthenticateRequest): UnifiedAuthRequest {
  return {
    // no security risk this is a wellknown demo token
    token: "123131",
    userId: null, // Derived from session lookup
    gameId: String(input.gameId),
    channel: String(input.channel),
    mode: String(input.mode),
    jurisdiction: null, // Not provided by Hacksaw
    branding: input.branding,
    currency: input.currency,
    gameVersion: input.gameVersion,
    languageCode: input.languageCode,
    partner: input.partner,
    seq: input.seq,
    userAgent: input.userAgent,
    partnerId: null,
    clientId: null,
    clientVersion: null,
    immediatePayouts: null,
    provider: "hacksaw",
  };
}

export type HacksawContinueResponse = HacksawSpinResponse;

import type { GameUrlParams, GameUrlResult } from "../shared/provider-shared";

export function buildHacksawUrl(params: GameUrlParams): GameUrlResult {
  const { gameName, gameId, token, version, session } = params;

  const [splitGameId, splitVersion] = (version || "").split(":");
  const finalGameId = splitGameId || gameId || session?.gameId || gameName;
  const finalVersion = splitVersion || version || session?.gameVersion || "1.42.2";

  const gameUrl = `https://r2hacksaw.cashflowcasino.com/hacksaw/index.html?language=en&channel=desktop&gameid=${finalGameId}&mode=2&lobbyurl=&env=https://rgs-demo.hacksawgaming.com/api&alwaysredirect=true&token=${token}&gameName=${gameName}&version=${finalVersion}`;

  return { gameUrl, session, token };
}

import { env } from "@cashflow/core/config/server.env";
import { ORPCError } from "@orpc/server";
import { z } from "zod";
import { authed, o, publicProcedure } from "../../../libs/context";
import { processSpin, providerIntegrationService } from "../../gameplay";
import { gameSessionService } from "../../gameSession/gameSession.service";
import { vipService } from "../../vip";
import {
  HacksawAuthenticateRequestSchema,
  type HacksawAuthenticateResponse,
  HacksawBetRequestSchema,
  type HacksawWinRequest,
  mapHacksawToUnified,
} from "./schema";

const HACKSAW_API_URL_BET = `${env.HACKSAW_API_BASE_URL}/play/bet`;
const HACKSAW_API_URL_AUTHENTICATE = `${env.HACKSAW_API_BASE_URL}/play/authenticate`;
const HACKSAW_API_URL_GAME_INFO =
  "https://rgs-demo.hacksawgaming.com/api/meta/gameInfo";
const HACKSAW_API_URL_GAME_LAUNCH =
  "https://rgs-demo.hacksawgaming.com/api/play/gameLaunch";
// Re-use schemas here since they are not in schema.ts
const GameInfoQuerySchema = z.object({
  gameId: z.string(),
  currency: z.string(),
  rm: z.string(),
  jurisdiction: z.string(),
  partner: z.string().optional(),
});

const GameLaunchBodySchema = z.object({
  channel: z.string(),
  gameId: z.number(),
  loadTime: z.number(),
  mode: z.number(),
  packageName: z.string(),
  resolution: z.string(),
  sessionUuid: z.string(),
  token: z.string(),
  userAgent: z.string(),
  version: z.string(),
  partner: z.string().optional(),
  playerId: z.string().optional(),
});

const HacksawEnterSchema = z.object({
  gameName: z.string(),
  gameId: z.string(),
  version: z.string().optional(),
});

export const hacksawRouter = o.router({
  authenticate: authed
    .route({ method: "POST", path: "/hacksaw/play/authenticate" })
    .input(HacksawAuthenticateRequestSchema)
    .handler(async ({ input, context }) => {
      const userId = context.userContext.user.id;
      input.currency = "USD";

      const result = (await gameSessionService.initialize(
        mapHacksawToUnified(input),
        userId,
        HACKSAW_API_URL_AUTHENTICATE,
        "hacksaw",
      )) as HacksawAuthenticateResponse;

      // Store bet levels on the active session for NSF/bet-too-high logic
      if (result.betLevels && Array.isArray(result.betLevels)) {
        const vipInfo = await vipService.getVipInfo(userId);

        if (vipInfo?.benefits.maxBetUnlock) {
          const maxBet = vipInfo.benefits.maxBetUnlock;
          // Hacksaw bet levels are strings, convert to numbers to compare, then back to strings
          const originalLevels = result.betLevels;
          const filteredLevels = originalLevels.filter((level) => {
            const levelNum = Number(level);
            return !Number.isNaN(levelNum) && levelNum <= maxBet;
          });

          // Ensure we have at least one bet level if something goes wrong with types
          if (filteredLevels.length > 0) {
            result.betLevels = filteredLevels;
          }
        }

        if (result.betLevels.length > 0) {
          const lowestBet = [...result.betLevels].sort(
            (a, b) => Number(a) - Number(b),
          )[0];
          if (lowestBet) {
            result.defaultBetLevel = lowestBet;
          }
        }

        gameSessionService.updateBetLevels(userId, result.betLevels);
        console.log(
          `[Hacksaw] Stored ${result.betLevels.length} bet levels for user ${userId} (Capped at ${vipInfo?.benefits.maxBetUnlock}). Default set to ${result.defaultBetLevel}`,
        );
      }

      return result as HacksawAuthenticateResponse;
    }),
  keepAlive: authed
    .route({ method: "POST", path: "/hacksaw/play/keepAlive" })
    .input(z.record(z.string(), z.unknown()))
    .handler(async () => {
      return {
        statusCode: 0,
        statusMessage: "",
        accountBalance: null,
        statusData: null,
        dialog: null,
        customData: null,
        serverTime: "2026-02-23T13:49:12Z",
      };
    }),
  gameError: authed
    .route({ method: "POST", path: "/hacksaw/play/gameError" })
    .input(z.record(z.string(), z.unknown()))
    .handler(async () => {
      return {};
    }),
  bet: authed
    .route({ method: "POST", path: "/hacksaw/play/bet" })
    .input(HacksawBetRequestSchema)
    .handler(async ({ input, context }) => {
      const totalStart = performance.now();
      const activeSession = await gameSessionService.getActiveSessionByUserId(
        context.userContext.user.id,
      );

      if (!activeSession) {
        throw new ORPCError("BAD_REQUEST", {
          message: "No active game session",
        });
      }

      let result: Record<string, unknown> = {};

      if (
        input.continueInstructions &&
        input.continueInstructions.action === "win_presentation_complete"
      ) {
        result = await providerIntegrationService.processGameFinished(
          activeSession,
          input as unknown as HacksawWinRequest,
          HACKSAW_API_URL_BET,
          "hacksaw",
        );
      } else {
        result = (await processSpin(
          input,
          activeSession,
          "hacksaw",
          HACKSAW_API_URL_BET,
        )) as Record<string, unknown>;
      }

      const totalTime = performance.now() - totalStart;
      console.log(`[Hacksaw] Bet processed in ${totalTime.toFixed(2)}ms`);

      if (result.error === "NSF") {
        return {
          error: "NSF",
          message: "Insufficient funds",
        };
      }

      if (result.error === "BET_TOO_HIGH") {
        return {
          error: "BET_TOO_HIGH",
          message:
            "Your bet is too high for your current balance. Lower your bet or make a deposit.",
          maxAffordableBet: result.maxAffordableBet,
          currentBalance: result.currentBalance,
        };
      }

      return result;
    }),

  gameInfo: publicProcedure
    // .route({ method: "GET", path: "/gameInfo" })
    .route({ method: "POST", path: "/hacksaw/play/gameInfo" })
    .input(GameInfoQuerySchema)
    .handler(async ({ input }) => {
      const url = new URL(HACKSAW_API_URL_GAME_INFO);
      url.searchParams.set("gameId", input.gameId);
      url.searchParams.set("currency", input.currency);
      url.searchParams.set("rm", input.rm);
      url.searchParams.set("jurisdiction", input.jurisdiction);
      url.searchParams.set("partner", input.partner || "demo");

      const response = await fetch(url.toString(), { method: "GET" });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Hacksaw API error: ${response.status} - ${errorText}`);
      }

      return await response.json();
    }),

  gameLaunch: publicProcedure
    // .route({ method: "POST", path: "/play/gameLaunch" })
    .route({ method: "POST", path: "/hacksaw/play/gameLaunch" })
    .input(GameLaunchBodySchema)
    .handler(async ({ input }) => {
      input.partner = input.partner || "demo";
      input.playerId = input.playerId || "Demo";

      const response = await fetch(HACKSAW_API_URL_GAME_LAUNCH, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Hacksaw API error: ${response.status} - ${errorText}`);
      }

      return await response.json();
    }),

  enter: authed
    .route({ method: "POST", path: "/hacksaw/enter" })
    .input(HacksawEnterSchema)
    .handler(async ({ input, context }) => {
      const gameSession = await gameSessionService.createGameSession({
        userId: context.userContext.user.id,
        gameName: input.gameName,
        walletId: context.userContext.activeWallet?.id || "",
        authSessionId: context.sessionId,
        operatorId: context.userContext.user.activeOperatorId,
        token: context.token,
      });

      const token = gameSession.token;
      const gameName = input.gameName;

      const [splitGameId, splitVersion] = (input.version || "").split(":");
      const finalGameId = splitGameId || input.gameId;
      const finalVersion = splitVersion || input.version || "1.0.0";

      // const gameUrl = `https://api.cashflowcasino.com/public/hacksaw/${finalGameId}/${finalVersion}/index.html?language=en&channel=mobile&gameid=${finalGameId}&mode=2&lobbyurl=&env=https://api.cashflowcasino.com/&alwaysredirect=true&token=${token}&gameName=${gameName}&version=${finalVersion}`;
      const gameUrl = `https://api.cashflowcasino.com/public/hacksaw/index.html?language=en&channel=mobile&gameid=${finalGameId}&mode=2&lobbyurl=&env=https://api.cashflowcasino.com/&alwaysredirect=true&token=${token}&gameName=${gameName}&version=${finalVersion}`;
      return {
        gameUrl,
        session: gameSession,
        token,
      };
    }),
});

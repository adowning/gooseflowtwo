import { env } from "@cashflow/core/config/server.env";
import { ORPCError } from "@orpc/server";
import { z } from "zod";
import { authed, o, publicProcedure } from "../../../libs/context";
import { processSpin } from "../../gameplay";
import { gameSessionService } from "../../gameSession/gameSession.service";
import {
  mapRelaxToUnified,
  RelaxInitRequestSchema,
  type RelaxInitResponse,
  type RelaxSpinRequest,
} from "./schema";

const RELAXG_API_URL = env.RELAXG_API_BASE_URL;
const BASE_URL = "https://api.cashflowcasino.com";
const RELAXG_API_URL_FUNMONEYLOGIN = `${RELAXG_API_URL}/engine2/game/funmoneylogin`;
const RELAXG_API_URL_PLAY = `${RELAXG_API_URL}/engine2/game/play`;
const RELAXG_API_URL_SETSAVEDSETTINGS = `${RELAXG_API_URL}/engine2/game/setsavedsettings`;

const RelaxEnterSchema = z.object({
  gameName: z.string().optional(),
});

export const relaxRouter = o.router({
  get: authed.route({ method: "GET", path: "/relax/get" }).handler(async ({ context }) => {
    const gameSession = await gameSessionService.getActiveSessionByUserId(
      context.userContext.user.id,
    );

    if (!gameSession) {
      throw new ORPCError("BAD_REQUEST", {
        message: "No active game session",
      });
    }

    const gameUrl = `${BASE_URL}/casino/index.html?jurisdiction=MT&channel=web&moneymode=fun&partnerid=1&fullscreen=false&gameSessionId=${gameSession.gameSessionId}&gameid=${gameSession.gameName}`;
    return { url: gameUrl };
  }),

  funmoneylogin: authed
    .route({ method: "POST", path: "/relax/funmoneylogin" })
    .input(RelaxInitRequestSchema)
    .handler(async ({ input, context }) => {
      console.log("[Relax] funmoneylogin", input);
      const userId = context.userContext.user.id;

      try {
        const result = await gameSessionService.initialize(
          mapRelaxToUnified(input),
          userId,
          RELAXG_API_URL_FUNMONEYLOGIN,
          "relax",
        );

        return result as RelaxInitResponse;
      } catch (error: unknown) {
        throw new ORPCError("INTERNAL_SERVER_ERROR", {
          message: error instanceof Error ? error.message : "Initialization failed",
        });
      }
    }),

  play: authed
    .route({ method: "POST", path: "/relax/play" })
    .input(RelaxInitRequestSchema)
    .handler(async ({ input, context }) => {
      if (!input.ga) {
        throw new ORPCError("BAD_REQUEST", {
          message: "Game action is required",
        });
      }

      const activeSession = await gameSessionService.getActiveSessionByUserId(
        context.userContext.user.id,
      );

      if (!activeSession) {
        throw new ORPCError("BAD_REQUEST", {
          message: "No active game session",
        });
      }

      try {
        const result = await processSpin(
          input as RelaxSpinRequest,
          activeSession,
          "relax",
          RELAXG_API_URL_PLAY,
        );

        return result;
      } catch (error: unknown) {
        const err = error as Error;
        if (err.message === "INSUFFICIENT_FUNDS" || err.message.includes("INSUFFICIENT_FUNDS")) {
          throw new ORPCError("PAYMENT_REQUIRED", {
            message: "INSUFFICIENT_FUNDS",
          });
        }
        throw new ORPCError("INTERNAL_SERVER_ERROR", {
          message: err.message,
        });
      }
    }),

  setsavedsettings: authed
    .route({ method: "POST", path: "/relax/setsavedsettings" })
    .input(RelaxInitRequestSchema)
    .handler(async ({ input }) => {
      try {
        const response = await fetch(RELAXG_API_URL_SETSAVEDSETTINGS, {
          method: "POST",
          headers: {
            accept: "*/*",
            "accept-language": "en-US,en;q=0.9",
            "cache-control": "no-cache",
            "content-type": "application/json",
            pragma: "no-cache",
          },
          body: JSON.stringify(input),
        });
        if (!response.ok) {
          const errorText = await response.text();
          throw new ORPCError("BAD_REQUEST", { message: errorText });
        }
        return await response.json();
      } catch (error: unknown) {
        const err = error as Error;
        throw new ORPCError("BAD_REQUEST", { message: err.toString() });
      }
    }),

  ping: publicProcedure.route({ method: "POST", path: "/relax/ping" }).handler(async () => {
    return {
      b: 500000,
      fm: 100000,
      currency: "FUN",
      realityCheck: {
        result: 0,
        sessionMinutes: 0,
        lossLimit: null,
        winSum: 0,
        resetedResult: 0,
        hardErrors: false,
        totalSessionMinutes: 0,
        sessionLimitSeconds: null,
        betSum: 0,
        containedRoundBetSum: 0,
        containedRoundWinSum: 0,
        status: "ok",
      },
    };
  }),

  getclientconfig: publicProcedure
    .route({ method: "GET", path: "/relax/getclientconfig" })
    .input(z.record(z.string(), z.unknown()))
    .handler(async () => {
      return {
        gameServerApi: "https://api.cashflowcasino.com/engine2/game",
        tokenApi: "https://stag-casino-client.api.relaxg.net/capi/2.0/casino/token/gettoken",
        replayApi: "https://stag-casino-client.api.relaxg.net/capi/2.0/casino/replay/getreplay",
        minSpinTime: 0,
        quickStop: true,
        autoplayForceAdvanced: false,
        autoplayInfinite: true,
        autoplayDisable: false,
        disableBuyFeature: false,
        rgApiLibUrl:
          "https://d2drhksbtcqozo.cloudfront.net/casino/relaxlibs/rg/RgPostMessageAPI.min.js",
        disableRgApi: false,
        skipIntroVideo: false,
        autoplayRounds: [10, 25, 50, 100, 250, 500, 1000],
        loadRgApiLibUrl: true,
        hideGameRules: false,
        disableAnalytics: false,
        disableShowHistory: false,
        disableLowWinCelebration: false,
        mandatoryFeatureIntro: false,
        mandatoryFeatureOutro: false,
        searchableRules: true,
        disableSkipFeature: false,
        hideClock: false,
        sendSid: true,
        mandatoryFreespinsCounter: false,
        clockUsesServerTime: false,
        buttonEventsIframe: false,
        translationApiUrl: "https://d2drhksbtcqozo.cloudfront.net/ubo-casino-api/v2/translations",
        staticTranslationUrl: "https://d2drhksbtcqozo.cloudfront.net/casino/static-translations/",
        assetsUrl: "https://d2drhksbtcqozo.cloudfront.net/casino/assets/",
        targetOrigin: "https://d2drhksbtcqozo.cloudfront.net",
        gameDetails: {
          highestWin: 25000,
          RTP: 96.32,
          probability: 82000000,
        },
      };
    }),

  setrealitychecklimits: publicProcedure
    .route({ method: "POST", path: "/relax/setrealitychecklimits" })
    .handler(async () => {
      return {
        result: 0,
        sessionMinutes: 0,
        lossLimit: null,
        winSum: 0,
        resetedResult: 0,
        hardErrors: false,
        totalSessionMinutes: 0,
        sessionLimitSeconds: null,
        betSum: 0,
        containedRoundBetSum: 0,
        containedRoundWinSum: 0,
        status: "ok",
      };
    }),

  enter: authed
    .route({ method: "POST", path: "/relax/enter" })
    .input(RelaxEnterSchema)
    .handler(async ({ input, context }) => {
      if (!input.gameName) {
        throw new ORPCError("BAD_REQUEST", { message: "No gameName provided" });
      }
      const gameSession = await gameSessionService.createGameSession({
        userId: context.userContext.user.id,
        gameName: input.gameName,
        walletId: context.userContext.activeWallet?.id || "",
        authSessionId: context.sessionId,
        operatorId: context.userContext.user.activeOperatorId,
        token: context.token,
      });

      const token = gameSession.token;
      const sessionId = gameSession.gameSessionId;

      const gameUrl = `${BASE_URL}/casino/index.html?token=${token}&jurisdiction=MT&channel=web&moneymode=fun&partnerid=1&fullscreen=false&gameSessionId=${sessionId}&gameid=${gameSession.gameName.replace("RG", "").toLowerCase()}`;

      return {
        gameUrl,
        session: gameSession,
        token,
      };
    }),
});

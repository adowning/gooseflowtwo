import { ORPCError } from "@orpc/server";
import { z } from "zod";
import { authed, o } from "../../../libs/context";
import { processSpin } from "../../gameplay";
import { gameSessionService } from "../../gameSession/gameSession.service";
import { RedTigerRequestSchema } from "./schema";

const RTG_API_BASE =
  "https://goodproxy.andrews.workers.dev/fetch?url=https://gserver-rtg.redtiger.com/rtg/platform";

const REDTIGER_API_URL_SPIN = `${RTG_API_BASE}/game/spin`;
const REDTIGER_API_URL_SETTINGS = `${RTG_API_BASE}/game/settings`;

const RedTigerEnterSchema = z.object({
  gameName: z.string(),
});

// Using a record ensures oRPC parses the JSON body
const RedTigerGenericaRequestSchema = z.object({}).passthrough();

export const redtigerRouter = o.router({
  authenticate: authed
    .route({ method: "POST", path: "/redtiger/platform/game/settings" })
    .input(RedTigerRequestSchema)
    .handler(async ({ input, context }) => {
      console.log("hit redtiger settings", input);
      const userId = context.userContext.user.id;

      const result = await gameSessionService.initialize(
        input,
        userId,
        REDTIGER_API_URL_SETTINGS,
        "redtiger",
      );
      return result;
    }),

  spin: authed
    .route({ method: "POST", path: "/redtiger/platform/game/spin" })
    .input(RedTigerGenericaRequestSchema)
    .handler(async ({ input, context }) => {
      const userId = context.userContext.user.id;
      const activeSession = await gameSessionService.getActiveSessionByUserId(userId);

      if (!activeSession) {
        throw new ORPCError("BAD_REQUEST", {
          message: "No active game session",
        });
      }

      if (!input?.gameId) {
        throw new ORPCError("BAD_REQUEST", { message: "No gameId in request" });
      }

      const result = await processSpin(input, activeSession, "redtiger", REDTIGER_API_URL_SPIN);

      return result;
    }),

  enter: authed
    .route({ method: "POST", path: "/redtiger/enter" })
    .input(RedTigerEnterSchema)
    .handler(async ({ input, context }) => {
      console.log(input);
      const gameSession = await gameSessionService.createGameSession({
        userId: context.userContext.user.id,
        gameName: input.gameName,
        walletId: context.userContext.activeWallet?.id || "",
        authSessionId: context.sessionId,
        operatorId: context.userContext.user.activeOperatorId,
        token: context.token,
      });

      const token = gameSession.token;
      const gameUrl = `https://r2-workernew.cashflowcasino.com/rtg/${gameSession.gameName.replace("RTG", "")}.html?token=${context.token}`;
      // const gameUrl = `https://api.cashflowcasino.com/red/index.html?game=${gameSession.gameName.replace('RTG', '')}&token=${context.token}`

      return {
        gameUrl,
        session: gameSession,
        token,
      };
    }),
});

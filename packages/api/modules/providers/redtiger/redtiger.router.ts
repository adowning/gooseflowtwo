import { ORPCError } from "@orpc/server";
import { z } from "zod";
import { authed, o } from "../../../libs/context";
import { processSpin } from "../../gameplay";
import { gameSessionService } from "../../gameSession/gameSession.service";
import {
  RedTigerSpinInputSchema,
  RedTigerSettingsRequestSchema,
} from "./schema";
import { onStart } from "@orpc/server";

const RTG_API_BASE =
  "https://goodproxy.andrews.workers.dev/fetch?url=https://gserver-rtg.redtiger.com/rtg/platform";

const REDTIGER_API_URL_SPIN = `${RTG_API_BASE}/game/spin`;
const REDTIGER_API_URL_SETTINGS = `${RTG_API_BASE}/game/settings`;

const RedTigerEnterSchema = z.object({
  gameName: z.string(),
});

export const redtigerRouter = o.router({
  authenticate: authed
    .route({ method: "POST", path: "/redtiger/platform/game/settings" })
    .input(RedTigerSettingsRequestSchema)
    .handler(async ({ input, context }) => {
      console.log("hit redtiger settings", input);
      const userId = context.userContext.user.id;
      const args = input.data;
      const result = await gameSessionService.initialize(
        args,
        userId,
        REDTIGER_API_URL_SETTINGS,
        "redtiger",
      );
      return result;
    }),

  spin: authed
    .route({ method: "POST", path: "/redtiger/platform/game/spin" })
    .input(RedTigerSpinInputSchema)
    .handler(async ({ input, context }) => {
      const userId = context.userContext.user.id;
      const activeSession =
        await gameSessionService.getActiveSessionByUserId(userId);

      if (!activeSession) {
        throw new ORPCError("BAD_REQUEST", {
          message: "No active game session",
        });
      }
      const args = input.data;

      if (!args?.gameId) {
        throw new ORPCError("BAD_REQUEST", { message: "No gameId in request" });
      }

      const result = await processSpin(
        input.data,
        activeSession,
        "redtiger",
        REDTIGER_API_URL_SPIN,
      );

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

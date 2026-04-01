import { z } from "zod";
import { authed, o } from "../../../libs/context";
import { gameSessionService } from "../../gameSession";

// ============================================================
// Enter Handler - Build game URL
// ============================================================
const NolimitEnterSchema = z.object({
  gameName: z.string(),
  version: z.string().optional(),
});

export const nolimitRouter = o.router({
  enter: authed
    .route({ method: "POST", path: "/nolimit/enter" })
    .input(NolimitEnterSchema)
    .handler(async ({ input, context }) => {
      console.log("nolimit enter", input);
      const gameSession = await gameSessionService.createGameSession({
        userId: context.userContext.user.id,
        gameName: input.gameName,
        walletId: context.userContext.activeWallet?.id || "",
        authSessionId: context.sessionId,
        operatorId: context.userContext.user.activeOperatorId,
        token: context.token,
      });
      console.log("gameSession", gameSession);
      const token = gameSession.token;

      const gameUrl = `https://api.cashflowcasino.com/public/nolimit/index.html?game=${input.gameName.replace("NLC", "")}&version=${gameSession.gameVersion}&token=${token}&gameSessionId=${gameSession.gameSessionId}&apiUrl=wss://api.cashflowcasino.com/ws/nolimit:${gameSession.gameName}`;

      return {
        gameUrl,
        version: gameSession.gameVersion,
        session: gameSession,
        token,
      };
    }),
});

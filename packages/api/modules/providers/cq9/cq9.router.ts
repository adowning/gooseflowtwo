import { z } from "zod";
import { authed, o } from "../../../libs/context";
import { gameSessionService } from "../../gameSession/gameSession.service";
import type { GameUrlParams, GameUrlResult } from "../shared/provider-shared";

// const BASE_URL = "https://.cashflowcasino.com";

const Cq9EnterSchema = z.object({
  gameName: z.string(),
  // gameId property was parsed as part of schema
  gameId: z.string().optional(),
});
const Cq9ServerSchema = z.any();
/**
 * Build URL for Cq9 provider
 */
export function buildCq9Url(params: GameUrlParams): GameUrlResult {
  const { gameName, token, sessionId } = params;
  const gameId = gameName.replace("CQ9", "");

  const gameUrl = `/cq9/${gameName}/index.html?token=${token}&g=${gameId}&p=x&u=237558600&t=${token}&ak=accessKey&cr=USD&loc=en&rlv=0&api_exit=/home&gameSessionId=${sessionId}`;

  return { gameUrl, token };
}

export const cq9Router = o.router({
  enter: authed
    .route({ method: "POST", path: "/cq9/enter" })
    .input(Cq9EnterSchema)
    .handler(async ({ input, context }) => {
      console.log("🚀 ~ cq9.router.ts:31 ");
      const gameSession = await gameSessionService.createGameSession({
        userId: context.userContext.user.id,
        gameName: input.gameName,
        walletId: context.userContext.activeWallet?.id || "",
        authSessionId: context.sessionId,
        operatorId: context.userContext.user.activeOperatorId,
        token: context.token,
      });

      const token = gameSession.token;
      // const gameName = input.gameName.replace("KA", "");
      console.log(input.gameName);
      const gameUrl = `https://r2-workernew.cashflowcasino.com/${input.gameName}.html?token=${token}`;
      console.log("🚀 ~ cq9.router.ts:31 gameUrl", gameUrl);

      return {
        gameUrl,
        session: gameSession,
        token,
      };
    }),
  server: authed
    .route({ method: "POST", path: "/cq9/server" })
    .input(Cq9ServerSchema)
    .handler(async () => {
      console.log("🚀 ~ cq9.router.ts:31 ");

      return {
        success: true,
      };
    }),
});

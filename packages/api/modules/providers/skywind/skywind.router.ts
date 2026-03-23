import { z } from "zod";
import { authed, o } from "../../../libs/context";
import { gameSessionService } from "../../gameSession/gameSession.service";
import type { GameUrlParams, GameUrlResult } from "../shared/provider-shared";

const BASE_URL = "https://r2skywind.cashflowcasino.com";

const SkywindEnterSchema = z.object({
  gameName: z.string(),
  // gameId property was parsed as part of schema
  gameId: z.string().optional(),
});
const SkywindServerSchema = z.any();
/**
 * Build URL for Skywind provider
 */
export function buildSkywindUrl(params: GameUrlParams): GameUrlResult {
  const { gameName, token, sessionId } = params;
  const gameId = gameName.replace("KA", "");

  const gameUrl = `${BASE_URL}/skywind/${gameName}/index.html?token=${token}&g=${gameId}&p=x&u=237558600&t=${token}&ak=accessKey&cr=USD&loc=en&rlv=0&api_exit=/home&gameSessionId=${sessionId}`;

  return { gameUrl, token };
}

export const skywindRouter = o.router({
  enter: authed
    .route({ method: "POST", path: "/skywind/enter" })
    .input(SkywindEnterSchema)
    .handler(async ({ input, context }) => {
      console.log("🚀 ~ skywind.router.ts:31 ");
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

      const gameUrl = `/skywind/${input.gameName}/index.html?token=${token}`;
      console.log("🚀 ~ skywind.router.ts:31 gameUrl", gameUrl);

      return {
        gameUrl,
        session: gameSession,
        token,
      };
    }),
  server: authed
    .route({ method: "POST", path: "/skywind/server" })
    .input(SkywindServerSchema)
    .handler(async () => {
      console.log("🚀 ~ skywind.router.ts:31 ");

      return {
        success: true,
      };
    }),
});

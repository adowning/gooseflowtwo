import { z } from "zod";
import { authed, o } from "../../../libs/context";
import { gameSessionService } from "../../gameSession/gameSession.service";
import type { GameUrlParams, GameUrlResult } from "../shared/provider-shared";

const BASE_URL = "https://r2kickass.cashflowcasino.com";

const KickassEnterSchema = z.object({
  gameName: z.string(),
  // gameId property was parsed as part of schema
  gameId: z.string().optional(),
});

/**
 * Build URL for KickAss provider
 */
export function buildKickassUrl(params: GameUrlParams): GameUrlResult {
  const { gameName, token, sessionId } = params;
  const gameId = gameName.replace("KA", "");

  const gameUrl = `${BASE_URL}/kickass/${gameName}/index.html?token=${token}&g=${gameId}&p=x&u=237558600&t=${token}&ak=accessKey&cr=USD&loc=en&rlv=0&api_exit=/home&gameSessionId=${sessionId}`;

  return { gameUrl, token };
}

export const kickassRouter = o.router({
  enter: authed
    .route({ method: "POST", path: "/kickass/enter" })
    .input(KickassEnterSchema)
    .handler(async ({ input, context }) => {
      console.log("🚀 ~ kickass.router.ts:31 ");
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
      const gameName = input.gameName.replace("KA", "");

      const gameUrl = `${BASE_URL}/kickass/${input.gameName}/index.html?token=${token}&g=${gameName}&p=x&u=237558600&t=${token}&ak=accessKey&cr=USD&loc=en&rlv=0&api_exit=/home&gameSessionId=${sessionId}`;
      console.log("🚀 ~ kickass.router.ts:31 gameUrl", gameUrl);

      return {
        gameUrl,
        session: gameSession,
        token,
      };
    }),
});

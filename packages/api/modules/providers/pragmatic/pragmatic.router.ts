import { env } from "@cashflow/core/config/server.env";
import { z } from "zod";
import { authed, o } from "../../../libs/context";
import { gameSessionService } from "../../gameSession/gameSession.service";
import type { GameUrlParams, GameUrlResult } from "../shared/provider-shared";

const BASE_URL = env.server.url;

const PragmaticEnterSchema = z.object({
  gameName: z.string(),
  // gameId property was parsed as part of schema
  gameId: z.string().optional(),
});

/**
 * Build URL for Pragmatic provider
 */
export function buildPragmaticUrl(params: GameUrlParams): GameUrlResult {
  const { gameName, token } = params;
  const gameId = gameName.replace("PP", "");

  const gameSymbolMap: Record<string, string> = {
    GatesOfOlympus: "vs20olympgate",
    SweetBonanza: "vs20fruitsw",
  };

  const symbol = gameSymbolMap[gameId] || "vs20olympgate";
  const gameUrl = `${BASE_URL}/pragmatic/${gameId}/gs2c/html5Game.html?extGame=1&symbol=${symbol}&gname=${encodeURIComponent(gameId)}&jurisdictionID=99&mgckey=stylename@generic~SESSION@${token}`;

  return { gameUrl, token };
}

export const pragmaticRouter = o.router({
  enter: authed
    .route({ method: "POST", path: "/pragmatic/enter" })
    .input(PragmaticEnterSchema)
    .handler(async ({ input, context }) => {
      console.log("🚀 ~ pragmatic.router.ts:31 ");
      const gameSession = await gameSessionService.createGameSession({
        userId: context.userContext.user.id,
        gameName: input.gameName,
        walletId: context.userContext.activeWallet?.id || "",
        authSessionId: context.sessionId,
        operatorId: context.userContext.user.activeOperatorId,
        token: context.token,
      });

      const token = gameSession.token;
      const gameName = input.gameName.replace("PP", "");

      const gameSymbolMap: Record<string, string> = {
        GatesOfOlympus: "vs20olympgate",
        SweetBonanza: "vs20fruitsw",
      };
      const symbol = gameSymbolMap[gameName] || "vs20olympgate";

      const gameUrl = `https://api.cashflowcasino.com/public/pragmatic/${gameName}/gs2c/html5Game.html?extGame=1&symbol=${symbol}&gname=${encodeURIComponent(gameName)}&jurisdictionID=99&mgckey=stylename@generic~SESSION@${token}&token=${token}`;

      console.log("🚀 ~ pragmatic.router.ts:31 gameUrl", gameUrl);

      return {
        gameUrl,
        session: gameSession,
        token,
      };
    }),
});

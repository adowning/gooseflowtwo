import { z } from "zod";
import { authed, o } from "../../../libs/context";
import { gameSessionService } from "../../gameSession";
import type { GameUrlParams, GameUrlResult } from "../shared/provider-shared";

const BASE_URL = "https://api.cashflowcasino.com";

const NetgameEnterSchema = z.object({
  gameName: z.string(),
});

/**
 * Build URL for NetGame provider
 */
export function buildNetgameUrl(params: GameUrlParams): GameUrlResult {
  const { gameName, token, sessionId } = params;

  const gameUrl = `${BASE_URL}/netgameV2.html?gameName=${gameName}&token=${token}&gameSessionId=${sessionId}`;

  return { gameUrl, token };
}

// ============================================================
// Enter Handler - Build game URL
// ============================================================

export const netgameRouter = o.router({
  enter: authed
    .route({ method: "POST", path: "/netgame/enter" })
    .input(NetgameEnterSchema)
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

      let gameUrl = "";
      let isPortrait = true;
      if (
        input.gameName === "CandyHeroesNG" ||
        input.gameName === "LuckyFishingNG" ||
        input.gameName === "FishingKingdomNG"
      ) {
        let gameId = 572;
        isPortrait = false;
        if (input.gameName === "LuckyFishingNG") gameId = 652;
        if (input.gameName === "FishingKingdomNG") gameId = 633;
        gameUrl = `https://arcadefiles.cashflowcasino.com/${input.gameName}/index.html?gameName=${input.gameName}&token=${token}&gameSessionId=${gameSession.gameSessionId}from=https%3A%2F%2Fnetgamenv.com%2F&game=${gameId}&userId=18075132040&wshost=wss://api.cashflowcasino.com/ws/netgame:${input.gameName}?token=${token}&quality=hd&lang=en&noframe=yes`;
        // from=https%3A%2F%2Fnetgamenv.com%2F&game=652&userId=973959259840&wshost=wss://play.netgamenv.com&quality=hd&lang=en&noframe=yes
      } else {
        gameUrl = `${BASE_URL}/netgameV2.html?gameName=${input.gameName}&token=${token}&gameSessionId=${gameSession.gameSessionId}`;
      }
      console.log(gameUrl);
      return {
        gameUrl,
        session: gameSession,
        token,
        isPortrait,
      };
    }),
});

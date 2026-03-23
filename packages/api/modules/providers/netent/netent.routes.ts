import { Hono } from "hono";
import { z } from "zod";
import {
  createProviderErrorHandler,
  formatProviderError,
  type GameUrlParams,
  type GameUrlResult,
  type ProviderEnv,
  providerAuthMiddleware,
} from "../shared/provider-shared";

const BASE_URL = "https://api.cashflowcasino.com";

const netentApp = new Hono<ProviderEnv>()
  .basePath("/netent")
  .use(providerAuthMiddleware)
  .onError(createProviderErrorHandler("NetEnt"));

// ============================================================
// Enter Handler - Build game URL
// ============================================================
const NetentEnterSchema = z.object({
  gameName: z.string(),
});

/**
 * Build URL for NetEnt provider
 */
export function buildNetentUrl(params: GameUrlParams): GameUrlResult {
  const { gameName, token, sessionId } = params;

  const gameUrl = `${BASE_URL}/netentV2.html?gameName=${gameName}&token=${token}&gameSessionId=${sessionId}`;

  return { gameUrl, token };
}

netentApp.post("/enter", async (c) => {
  const body = await c.req.json();
  const input = NetentEnterSchema.parse(body);
  const gameSession = c.get("gameSession");

  if (!gameSession || !gameSession.user) {
    return c.json(formatProviderError("INVALID_TOKEN", "User not authenticated"), 401);
  }

  const token = gameSession.token;
  const sessionId = gameSession.gameSessionId;

  const gameUrl = `${BASE_URL}/netentV2.html?gameName=${input.gameName}&token=${token}&gameSessionId=${sessionId}`;

  return c.json({
    gameUrl,
    session: gameSession,
    token,
  });
});

export { netentApp };

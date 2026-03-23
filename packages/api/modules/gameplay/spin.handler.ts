import {
  and,
  db,
  desc,
  eq,
  ErrorCodes,
  eventBus,
  providerResponses as spinLogs,
  type HacksawSpinResponse,
  type RedtigerSpinResponse,
  type RelaxGamingResponse,
  throwError,
} from "@cashflow/core";
import { loggingService } from "../../utils/logging";
import type { ActiveSession } from "../gameSession";
import { gameSessionService } from "../gameSession";
import { walletService } from "../wallet/wallet.service";
import type { HacksawBetRequest } from "../providers/hacksaw/schema";
import type { RedTigerRequest, RelaxSpinRequest } from "../providers/relax/schema";
import { betProcessingService } from "./bet-processing.service";
import { providerIntegrationService } from "./provider-integration.service";
import { calculateWinFromEvents } from "./utils";
import type { SpinResponse } from "./types";

let zeroWin: unknown = null;

export async function processSpin(
  body: RedTigerRequest | RelaxSpinRequest | HacksawBetRequest,
  gameSession: ActiveSession,
  provider: string,
  endpoint: string,
): Promise<SpinResponse> {
  // Move DB fallback query inside the logic to avoid any top-level issues
  const getZeroWin = async () => {
    if (zeroWin) return zeroWin;
    try {
      const results = await db
        .select()
        .from(spinLogs)
        .where(eq(spinLogs.winAmount, "0.0000"))
        .limit(1);
      if (results && results.length > 0) {
        zeroWin = results[0];
        return zeroWin;
      }
    } catch (err) {
      console.error("[Gameplay] Failed to fetch zeroWin fallback:", err);
    }
    return null;
  };

  gameSessionService.touch(gameSession.userId);
  // 1. Pre-validate Funds BEFORE calling provider to prevent freeloading
  let preWager = 0;
  const stringifiedBody = JSON.stringify(body);
  if (provider === "hacksaw") {
    console.log("\x1b[33m[Gameplay]\x1b[0m Processing Hacksaw spin");
    const hacksawBody = body as HacksawBetRequest;
    const bets = hacksawBody.bets;
    if (Array.isArray(bets) && bets.length > 0) {
      if (!bets[0]) throw new Error('ouch')
      preWager = Number(bets[0].betAmount || 0);
    }
  } else if (provider === "relax") {
    console.log("\x1b[33m[Gameplay]\x1b[0m Processing Relax spin");
    const relaxBody = body as RelaxSpinRequest;
    preWager = Number(relaxBody.ba || 0);
  } else if (provider === "redtiger") {
    console.log("\x1b[33m[Gameplay]\x1b[0m Processing RedTiger spin");
    const redTigerBody = body as RedTigerRequest;
    preWager = Number(redTigerBody.stake || 0);
  } else {
    console.log("\x1b[33m[Gameplay]\x1b[0m Processing unknown provider spin");
    preWager = Number((body as Record<string, unknown>).wagerAmount || 0);
  }

  if (Number.isNaN(preWager) || preWager < 0) {
    throwError(ErrorCodes.GAMEPLAY_INPUT_INCOMPLETE);
  }

  if (gameSession.activeWallet) {
    const hasFunds = await walletService.hasSufficientFunds(gameSession.userId, preWager);

    if (!hasFunds) {
      const wallet = await walletService.getWalletByUserId(gameSession.userId);
      const currentBalance = wallet ? Number(wallet.creditBalance) : 0;

      console.warn(
        `[Gameplay] Insufficient funds for user ${gameSession.user.id}. Wager: ${preWager}, Balance: ${currentBalance}`,
      );

      // Check if the player can afford a lower bet level
      const betLevels = gameSession.betLevels;

      if (betLevels && betLevels.length > 0) {
        const affordableLevels = betLevels
          .map(Number)
          .filter((level) => !Number.isNaN(level) && level > 0 && level <= currentBalance)
          .sort((a, b) => b - a); // highest affordable first
        if (affordableLevels.length > 0) {
          // Player CAN afford a lower bet — suggest lowering instead of out-of-coins
          console.log(
            `[Gameplay] User ${gameSession.user.id} can afford lower bet. Max affordable: ${affordableLevels[0]}, Current wager: ${preWager}`,
          );

          eventBus.emit("gameplay.lower_bet", {
            userId: gameSession.user.id,
            requiredAmount: preWager,
            currentBalance,
          });

          return {
            error: "BET_TOO_HIGH",
            maxAffordableBet: affordableLevels[0] ?? 0,
            currentBalance,
          };
        }
      }

      // Player can't afford ANY bet level — true insufficient funds
      eventBus.emit("gameplay.nsf", {
        userId: gameSession.user.id,
        requiredAmount: preWager,
        currentBalance,
      });
      return { error: "NSF" };
    }

    console.log("\x1b[33m[Gameplay \x1b[0m Sending DeductCredits WS");
    eventBus.emit("gameplay.bet", {
      userId: gameSession.user.id,
      oldBalance: gameSession.activeWallet.creditBalance,
      newBalance: Number(gameSession.activeWallet.creditBalance) - preWager,
      delta: -preWager,
    });
  } else {
    throwError(ErrorCodes.USER_WALLET_MISSING);
  }
  // 2. Call Provider API
  console.log("\x1b[33m[Gameplay]\x1b[0m Calling provider API with endpoint: ", endpoint);
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      accept: "*/*",
      "accept-language": "en-US,en;q=0.9",
      "cache-control": "no-cache",
      "content-type": "application/json",
      pragma: "no-cache",
    },
    body: stringifiedBody,
  });

  // CRITICAL: Check response.ok BEFORE parsing JSON
  // The response body might be HTML (e.g., error pages, rate limits)
  if (!response.ok) {
    const contentType = response.headers.get("content-type") || "";
    let errorDetails: string;

    // Get error body as text first (safe for HTML or JSON)
    const errorBody = await response.text();

    // Try to parse as JSON if content-type indicates JSON
    if (contentType.includes("application/json")) {
      try {
        const errorJson = JSON.parse(errorBody);
        // Check if this is a proxy error with upstream info
        if (errorJson.proxyError) {
          errorDetails = `Upstream ${errorJson.upstreamStatus}: ${errorJson.message || errorJson.upstreamStatusText
            }`;
        } else {
          errorDetails = JSON.stringify(errorJson);
        }
      } catch {
        errorDetails = errorBody.substring(0, 500);
      }
    } else {
      // HTML or other - truncate for logging
      errorDetails = `Non-JSON response (${contentType}): ${errorBody.substring(0, 200)}`;
    }

    console.error(
      `\x1b[33m[Gameplay]\x1b[0m Provider API error: ${response.status} ${response.statusText}`,
    );
    console.error(`\x1b[33m[Gameplay]\x1b[0m Error details: ${errorDetails}`);
    console.error(`\x1b[33m[Gameplay]\x1b[0m Endpoint: ${endpoint}`);
    console.error(`\x1b[33m[Gameplay]\x1b[0m Request body: ${stringifiedBody.substring(0, 500)}`);

    // throwError(
    //   ErrorCodes.PROVIDER_API_ERROR,
    //   `Provider API error: ${response.status} - ${errorDetails}`,
    // );
    const zw = await getZeroWin();
    const fallbackResponse = (zw as { response?: RelaxGamingResponse | HacksawSpinResponse | RedtigerSpinResponse })?.response;
    if (fallbackResponse) {
      return fallbackResponse;
    }
    return {
      error: "PROVIDER_ERROR",
      message: "Provider API failed",
    };
  }

  // Response is OK - now safe to parse as JSON
  let result: RelaxGamingResponse | HacksawSpinResponse | RedtigerSpinResponse;
  try {
    result = await response.json();
  } catch (parseError) {
    console.error(
      "\x1b[33m[Gameplay]\x1b[0m Failed to parse successful response as JSON:",
      parseError,
    );
    // throwError(
    //   ErrorCodes.PROVIDER_INVALID_RESPONSE,
    //   "Provider returned invalid JSON in success response",
    // );
    const zw2 = await getZeroWin();
    const fallbackResponse2 = (zw2 as { response?: RelaxGamingResponse | HacksawSpinResponse | RedtigerSpinResponse })?.response;
    if (fallbackResponse2) {
      return fallbackResponse2;
    }
    return {
      error: "PROVIDER_ERROR",
      message: "Invalid provider response",
    };
  }

  let winAmount = 0;
  let wagerAmount = preWager; // consistency

  // Re-extract valid amounts from result/body if needed, but preWager should be authoritative for the request
  if (provider === "hacksaw") {
    const hacksawResult = result as HacksawSpinResponse;
    winAmount = hacksawResult.round?.events
      ? calculateWinFromEvents(hacksawResult.round.events)
      : 0;
    loggingService.saveHacksawSpin(
      gameSession.user.id,
      gameSession.gameId as string,
      gameSession.gameName,
      hacksawResult,
      preWager, // Pass bet amount from request body (preWager) since response may not echo it
    );
  }
  if (provider === "relax") {
    const relaxResult = result as RelaxGamingResponse;
    // Relax echoes ba
    if (relaxResult.ba !== undefined) wagerAmount = Number(relaxResult.ba);
    winAmount = Number(relaxResult.win || 0);

    const relaxBody = body as RelaxSpinRequest;
    (relaxResult as RelaxGamingResponse & { sessionid?: string; sid?: string }).sessionid =
      relaxBody.sid;
    (relaxResult as RelaxGamingResponse & { sessionid?: string; sid?: string }).sid = relaxBody.sid;

    const gameName = gameSession.gameName || relaxBody.g || "";
    loggingService.saveRelaxSpin(
      gameSession.user.id,
      gameName,
      gameName,
      relaxResult,
      wagerAmount, // Pass bet amount for consistency with request
    );
  }
  if (provider === "redtiger") {
    const redTigerResult = result as RedtigerSpinResponse;
    const redTigerBody = body as RedTigerRequest;
    // Red Tiger - check for success field and handle DB fallback
    let gameName = redTigerBody.gameId || "";
    if (!gameName.endsWith("RTG")) gameName += "RTG";

    if ((redTigerResult as RedtigerSpinResponse & { success?: boolean }).success === false) {
      console.error("\x1b[33m[Gameplay]\x1b[0m Red Tiger spin failed, checking DB fallback");
      const [cached] = await db
        .select()
        .from(spinLogs)
        .where(and(eq(spinLogs.gameName, gameName), eq(spinLogs.action, "spin")))
        .orderBy(desc(spinLogs.createdAt))
        .limit(1);
      if (cached?.responseData) {
        console.log("\x1b[33m[Gameplay]\x1b[0m Found spin in DB");
        return cached.responseData as RedtigerSpinResponse;
      }
      throwError(
        ErrorCodes.PROVIDER_INVALID_RESPONSE,
        "Red Tiger spin failed and no DB fallback available",
      );
    }

    // Success - save spin to DB via logging service
    loggingService.saveRedTigerSpin(
      gameSession.user.id,
      gameName,
      gameName,
      redTigerResult,
      wagerAmount, // Pass bet amount from request body since response may not echo it
    );

    winAmount = Number(redTigerResult.result?.game?.win?.total || 0);
  }

  // Defensive check to ensure we never pass NaN to the DB
  if (Number.isNaN(winAmount) || Number.isNaN(wagerAmount) || winAmount < 0 || wagerAmount < 0) {
    console.error(
      `[Gameplay] Win amount calculation resulted in invalid values for provider ${provider}. Raw result:`,
      JSON.stringify(result),
    );
    throwError(
      ErrorCodes.PROVIDER_INVALID_RESPONSE,
      "Provider API error: Invalid win amount returned",
    );
  }

  // Store win in cache for processGameFinished to retrieve
  // Hacksaw uses roundId; other providers use userId with a prefix
  const userIdProviders: Record<string, string> = {
    relax: "relax",
    redtiger: "redtiger",
  };
  const cacheKey =
    provider === "hacksaw"
      ? (result as HacksawSpinResponse).round?.roundId
      : userIdProviders[provider]
        ? `${userIdProviders[provider]}:${gameSession.user.id}`
        : null;

  if (cacheKey) {
    providerIntegrationService.cacheWin(cacheKey, winAmount, wagerAmount);
  }

  if (winAmount > 0) {
    // gameplayService.ws?.send(WinToHold, {
    //   wagerAmount,
    //   winAmount,
    //   roundId,
    // });
  }

  // Process bet outcome (updates wallet, VIP, stats)
  const outcome = await betProcessingService.processBetOutcome(
    gameSession.user.id,
    wagerAmount,
    winAmount,
    gameSession,
  );

  // FIX: Check for failure, not success!
  if (!outcome.success) {
    console.error("\x1b[33m[Gameplay]\x1b[0m Bet outcome transaction failed:", outcome.error);
    throw new Error(outcome.error || "Bet outcome failed");
  }
  return result;
}

import {
  and,
  db,
  desc,
  eq,
  ErrorCodes,
  eventBus,
  providerResponses,
  type HacksawSpinResponse,
  type RedtigerSpinResponse,
  type RelaxGamingResponse,
  throwError,
} from "@cashflow/core";
import { emitValidated } from "@cashflow/core/events";
import { loggingService } from "../../utils/logging";
import { logger } from "../../utils/logger";
import type { ActiveSession } from "../gameSession";
import { gameSessionService } from "../gameSession";
import { walletService } from "../wallet/wallet.service";
import type { HacksawBetRequest } from "../providers/hacksaw/schema";
import type {
  RedTigerRequest,
  RelaxSpinRequest,
} from "../providers/relax/schema";
import { betProcessingService } from "./bet-processing.service";
import { providerIntegrationService } from "./provider-integration.service";
import { calculateWinFromEvents } from "./utils";
import type { SpinResponse } from "./types";
import type {
  RedTigerSpinRequest,
  RedTigerSettingsRequest,
} from "../providers/redtiger/schema";
let zeroWin: unknown = null;

/**
 * Main entry point for processing a game spin/bet.
 * Coordinates between the game provider, wallet, and local game state.
 */
export async function processSpin(
  body: RedTigerSpinRequest | RelaxSpinRequest | HacksawBetRequest,
  gameSession: ActiveSession,
  provider: string,
  endpoint: string,
): Promise<SpinResponse> {
  gameSessionService.touch(gameSession.userId);

  // 1. Extract and validate intended wager amount
  const preWager = getWagerAmount(body, provider);
  if (Number.isNaN(preWager) || preWager < 0) {
    throwError(ErrorCodes.GAMEPLAY_INPUT_INCOMPLETE);
  }

  // 2. Pre-validate funds: checks balance and handles "lower bet" suggestion logic
  const fundsValidationResult = await handleFundsValidation(gameSession, preWager);
  if (fundsValidationResult) return fundsValidationResult;

  // 3. Execute request to the specialized game provider API
  const stringifiedBody = JSON.stringify(body);
  const rawProviderResult = await callProviderApi(endpoint, stringifiedBody, provider);

  // 4. Process the response: extract win/wager, handle logging, and provider-specific quirks
  const outcome = await processResponseOutcome(
    provider,
    rawProviderResult,
    body,
    preWager,
    gameSession
  );

  const finalResult = outcome.updatedResult || rawProviderResult;
  const { winAmount, wagerAmount } = outcome;

  // 5. Cache win for future retrieval by secondary processing steps (e.g. game-finished)
  cacheProviderWin(provider, finalResult, gameSession.userId, winAmount, wagerAmount);

  // 6. Finalize the transaction: updates DB wallet, VIP status, and player statistics
  await finalizeBetOutcome(gameSession.userId, wagerAmount, winAmount, gameSession);

  return finalResult as SpinResponse;
}

// ==========================================
// INTERNAL HELPERS
// ==========================================

/**
 * Parses provider-specific request structures to find the intended wager.
 */
function getWagerAmount(
  body: RedTigerSpinRequest | RelaxSpinRequest | HacksawBetRequest,
  provider: string
): number {
  if (provider === "hacksaw") {
    const bets = (body as HacksawBetRequest).bets;
    return (Array.isArray(bets) && bets[0]) ? Number(bets[0].betAmount || 0) : 0;
  }

  if (provider === "relax") {
    return Number((body as RelaxSpinRequest).ba || 0);
  }

  if (provider === "redtiger") {
    // Handle both flat RedTigerSpinRequest.stake and wrapped RedTigerSettingsRequest.data.stake
    const redTigerBody = body as RedTigerSpinRequest | RedTigerSettingsRequest;
    const stake = "data" in redTigerBody && redTigerBody.data ? redTigerBody.data.stake : (redTigerBody as RedTigerSpinRequest).stake;
    return Number(stake || 0);
  }

  return Number((body as Record<string, unknown>).wagerAmount || 0);
}

/**
 * Validates balance and emits events for NSF or "Lower Bet" suggestions.
 * Returns a SpinResponse if it needs to short-circuit, null if valid.
 */
async function handleFundsValidation(
  gameSession: ActiveSession,
  wager: number
): Promise<SpinResponse | null> {
  if (!gameSession.activeWallet) {
    throwError(ErrorCodes.USER_WALLET_MISSING);
  }

  const hasFunds = await walletService.hasSufficientFunds(gameSession.userId, wager);

  if (!hasFunds) {
    const wallet = await walletService.getWalletByUserId(gameSession.userId);
    const currentBalance = wallet ? Number(wallet.creditBalance) : 0;

    logger.warn(`[Gameplay] NSF: User ${gameSession.userId}, Wager ${wager}, Balance ${currentBalance}`);

    // Suggest a lower bet if available
    const affordable = gameSession.betLevels
      ?.map(Number)
      .filter(l => !Number.isNaN(l) && l > 0 && l <= currentBalance)
      .sort((a, b) => b - a)[0];

    if (affordable && affordable > 0) {
      emitValidated("gameplay.lower_bet", { userId: gameSession.userId, requiredAmount: wager, currentBalance });
      return { error: "BET_TOO_HIGH", maxAffordableBet: affordable, currentBalance };
    }

    emitValidated("gameplay.nsf", { userId: gameSession.userId, requiredAmount: wager, currentBalance });
    return { error: "NSF" };
  }

  // Visual/Frontend balance decrement (optimistic update)
  emitValidated("gameplay.bet", {
    userId: gameSession.userId,
    oldBalance: gameSession.activeWallet.creditBalance,
    newBalance: Number(gameSession.activeWallet.creditBalance) - wager,
    delta: -wager,
  });

  return null;
}

/**
 * Calls the provider API with proper error handling and zero-win fallbacks.
 */
async function callProviderApi(endpoint: string, body: string, provider: string) {
  logger.info(`\x1b[33m[Gameplay]\x1b[0m Calling ${provider} API @ ${endpoint.substring(0, 60)}...`);
  
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { 
      "accept": "*/*",
      "accept-language": "en-US,en;q=0.9",
      "cache-control": "no-cache",
      "content-type": "application/json",
      "pragma": "no-cache",
    },
    body,
  });

  const getFallback = async () => {
    const zw = await getZeroWinFallback();
    if (!zw) return null;
    // DB row has responseData field (jsonb), not response
    return (zw as typeof providerResponses.$inferSelect).responseData ?? null;
  };

  if (!response.ok) {
    logger.error(`[Gameplay] Provider API HTTP ${response.status} Error`);
    const fallbackResponse = await getFallback();
    if (fallbackResponse) return fallbackResponse;
    
    return { error: "PROVIDER_ERROR", message: "Provider communication failed" };
  }

  try {
    return await response.json();
  } catch (parseError) {
    logger.error(`[Gameplay] Failed to parse provider response JSON: ` + (parseError instanceof Error ? parseError.message : parseError));
    const fallbackResponse = await getFallback();
    if (fallbackResponse) return fallbackResponse;
    
    return { error: "PROVIDER_ERROR", message: "Invalid response from provider" };
  }
}

/**
 * Extracts normalized win/wager info and handles logging/fallbacks per provider.
 */
async function processResponseOutcome(
  provider: string,
  result: any,
  body: any,
  preWager: number,
  gameSession: ActiveSession
): Promise<{ winAmount: number; wagerAmount: number; updatedResult?: any }> {
  let winAmount = 0;
  let wagerAmount = preWager;

  if (provider === "hacksaw") {
    const res = result as HacksawSpinResponse;
    winAmount = res.round?.events ? calculateWinFromEvents(res.round.events) : 0;
    loggingService.saveHacksawSpin(
      gameSession.userId, 
      (gameSession.gameId || "") as string, 
      gameSession.gameName, 
      res, 
      preWager
    );
  } 
  else if (provider === "relax") {
    const res = result as RelaxGamingResponse & { sessionid?: string; sid?: string };
    const req = body as RelaxSpinRequest;
    if (res.ba !== undefined) wagerAmount = Number(res.ba);
    winAmount = Number(res.win || 0);

    // Sync session identifiers back into result for client handling
    res.sessionid = req.sid;
    res.sid = req.sid;

    const gameName = gameSession.gameName || req.g || "";
    loggingService.saveRelaxSpin(gameSession.userId, gameName, gameName, res, wagerAmount);
  } 
  else if (provider === "redtiger") {
    const res = result as RedtigerSpinResponse & { success?: boolean };
    const req = body as RedTigerSpinRequest | RedTigerSettingsRequest;
    const gameName = "data" in req && req.data ? (req.data.gameId || "") : ((body as RedTigerSpinRequest).gameId || "");
    let normalizedGameName = gameName;
    if (normalizedGameName && !normalizedGameName.endsWith("RTG")) normalizedGameName += "RTG";

    if (res.success === false) {
      logger.warn("[Gameplay] RedTiger success=false report, seeking DB fallback");
      const [cached] = await db
        .select()
        .from(providerResponses)
        .where(and(eq(providerResponses.gameName, gameName), eq(providerResponses.action, "spin")))
        .orderBy(desc(providerResponses.createdAt))
        .limit(1);

    if (cached?.responseData) {
        logger.info("[Gameplay] Using cached RedTiger response from DB");
        const cachedRes = cached.responseData as RedtigerSpinResponse;
        return {
          winAmount: Number(cachedRes.result?.game?.win?.total || 0),
          wagerAmount: preWager,
          updatedResult: cachedRes
        };
      }
      throwError(ErrorCodes.PROVIDER_INVALID_RESPONSE, "RedTiger failure and no fallback available");
    }

    loggingService.saveRedTigerSpin(gameSession.userId, normalizedGameName, normalizedGameName, res as RedtigerSpinResponse, wagerAmount);
    winAmount = Number(res.result?.game?.win?.total || 0);
  }

  // Defensive sanity check
  if (Number.isNaN(winAmount) || winAmount < 0 || Number.isNaN(wagerAmount) || wagerAmount < 0) {
    logger.error(`[Gameplay] Invalid win/wager detected: win=${winAmount}, wager=${wagerAmount}`);
    throwError(ErrorCodes.PROVIDER_INVALID_RESPONSE, "Provider returned invalid prize amounts");
  }

  return { winAmount, wagerAmount };
}

/**
 * Caches win information for multi-step game rounds (e.g. relaxing gaming round-finished).
 */
function cacheProviderWin(provider: string, result: any, userId: string, winAmount: number, wagerAmount: number) {
  const cacheKey = provider === "hacksaw" 
    ? (result as HacksawSpinResponse).round?.roundId 
    : (provider === "relax" || provider === "redtiger") 
      ? `${provider}:${userId}` 
      : null;

  if (cacheKey) {
    providerIntegrationService.cacheWin(cacheKey, winAmount, wagerAmount);
  }
}

/**
 * Executes final balance settlement and platform statistics updates.
 */
async function finalizeBetOutcome(userId: string, wager: number, win: number, session: ActiveSession) {
  const outcome = await betProcessingService.processBetOutcome(userId, wager, win, session);
  if (!outcome.success) {
    logger.error("[Gameplay] Bet outcome transaction critical failure: " + outcome.error);
    throw new Error(outcome.error || "Bet outcome failed");
  }
}

/**
 * Fetches common zero-win provider responses from the DB to serve as fallbacks during outages.
 */
async function getZeroWinFallback() {
  if (zeroWin) return zeroWin;
  try {
    const results = await db
      .select()
      .from(providerResponses)
      .where(eq(providerResponses.winAmount, "0.0000"))
      .limit(1);
    if (results?.[0]) {
      zeroWin = results[0];
      return zeroWin;
    }
  } catch (err) {
    logger.error("[Gameplay] Failed to build zeroWin cache: " + (err instanceof Error ? err.message : err));
  }
  return null;
}


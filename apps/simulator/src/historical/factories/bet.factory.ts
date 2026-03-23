/**
 * Bet log + spin log factory — generates individual bet/spin records.
 */
import { createId } from "@paralleldrive/cuid2";
import type { PersonaType } from "../../constants";
import { HIT_RATE } from "../../constants";
import { generateWinMultiplier, selectBetAmount } from "../../shared/utils";
import type { GeneratedGameSession } from "./game.factory";

export interface GeneratedBetLog {
  id: string;
  userId: string;
  walletId: string;
  operatorId: string;
  gameSessionId: string;
  gameId: string;
  gameName: string;
  betLogType: "slots";
  status: "completed";
  creditsBet: number;
  creditsWon: number;
  netCreditDelta: number;
  createdAt: Date;
  gameData: Record<string, unknown>;
}

export interface GeneratedProviderResponse {
  gameId: string;
  gameName: string;
  provider: string;
  action: string;
  betAmount: number;
  winAmount: number;
  multiplier: number;
  responseData: Record<string, unknown>;
  createdAt: Date;
}

export interface SpinResult {
  betLog: GeneratedBetLog;
  providerResponse: GeneratedProviderResponse;
  bet: number;
  win: number;
}

/**
 * Generate a single spin with bet log + spin log.
 */
export function createSpin(
  session: GeneratedGameSession,
  persona: PersonaType,
  balance: number,
  gameMinBet: number,
  gameMaxBet: number,
  spinTime: Date,
): SpinResult {
  let bet = selectBetAmount(gameMinBet, gameMaxBet, persona);
  bet = Math.max(gameMinBet, Math.min(gameMaxBet, bet));

  // Don't bet more than available balance
  if (bet > balance) {
    bet = Math.floor(balance / 10) * 10;
    if (bet < gameMinBet) bet = gameMinBet;
  }
  if (bet > balance) bet = balance; // Last resort

  const isWin = Math.random() < HIT_RATE;
  const winMult = isWin ? generateWinMultiplier() : 0;
  const win = Math.floor(bet * winMult);

  const betId = createId();

  const betLog: GeneratedBetLog = {
    id: betId,
    userId: session.userId,
    walletId: session.walletId,
    operatorId: session.operatorId,
    gameSessionId: session.id,
    gameId: session.gameId,
    gameName: session.gameName,
    betLogType: "slots",
    status: "completed",
    creditsBet: bet,
    creditsWon: win,
    netCreditDelta: win - bet,
    createdAt: spinTime,
    gameData: {
      multiplier: Number(winMult.toFixed(4)),
      isWin,
      balance,
    },
  };

  const providerResponse: GeneratedProviderResponse = {
    gameId: session.gameId,
    gameName: session.gameName,
    provider: session.developer,
    action: "spin",
    betAmount: bet,
    winAmount: win,
    multiplier: Number(winMult.toFixed(4)),
    responseData: {
      status: "completed",
      balance: balance - bet + win,
      multiplier: Number(winMult.toFixed(4)),
    },
    createdAt: spinTime,
  };

  return { betLog, providerResponse, bet, win };
}

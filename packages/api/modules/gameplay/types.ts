import type { ActiveSession } from "../gameSession";

export interface BetProcessResult {
  success: boolean;
  balance: number;
  creditsWon: number;
  txId: string;
  error?: string;
}

export interface BatchBetEntry {
  userId: string;
  wagerAmount: number;
  creditsWon: number;
  timestamp: number;
  currentSession: ActiveSession;
}

export interface BatchBetLogMeta {
  isBatch: true;
  batchSize: number;
  individualBets: Array<{
    wagerAmount: number;
    creditsWon: number;
    timestamp: number;
    netDelta: number;
  }>;
  batchStartTime: number;
  batchEndTime: number;
}

export interface PendingWin {
  winAmount: number;
  wagerAmount: number;
  timestamp: number;
}

// ============================================================
// Spin Handler Error Response Types
// ============================================================

/** Base type for all spin responses with index signature for compatibility */
export interface SpinResponseBase {
  [key: string]: unknown;
  error?: string;
}

/** Error when user's bet exceeds their balance but they can afford a lower bet */
export interface BetTooHighError extends SpinResponseBase {
  error: "BET_TOO_HIGH";
  maxAffordableBet: number;
  currentBalance: number;
}

/** Error when user has insufficient funds for any bet */
export interface InsufficientFundsError extends SpinResponseBase {
  error: "NSF";
}

/** Error when the provider API fails */
export interface ProviderError extends SpinResponseBase {
  error: "PROVIDER_ERROR";
  message: string;
}

/** Union of all possible error responses from processSpin */
export type SpinErrorResponse = BetTooHighError | InsufficientFundsError | ProviderError;

/** Union of all possible responses from processSpin */
export type SpinResponse =
  | import("@cashflow/core").RelaxGamingResponse
  | import("@cashflow/core").HacksawSpinResponse
  | import("@cashflow/core").RedtigerSpinResponse
  | SpinErrorResponse;

/** Type with index signature for use in contexts that require it (like hacksaw.router.ts) */
export type SpinResponseWithIndex = {
  error?: string;
  maxAffordableBet?: number;
  currentBalance?: number;
  [key: string]: unknown;
};

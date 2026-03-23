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

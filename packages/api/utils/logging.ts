import type {
  GameProviderResponse,
  HacksawSpinResponse,
  NetGameResponse,
  NolimitSpinResponse,
  RedtigerSpinResponse,
  RelaxGamingResponse,
} from "../";
import { betLogs, db, eq, games, providerResponses, sql } from "../";
import { operatorService } from "../modules/operators/operator.service";
import type { NetGameRequest } from "../modules/providers/netgame/netgame.types";
import { logger } from "./logger";

// // Define Raw Types for incoming payloads
interface RedTigerRawResponse {
  result?: {
    user?: {
      userId?: string | number;
      sessionId?: string;
      canGamble?: boolean;
      token?: string;
      sessionNetPosition?: string;
      serverTime?: string;
      balance?: {
        cash?: { atStart?: string; afterBet?: string; atEnd?: string };
        freeBets?: { atStart?: string; afterBet?: string; atEnd?: string };
        bonus?: { atStart?: string; afterBet?: string; atEnd?: string };
      };
      limits?: { betThresholdTime?: number };
      bonuses?: unknown[];
      tournaments?: unknown[];
      vouchers?: unknown[];
      messages?: unknown[];
    };
    game?: {
      stake?: string;
      multiplier?: number;
      win?: { total?: string; lines?: string };
      gameMode?: string;
      hasState?: boolean;
      winLines?: unknown[];
      features?: unknown[];
      reelsBuffer?: unknown;
    };
    transactions?: {
      roundId?: string;
    };
  };
  success?: boolean;
}

// interface RelaxRawResponse extends Partial<RelaxGamingResponse> {
//   sessionid?: string;
//   sid?: string;
//   // Overriding specific fields if necessary, but Partial<RelaxGamingResponse> covers most
// }

// Red Tiger persistence entry types
export interface RedTigerSettingsEntry {
  gameName: string;
  data: unknown;
}

export interface RedTigerSpinEntry {
  gameName: string;
  data: RedTigerRawResponse;
}

// Relax Gaming persistence entry types
export interface RelaxSettingsEntry {
  gameId: string;
  gameName: string;
  data: unknown;
}

// export interface RelaxSpinEntry {
//   gameId: string;
//   gameName: string;
//   userId?: string;
//   sessionId?: string;
//   data: RelaxSpinResponse;
// }

export interface LogEntry {
  userId: string;
  walletId: string;
  operatorId: string;
  gameId: string;
  gameName: string;
  gameSessionId: string;
  timestamp: number;
  wagerAmount: number;
  creditsWon: number;
  paidReal: number;
  paidBonus: number;
  vipPointsAdded: number; // Actual XP earned from wager
  /** Batch metadata for arcade games - stores individual bet details */
  batchMeta?: {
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
  };
}

interface SpinLogEntry {
  gameId: string;
  gameName: string;
  provider: "redtiger" | "relaxg" | "hacksaw" | "nolimit" | "netgame";
  betAmount: number;
  winAmount: number;
  multiplier: number;
  roundId: string;
  userId: string;
  response: GameProviderResponse;
  action?: string;
  request?: NetGameRequest | null;
}

export class LoggingService {
  private buffer: LogEntry[] = [];
  private statsBuffer: Map<string, { wager: number; win: number; bets: number; wins: number }> =
    new Map();

  private providerResponsesBuffer: SpinLogEntry[] = [];

  private readonly BATCH_SIZE = 100;
  private readonly FLUSH_INTERVAL = 2000; // 2 seconds
  private timer: Timer | null = null;

  private activeFlushes: Promise<void>[] = [];

  constructor() {
    // Shutdown handled centrally in server app
  }

  async shutdown(): Promise<void> {
    // Wait for any ongoing flushes to complete
    while (this.activeFlushes.length > 0) {
      await Promise.all(this.activeFlushes);
    }
    // Perform final flush
    await this.flush();
  }

  async logBetlog(b: LogEntry): Promise<void> {
    this.buffer.push(b);

    // Sync Stats Update: Prevent race condition where logs are flushed but stats are missed
    const current = this.statsBuffer.get(b.gameId) || {
      wager: 0,
      win: 0,
      bets: 0,
      wins: 0,
    };
    current.wager += b.wagerAmount;
    current.win += b.creditsWon;
    current.bets += 1;
    current.wins += b.creditsWon > 0 ? 1 : 0;
    this.statsBuffer.set(b.gameId, current);

    if (this.buffer.length >= this.BATCH_SIZE) {
      await this.flush();
    } else if (!this.timer) {
      this.timer = setTimeout(() => this.flush(), this.FLUSH_INTERVAL);
    }
  }

  /**
   * Directly update game statistics
   * Note: Could also be batched in the future if needed
   * @deprecated Stats are now handled automatically in logBetlog to ensure consistency
   */
  async updateStats(_gameId: string, _wager: number, _win: number): Promise<void> {
    // No-op: handled in logBetlog
  }

  /**
   * Buffers Red Tiger settings - No-op as per new requirement to use providerResponses
   */
  saveRedTigerSettings(_gameName: string, _data: unknown): void {
    // Settings are not logged to providerResponses
  }

  /**
   * Buffers Red Tiger spin for batched insert
   */
  saveRedTigerSpin(
    userId: string,
    gameId: string,
    gameName: string,
    data: RedtigerSpinResponse,
    betAmountOverride?: number,
  ): void {
    const mapped = this.mapRedTigerSpinToSpinLog(userId, gameId, gameName, data, betAmountOverride);
    this.providerResponsesBuffer.push(mapped);
    if (!this.timer) {
      this.timer = setTimeout(() => this.flush(), this.FLUSH_INTERVAL);
    }
  }

  saveHacksawSettings(_data: unknown): void {
    // Settings are not logged to providerResponses
  }

  saveHacksawSpin(
    userId: string,
    gameId: string,
    gameName: string,
    data: HacksawSpinResponse,
    betAmountOverride?: number,
  ): void {
    const mapped = this.mapHacksawSpinToSpinLog(userId, gameId, gameName, data, betAmountOverride);
    this.providerResponsesBuffer.push(mapped);
    if (!this.timer) {
      this.timer = setTimeout(() => this.flush(), this.FLUSH_INTERVAL);
    }
  }

  saveNolimitSpin(
    userId: string,
    gameId: string,
    gameName: string,
    data: NolimitSpinResponse,
  ): void {
    const mapped = this.mapNolimitSpinToSpinLog(userId, gameId, gameName, data);
    this.providerResponsesBuffer.push(mapped);
    if (!this.timer) {
      this.timer = setTimeout(() => this.flush(), this.FLUSH_INTERVAL);
    }
  }

  saveRelaxSettings(_gameId: string, _gameName: string, _data: unknown): void {
    // Settings are not logged to providerResponses
  }

  saveRelaxSpin(
    userId: string,
    gameId: string,
    gameName: string,
    data: RelaxGamingResponse,
    betAmountOverride?: number,
  ): void {
    const mapped = this.mapRelaxSpinToSpinLog(userId, gameId, gameName, data, betAmountOverride);
    this.providerResponsesBuffer.push(mapped);
    if (!this.timer) {
      this.timer = setTimeout(() => this.flush(), this.FLUSH_INTERVAL);
    }
  }

  private async flush() {
    const flushPromise = this._executeFlush();
    this.activeFlushes.push(flushPromise);
    try {
      await flushPromise;
    } finally {
      const index = this.activeFlushes.indexOf(flushPromise);
      if (index > -1) {
        this.activeFlushes.splice(index, 1);
      }
    }
  }

  private async _executeFlush() {
    const hasWork =
      this.buffer.length > 0 ||
      this.statsBuffer.size > 0 ||
      this.providerResponsesBuffer.length > 0;
    if (!hasWork) return;

    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    const batch = [...this.buffer];
    const statsBatch = new Map(this.statsBuffer);
    const providerResponsesBatch = [...this.providerResponsesBuffer];

    this.buffer = [];
    this.statsBuffer.clear();
    this.providerResponsesBuffer = [];

    try {
      await db.transaction(async (tx) => {
        // 1. Process GGR & Operator Balance (Batch Upsert)
        // We do this BEFORE inserting logs to ensure financial stats are prioritized
        await operatorService.processBatchOutcome(batch, tx);

        // 2. Bulk Insert Audit Logs
        if (batch.length > 0) {
          await tx.insert(betLogs).values(
            batch.map((b) => ({
              userId: b.userId,
              operatorId: b.operatorId,
              walletId: b.walletId,
              gameId: b.gameId,
              gameName: b.gameName,
              gameSessionId: b.gameSessionId,
              status: "completed" as const,
              creditsBet: b.wagerAmount,
              creditsWon: b.creditsWon,
              paidReal: b.paidReal,
              paidBonus: b.paidBonus,
              netCreditDelta: b.creditsWon - b.wagerAmount,
              vipPointsAdded: b.vipPointsAdded,
              gameData: b.batchMeta ? b.batchMeta : undefined,
              // createdAt: new Date(b.timestamp),
            })),
          );
        }

        // 3. Batch Update Game Stats
        if (statsBatch.size > 0) {
          // Serialize updates to prevent driver-level race conditions on the transaction connection
          for (const [gameId, s] of statsBatch.entries()) {
            await tx
              .update(games)
              .set({
                totalBetAmount: sql`${games.totalBetAmount} + ${s.wager}`,
                totalWonAmount: sql`${games.totalWonAmount} + ${s.win}`,
                totalBets: sql`${games.totalBets} + ${s.bets}`,
                totalWins: sql`${games.totalWins} + ${s.wins}`,
                updatedAt: sql`now()`,
              })
              .where(eq(games.id, gameId));
          }
        }

        // 4. Batch Insert Provider Responses
        if (providerResponsesBatch.length > 0) {
          await tx.insert(providerResponses).values(
            providerResponsesBatch.map((entry) => ({
              provider: entry.provider,
              gameId: entry.gameId,
              gameName: entry.gameName,
              action: "spin",
              betAmount: String(entry.betAmount),
              winAmount: String(entry.winAmount),
              multiplier: String(
                entry.winAmount > 0 && entry.betAmount > 0 ? entry.winAmount / entry.betAmount : 0,
              ),
              responseData: entry.response,
              requestData: { userId: entry.userId, roundId: entry.roundId },
            })),
          );
        }
      });
    } catch (err) {
      logger.error("[LoggingService] Batch Flush Failed: " + (err instanceof Error ? err.message : err));
      // Re-throw to alert shutdown process
      throw err;
    }
  }

  private mapRedTigerSpinToSpinLog(
    userId: string,
    gameId: string,
    gameName: string,
    data: RedtigerSpinResponse,
    betAmountOverride?: number,
  ): SpinLogEntry {
    const result = data.result ?? {};
    const game = result.game ?? {};
    const transactions = result.transactions ?? {};

    const roundId = String(transactions.roundId ?? "");
    // Use override if provided (from request body), otherwise extract from response
    const betAmount = betAmountOverride ?? Number(game.stake ?? 0);
    const winAmount = Number(game.win?.total ?? 0);
    const multiplier = Number(game.multiplier ?? 0);

    const response: RedtigerSpinResponse = data;

    return {
      gameId,
      gameName,
      provider: "redtiger",
      betAmount,
      winAmount,
      multiplier,
      roundId,
      userId,
      response,
    };
  }

  private mapRelaxSpinToSpinLog(
    userId: string,
    gameId: string,
    gameName: string,
    data: RelaxGamingResponse,
    betAmountOverride?: number,
  ): SpinLogEntry {
    const response: RelaxGamingResponse = {
      correspondingBa: data.correspondingBa ?? 0,
      generations: data.generations,
      winCapReached: data.winCapReached ?? false,
      superFreespins: data.superFreespins ?? false,
      stats: data.stats ?? {
        b: 0,
        fm: 0,
        currency: "",
        realityCheck: {
          result: 0,
          sessionMinutes: 0,
          lossLimit: null,
          winSum: 0,
          resetedResult: 0,
          hardErrors: false,
          totalSessionMinutes: 0,
          sessionLimitSeconds: null,
          betSum: 0,
          containedRoundBetSum: 0,
          containedRoundWinSum: 0,
          status: "",
        },
      }, // Providing default structure if missing, though Relax usually sends stats
      betMode: data.betMode ?? 0,
      payTokens: data.payTokens ?? false,
      ended: data.ended ?? false,
      subgameTriggered: data.subgameTriggered ?? false,
      roundType: data.roundType ?? "",
      buyFeature: data.buyFeature ?? false,
      buyFeatureMode: data.buyFeatureMode ?? 0,
      roundId: data.roundId ?? 0,
      win: data.win ?? 0,
      ba: data.ba ?? 0,
    };

    // Use override if provided (from request body), otherwise extract from response stats.b
    const betAmount = betAmountOverride ?? data.stats?.b ?? 0;
    const winAmount = data.win ?? 0;
    const multiplier = winAmount > 0 && betAmount > 0 ? winAmount / betAmount : 0;

    return {
      gameId,
      gameName,
      provider: "relaxg",
      betAmount,
      winAmount,
      multiplier,
      roundId: String(data.roundId ?? ""),
      userId,
      response,
    };
  }

  private mapHacksawSpinToSpinLog(
    userId: string,
    gameId: string,
    gameName: string,
    data: HacksawSpinResponse,
    betAmountOverride?: number,
  ): SpinLogEntry {
    const round = data.round ?? {};
    const events = round.events ?? [];

    // Use override if provided (from request body), otherwise calculate from events (response)
    let betAmount = betAmountOverride ?? 0;
    let winAmount = 0;

    // If no override provided, try to extract from response events
    if (betAmountOverride === undefined) {
      for (const event of events) {
        if (event.ba) betAmount += Number(event.ba);
      }
    }

    // Win amount always comes from response events
    for (const event of events) {
      if (event.wa) winAmount += Number(event.wa);
    }

    const multiplier = winAmount > 0 && betAmount > 0 ? winAmount / betAmount : 0;
    const roundId = String(round.roundId ?? "");

    // Pass strictly typed response
    const response: HacksawSpinResponse = data;

    return {
      gameId,
      gameName,
      provider: "hacksaw",
      betAmount,
      winAmount,
      multiplier,
      roundId,
      userId,
      response,
    };
  }

  private mapNolimitSpinToSpinLog(
    userId: string,
    gameId: string,
    gameName: string,
    data: NolimitSpinResponse,
  ): SpinLogEntry {
    const game = data.game || {};
    const betAmount = Number(game.playedBetValue || 0);
    const winAmount = Number(game.totalSpinWinnings || 0);
    const multiplier = betAmount > 0 ? winAmount / betAmount : 0;

    const response: NolimitSpinResponse = data;

    return {
      gameId,
      gameName,
      provider: "nolimit",
      betAmount,
      winAmount,
      multiplier,
      roundId: String(data.id || ""),
      userId,
      response,
    };
  }

  saveNetGameSpin(userId: string, gameId: string, gameName: string, data: NetGameResponse): void {
    const mapped = this.mapNetGameSpinToSpinLog(userId, gameId, gameName, data);
    this.providerResponsesBuffer.push(mapped);
    if (!this.timer) {
      this.timer = setTimeout(() => this.flush(), this.FLUSH_INTERVAL);
    }
  }

  saveNetGameAction(
    userId: string,
    gameId: string,
    gameName: string,
    action: string,
    response: NetGameResponse,
    request?: NetGameRequest | null,
    betAmountOverride?: number,
    winAmountOverride?: number,
  ): void {
    const mapped = this.mapNetGameSpinToSpinLog(
      userId,
      gameId,
      gameName,
      response,
      betAmountOverride,
      winAmountOverride,
    );
    mapped.action = action;
    mapped.request = request || null;
    this.providerResponsesBuffer.push(mapped);
    if (!this.timer) {
      this.timer = setTimeout(() => this.flush(), this.FLUSH_INTERVAL);
    }
  }

  private mapNetGameSpinToSpinLog(
    userId: string,
    gameId: string,
    gameName: string,
    data: NetGameResponse,
    betAmountOverride?: number,
    winAmountOverride?: number,
  ): SpinLogEntry {
    // Extract bet and win amounts from NetGame response (use overrides if provided)
    const responseData = data.data as Record<string, unknown> | undefined;
    const betAmount = betAmountOverride ?? Number(responseData?.betAmount || 0);
    const winAmount = winAmountOverride ?? Number(responseData?.winAmount || 0);
    const multiplier = betAmount > 0 ? winAmount / betAmount : 0;
    const roundId = String(responseData?.roundId || "");

    const response: NetGameResponse = data;

    return {
      gameId,
      gameName,
      provider: "netgame",
      betAmount,
      winAmount,
      multiplier,
      roundId,
      userId,
      response,
    };
  }
}

export const loggingService = new LoggingService();

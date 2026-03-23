import { eventBus } from "@cashflow/core";
import { repositories } from "@cashflow/core/db";
import { createId } from "@paralleldrive/cuid2";
import type { GameSession } from "../../";
import { loggingService } from "../../utils/logging";
import type { ActiveSession } from "../gameSession";
import { gameSessionService } from "../gameSession";
import { vipService } from "../vip/vip.service";
import type { BatchBetLogMeta, BetProcessResult } from "./types";
import { roundToCents as _roundToCents } from "./utils";

class BetProcessingService {
  private emitBalanceUpdate(params: {
    userId: string;
    operatorId?: string;
    newBalance: number;
    delta: number;
    type: "bet" | "collect";
  }): void {
    const { userId, operatorId, newBalance, delta, type } = params;
    const oldBalance = newBalance - delta;

    eventBus.emit(`gameplay.${type}`, {
      oldBalance,
      newBalance,
      userId,
      operatorId,
      delta,
    });
  }

  private updateSessionState(
    gameSession: GameSession,
    wagerAmount: number,
    creditsWon: number,
    betCount: number,
  ): void {
    gameSession.totalWagered = (gameSession.totalWagered || 0) + wagerAmount;
    gameSession.totalWon = (gameSession.totalWon || 0) + creditsWon;
    gameSession.totalBets = (gameSession.totalBets || 0) + betCount;
    gameSession.updatedAt = new Date();

    const gameSessionRepo = repositories.gameSession;
    gameSessionRepo.upsertFromCreate(gameSession);
  }

  private dispatchAsyncUpdates(
    session: GameSession,
    wager: number,
    win: number,
    walletId: string,
    batchMeta?: BatchBetLogMeta,
  ) {
    const timestamp = Date.now();

    Promise.all([
      vipService
        .processXp(session.userId, session.operatorId, "bet", wager)
        .catch((err) => console.error("[Gameplay] Async VIP XP processing failed:", err)),
      loggingService.logBetlog({
        userId: session.userId,
        walletId,
        operatorId: session.operatorId,
        gameId: session.gameId,
        gameName: session.gameName,
        gameSessionId: session.id,
        timestamp,
        wagerAmount: wager,
        creditsWon: win,
        paidReal: wager,
        paidBonus: 0,
        vipPointsAdded: Math.floor(wager * 0.1),
        batchMeta,
      }),
    ]).catch((err) => console.error("[Gameplay] Async background updates failed:", err));
  }

  async processBetOutcome(
    userId: string,
    wagerAmount: number,
    creditsWon: number,
    currentSession: ActiveSession,
  ): Promise<BetProcessResult> {
    console.log("incoming process data: ", wagerAmount, creditsWon);
    return await this.processBatch(
      userId,
      [{ wagerAmount, creditsWon }],
      Date.now(),
      undefined,
      currentSession,
    );

    // const walletRepo = getWalletRepository();
    // const updatedWallet = await walletRepo.findByUserId(userId);

    // return {
    //     success: true,
    //     balance: Number(updatedWallet.creditBalance),
    //     creditsWon,
    //     txId: createId(),
    // };
  }

  public async processBatch(
    userId: string,
    outcomes: Array<{ wagerAmount: number; creditsWon: number }>,
    timestamp: number,
    _authoritativeBalance?: number,
    providedSession?: ActiveSession,
  ): Promise<BetProcessResult> {
    const batchSize = outcomes.length;
    if (batchSize === 0) {
      return {
        success: true,
        balance: 0,
        creditsWon: 0,
        txId: createId(),
      };
    }

    let totalWager = 0;
    let totalWin = 0;
    const individualBets: BatchBetLogMeta["individualBets"] = [];
    const batchEndTime = Date.now();

    for (const outcome of outcomes) {
      totalWager += outcome.wagerAmount;
      totalWin += outcome.creditsWon;

      individualBets.push({
        wagerAmount: outcome.wagerAmount,
        creditsWon: outcome.creditsWon,
        timestamp: batchEndTime,
        netDelta: outcome.creditsWon - outcome.wagerAmount,
      });
    }

    const netDelta = totalWin - totalWager;

    const activeSession = providedSession ?? gameSessionService.getActiveSessionByUserId(userId);

    if (!activeSession || !activeSession.gameSession) {
      console.warn(`[Gameplay] No active session found for batch processing user ${userId}`);
      return {
        success: false,
        balance: 0,
        creditsWon: 0,
        txId: createId(),
        error: "No active session",
      };
    }

    const gameSession = activeSession.gameSession;

    const walletRepo = repositories.wallet;
    let updatedWallet;
    try {
      updatedWallet = await walletRepo.processBatch(userId, totalWager, totalWin, batchSize);
      console.log("updatedWallet", updatedWallet.creditBalance);
      const newBalance = Number(updatedWallet.creditBalance);

      if (totalWin > 0) {
        this.emitBalanceUpdate({
          userId,
          operatorId: activeSession.operatorId,
          newBalance,
          delta: netDelta,
          type: "collect",
        });
      } else {
        this.emitBalanceUpdate({
          userId,
          operatorId: activeSession.operatorId,
          newBalance,
          delta: netDelta,
          type: "bet",
        });
      }
    } catch (err) {
      console.error(`[Gameplay] Wallet batch sync failed for ${userId}:`, err);

      if (String(err).includes("insufficient") || String(err).includes("Insufficient")) {
        const wallet = await walletRepo.findByUserId(userId).catch(() => null);
        eventBus.emit("wallet.insufficient_funds", {
          userId,
          requiredAmount: totalWager,
          currentBalance: wallet ? Number(wallet.creditBalance) : 0,
        });
      }

      return {
        success: false,
        balance: 0,
        creditsWon: 0,
        txId: createId(),
        error: String(err),
      };
    }

    this.updateSessionState(gameSession, totalWager, totalWin, batchSize);

    const batchMeta: BatchBetLogMeta = {
      isBatch: true,
      batchSize,
      individualBets,
      batchStartTime: timestamp,
      batchEndTime,
    };

    this.dispatchAsyncUpdates(gameSession, totalWager, totalWin, updatedWallet.id, batchMeta);

    return {
      success: true,
      balance: Number(updatedWallet.creditBalance),
      creditsWon: totalWin,
      txId: createId(),
    };
  }
}

export const betProcessingService = new BetProcessingService();

/**
 * @file repositories/wallet/wallet-repository.ts
 * @description Wallet repository using CacheClient with write-back caching and Pointer Pattern.
 */

import type { RedisClient } from "bun";
import { eq } from "drizzle-orm";
import { CacheClient } from "../../_archive/caching/cache";

import { type Database, useDatabase } from "../../connection";
import type { Wallet } from "../../tables";
import { wallets } from "../../tables";
import { repositories } from "..";
import { shutdownManager } from "../shutdown";
import { WalletPersistenceAdapter } from "./wallet-persistence";

/**
 * Configuration for WalletRepository
 */
export interface WalletRepositoryConfig {
  /** Redis client instance */
  redis: RedisClient;
  /** Database instance (optional, uses default if not provided) */
  db?: Database;
  /** Cache TTL in seconds (default: 300 = 5 minutes) */
  ttl?: number;
  /** Enable debug logging */
  debug?: boolean;
}

export class WalletRepository {
  private cache: CacheClient;
  private db: Database;

  constructor(config: WalletRepositoryConfig) {
    this.db = config.db || useDatabase();

    this.cache = new CacheClient({
      enabled: true,
      redis: config.redis,
      strategy: "write-back",
      ttl: config.ttl || 300,
      prefix: "wallet:",
      writeBack: {
        flushIntervalMs: 1000,
        maxBatchSize: 100,
        persistence: new WalletPersistenceAdapter(this.db),
      },
    });

    shutdownManager.register(this as any);
  }

  stop(): void {
    this.cache.shutdown();
  }

  async flush(): Promise<void> {
    // Only flush the write queue, don't close Redis connection
    // This allows multiple repositories to flush sequentially
    const writeQueue = (this.cache as any).writeQueue;
    if (writeQueue) {
      await writeQueue.flush();
    }
  }

  getCacheClient(): CacheClient {
    return this.cache;
  }

  getStats() {
    return this.cache.getStats();
  }

  async findById(id: string): Promise<Wallet | null> {
    return await this.cache.fetch(id, async () => {
      // Using SQL-based query for better type inference in Drizzle 2.0
      const result = await this.db.select().from(wallets).where(eq(wallets.id, id)).limit(1);
      return (result[0] as Wallet) || null;
    });
  }

  async save(wallet: Wallet): Promise<Wallet> {
    wallet.creditBalance = Math.round(Number(wallet.creditBalance));

    await this.cache.write(wallet.id, wallet);

    if (wallet.userId) {
      await this.cache.set(`user:${wallet.userId}`, wallet.id, this.cache.config.ttl);
    }

    return wallet;
  }

  async delete(id: string): Promise<void> {
    await this.cache.invalidate([id]);
    // NOTE: WriteQueue deletion for CacheClient strategy 'write-back' will enqueue a delete operation
  }

  async invalidatePattern(pattern: string): Promise<void> {
    await this.cache.invalidatePattern(pattern);
  }

  async findByUserId(userId: string): Promise<Wallet> {
    const walletId = await this.cache.get<string>(`user:${userId}`);

    if (walletId) {
      const wallet = await this.cache.get<Wallet>(walletId);
      if (wallet) return wallet;
    }

    // Using SQL-based query for better type inference in Drizzle 2.0
    // const result = await this.db.select().from(wallets).where(eq(wallets.userId, userId)).limit(1);
    const wallet = await this.db.query.wallets.findFirst({ where: { userId } });
    if (!wallet) {
      throw new Error(`Wallet not found: ${userId}`);
    }

    await this.cache.set(wallet.id, wallet);
    await this.cache.set(`user:${userId}`, wallet.id, this.cache.config.ttl);

    return wallet;
  }

  async updateBalance(
    userId: string,
    amount: number,
    type: "win" | "bet" | "deposit" | "withdrawal" | "bonus",
  ): Promise<Wallet> {
    const roundedAmount = Math.round(amount);
    if (roundedAmount < 0) {
      throw new Error("Amount must be positive");
    }
    const wallet = await this.findByUserId(userId);

    wallet.creditBalance = Math.round(
      Number(wallet.creditBalance) +
        (type === "bet" || type === "withdrawal" ? -1 : 1) * roundedAmount,
    );
    if (Number(wallet.creditBalance) < 0) {
      throw new Error("Number(wallet.creditBalance)  must be positive");
    }
    switch (type) {
      case "win":
        wallet.totalCreditsWon = Math.round(Number(wallet.totalCreditsWon || 0) + roundedAmount);
        break;
      case "bet":
        wallet.totalCreditsBet = Math.round(Number(wallet.totalCreditsBet || 0) + roundedAmount);
        wallet.betCount = Math.round(Number(wallet.betCount || 0) + 1);
        wallet.wagerRemaining = Math.round(Number(wallet.wagerRemaining || 0) - roundedAmount);
        if (wallet.wagerRemaining <= 0) {
          await this.clearWagerAndUnlockBonus(userId, roundedAmount);
        }
        break;
      case "deposit":
        wallet.totalCreditsFromDeposits = Math.round(
          Number(wallet.totalCreditsFromDeposits || 0) + roundedAmount,
        );
        wallet.wagerRemaining = Math.round(Number(wallet.wagerRemaining || 0) + roundedAmount);
        break;
      case "withdrawal":
        wallet.totalFiatCashedOut = Math.round(
          Number(wallet.totalFiatCashedOut || 0) + roundedAmount,
        );
        break;
      case "bonus": {
        const operator = await repositories.operator.findById(wallet.operatorId);
        if (!operator) {
          throw new Error("Operator not found");
        }
        wallet.wagerRemaining = Math.round(
          Number(wallet.wagerRemaining || 0) + roundedAmount * (operator?.wagerMultiplier || 1),
        );
        break;
      }
    }

    wallet.updatedAt = new Date();
    return await this.save(wallet);
  }

  private async clearWagerAndUnlockBonus(userId: string, bonusAmount: number): Promise<Wallet> {
    const roundedBonusAmount = Math.round(bonusAmount);
    const wallet = await this.findByUserId(userId);

    wallet.creditBalance = Math.round(Number(wallet.creditBalance) + roundedBonusAmount);
    wallet.wagerRequirement = 0;
    wallet.wagerRemaining = 0;
    wallet.updatedAt = new Date();

    return await this.save(wallet);
  }

  async hasSufficientBalance(userId: string, amount: number): Promise<boolean> {
    const roundedAmount = Math.round(amount);
    const wallet = await this.findByUserId(userId);
    if (!wallet) return false;
    return Math.round(Number(wallet.creditBalance)) >= roundedAmount;
  }

  async getBalance(userId: string): Promise<number> {
    const wallet = await this.findByUserId(userId);
    if (!wallet) return 0;
    return Math.round(Number(wallet.creditBalance));
  }

  async processBatch(
    userId: string,
    totalWager: number,
    totalWin: number,
    count: number,
  ): Promise<Wallet> {
    const roundedTotalWager = Math.round(totalWager);
    const roundedTotalWin = Math.round(totalWin);
    const wallet = await this.findByUserId(userId);

    const netDelta = roundedTotalWin - roundedTotalWager;
    const currentBalance = Math.round(Number(wallet.creditBalance));
    console.log("currentBalance", currentBalance);
    console.log("netDelta", netDelta);
    if (currentBalance + netDelta < 0) {
      console.warn(`[WalletRepo] Batch process results in negative balance for ${userId}`);
    }

    wallet.creditBalance = Math.round(currentBalance + netDelta);
    wallet.totalCreditsBet = Math.round(Number(wallet.totalCreditsBet || 0) + totalWager);
    wallet.totalCreditsWon = Math.round(Number(wallet.totalCreditsWon || 0) + totalWin);
    wallet.betCount = Math.round(Number(wallet.betCount || 0) + count);
    wallet.updatedAt = new Date();
    console.log("creditBalance", wallet.creditBalance);
    return await this.save(wallet);
  }
}

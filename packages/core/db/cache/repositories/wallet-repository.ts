/**
 * @file cache/repositories/wallet-repository.ts
 * @description Wallet repository using BaseCachedRepository with write-back caching.
 */

import type { RedisClient } from "bun";
import { eq } from "drizzle-orm";

import type { Database } from "../../connection";
import type { Wallet } from "../../tables";
import { wallets } from "../../tables";
import { repositories } from "..";
import { BaseCachedRepository, type RepositoryConfig } from "../base";
import { createPersistenceAdapter } from "../factory";

/**
 * Configuration for WalletRepository
 */
export interface WalletRepositoryConfig extends RepositoryConfig {
  /** Redis client instance */
  redis: RedisClient;
  /** Database instance (optional, uses default if not provided) */
  db?: Database;
  /** Cache TTL in seconds (default: 300 = 5 minutes) */
  ttl?: number;
  /** Enable debug logging */
  debug?: boolean;
}

export class WalletRepository extends BaseCachedRepository<Wallet> {
  constructor(config: WalletRepositoryConfig) {
    // Create persistence adapter using factory
    const persistenceAdapter = createPersistenceAdapter("wallet", config.db);

    // Call base class constructor with options
    super(
      config,
      persistenceAdapter,
      {
        prefix: "wallet:",
        flushIntervalMs: 1000,
        maxBatchSize: 100,
      },
    );
  }

  /**
   * Find wallet by ID using read-through caching
   */
  async findById(id: string): Promise<Wallet | null> {
    return await this.cache.fetch(id, async () => {
      // Using SQL-based query for better type inference in Drizzle 2.0
      const result = await this.db.select().from(wallets).where(eq(wallets.id, id)).limit(1);
      return (result[0] as Wallet) || null;
    });
  }

  /**
   * Save wallet using write-through caching
   */
  async save(wallet: Wallet): Promise<Wallet> {
    // Round credit balance to integer
    wallet.creditBalance = Math.round(Number(wallet.creditBalance));

    // Use write-through caching via base class
    await this.cache.write(wallet.id, wallet);

    // Also maintain user wallet mapping
    if (wallet.userId) {
      await this.cache.set(`user:${wallet.userId}`, wallet.id, this.cache.config.ttl);
    }

    return wallet;
  }

  /**
   * Delete wallet using cache invalidation
   */
  async delete(id: string): Promise<void> {
    await this.cache.invalidate([id]);
  }

  /**
   * Invalidate cache by pattern
   */
  async invalidatePattern(pattern: string): Promise<void> {
    await this.cache.invalidatePattern(pattern);
  }

  /**
   * Find wallet by user ID
   */
  async findByUserId(userId: string): Promise<Wallet> {
    const walletId = await this.cache.get<string>(`user:${userId}`);

    if (walletId) {
      const wallet = await this.cache.get<Wallet>(walletId);
      if (wallet) return wallet;
    }

    // Using SQL-based query for better type inference in Drizzle 2.0
    const wallet = await this.db.query.wallets.findFirst({ where: { userId } });
    if (!wallet) {
      throw new Error(`Wallet not found: ${userId}`);
    }

    // Cache the wallet and user mapping
    await this.cache.set(wallet.id, wallet);
    await this.cache.set(`user:${userId}`, wallet.id, this.cache.config.ttl);

    return wallet;
  }

  /**
   * Update balance for a user
   */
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

  /**
   * Clear wager requirement and unlock bonus
   */
  private async clearWagerAndUnlockBonus(userId: string, bonusAmount: number): Promise<Wallet> {
    const roundedBonusAmount = Math.round(bonusAmount);
    const wallet = await this.findByUserId(userId);

    wallet.creditBalance = Math.round(Number(wallet.creditBalance) + roundedBonusAmount);
    wallet.wagerRequirement = 0;
    wallet.wagerRemaining = 0;
    wallet.updatedAt = new Date();

    return await this.save(wallet);
  }

  /**
   * Check if user has sufficient balance
   */
  async hasSufficientBalance(userId: string, amount: number): Promise<boolean> {
    const roundedAmount = Math.round(amount);
    const wallet = await this.findByUserId(userId);
    if (!wallet) return false;
    return Math.round(Number(wallet.creditBalance)) >= roundedAmount;
  }

  /**
   * Get balance for a user
   */
  async getBalance(userId: string): Promise<number> {
    const wallet = await this.findByUserId(userId);
    if (!wallet) return 0;
    return Math.round(Number(wallet.creditBalance));
  }

  /**
   * Process batch of game results
   */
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

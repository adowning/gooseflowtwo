/**
 * @file cache/repositories/wallet-repository.ts
 * @description Wallet repository using BaseCachedRepository with write-back caching.
 */

import type { RedisClient } from "bun";
import { eq } from "drizzle-orm";

import type { Database } from "../../connection";
import type { Wallet } from "../../tables";
import { wallets } from "../../tables";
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
      const result = await this.db.select().from(wallets).where(eq(wallets.id, id)).limit(1);
      return (result[0] as Wallet | undefined) || null;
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
      const cachedWallet = await this.cache.get<Wallet>(walletId);
      if (cachedWallet) return cachedWallet;
    }

    // Using standard select builder for strict type safety and to avoid Relational API type errors
    const result = await this.db.select().from(wallets).where(eq(wallets.userId, userId)).limit(1);
    const wallet = result[0] as Wallet | undefined;

    if (!wallet) {
      throw new Error(`Wallet not found: ${userId}`);
    }

    // Cache the wallet and user mapping
    await this.cache.set(wallet.id, wallet);
    await this.cache.set(`user:${userId}`, wallet.id, this.cache.config.ttl);

    return wallet;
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
}
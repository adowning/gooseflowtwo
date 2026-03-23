Detailed Implementation Plan for Repository Layer Refactoring
Phase 1: Foundation (Week 1-2) — Create Generic Infrastructure
Step 1.1: Enhance base.ts with Generic Persistence Adapter
File: packages/core/db/repositories/base.ts

import type { RedisClient } from "bun";
import { eq } from "drizzle-orm";
import type { Table } from "drizzle-orm";
import type { Database } from "../connection";
import type { PersistenceAdapter, WriteQueueEntry } from "../../_archive/caching/types";

/**
 * Generic persistence adapter that works with any Drizzle table
 * Replaces 5 nearly identical adapter files
 */
export class GenericPersistenceAdapter<
  T extends { id: string; createdAt?: Date | string; updatedAt?: Date },
  TInsert extends { id: string; createdAt: Date },
> implements PersistenceAdapter
{
  constructor(
    private db: Database,
    private table: Table,
    private toInsert: (entity: T) => TInsert,
    private idPrefix: string = "",
  ) {}

  async flush(entries: WriteQueueEntry[]): Promise<void> {
    // Group by operation for batch efficiency
    const sets = entries.filter((e) => e.operation === "set");
    const deletes = entries.filter((e) => e.operation === "delete");

    await this.db.transaction(async (tx) => {
      for (const entry of sets) {
        await this.persistSet(tx, entry.value as T);
      }
      for (const entry of deletes) {
        await this.persistDelete(tx, entry.key);
      }
    });
  }

  private async persistSet(tx: any, entity: T): Promise<void> {
    const sanitized = this.sanitize(entity);
    const insertData = this.toInsert(sanitized);

    // Use onConflictDoUpdate for upsert behavior
    await tx
      .insert(this.table)
      .values(insertData)
      .onConflictDoUpdate({
        target: this.table.id,
        set: sanitized,
      });
  }

  private sanitize(entity: T): Record<string, unknown> {
    return {
      ...entity,
      createdAt: entity.createdAt ? new Date(entity.createdAt) : new Date(),
      updatedAt: new Date(),
    };
  }

  private async persistDelete(tx: any, key: string): Promise<void> {
    const id = key.startsWith(this.idPrefix) 
      ? key.slice(this.idPrefix.length) 
      : key.replace(/^[a-z_]+:/, "");
    
    await tx.delete(this.table).where(eq(this.table.id as any, id));
  }
}

/**
 * Base configuration interface for all repositories
 */
export interface RepositoryConfig {
  redis: RedisClient;
  db?: Database;
  ttl?: number;
  debug?: boolean;
}

/**
 * Options for configuring cached repositories
 */
export interface CachedRepositoryOptions {
  prefix: string;
  flushIntervalMs?: number;
  maxBatchSize?: number;
}
Step 1.2: Add Base Cached Repository Class
File: packages/core/db/repositories/base.ts (additions)

import { CacheClient } from "../../_archive/caching/cache";
import { shutdownManager } from "./shutdown";

export abstract class BaseCachedRepository<T extends { id: string }> {
  protected cache: CacheClient;
  protected db: Database;

  constructor(
    protected config: RepositoryConfig,
    protected persistenceAdapter: PersistenceAdapter,
    protected options: CachedRepositoryOptions,
  ) {
    this.db = config.db ?? require("../connection").useDatabase();
    
    this.cache = new CacheClient({
      enabled: true,
      redis: config.redis,
      strategy: "write-back",
      ttl: config.ttl ?? 300,
      prefix: options.prefix,
      writeBack: {
        flushIntervalMs: options.flushIntervalMs ?? 1000,
        maxBatchSize: options.maxBatchSize ?? 100,
        persistence: persistenceAdapter,
      },
    });

    // Register for graceful shutdown
    shutdownManager.register(this);
  }

  // Shared lifecycle methods - previously duplicated in every repository
  stop(): void {
    this.cache.shutdown();
  }

  async flush(): Promise<void> {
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

  // Abstract methods - each repository implements its own logic
  abstract findById(id: string): Promise<T | null>;
  abstract save(entity: T): Promise<T>;
  abstract delete(id: string): Promise<void>;

  // Common update pattern with locking
  async update(
    id: string,
    mutator: (entity: T) => T | Promise<T>,
  ): Promise<T | undefined> {
    const current = await this.findById(id);
    if (!current) return undefined;
    
    const updated = await mutator(current);
    return this.save(updated);
  }
}

/**
 * Type for cleanable repository (used by shutdown manager)
 */
export interface CleanableRepository {
  flush(): Promise<void>;
  stop(): void;
}
Phase 2: Migrate Repositories (Week 2-3)
Step 2.1: Create Repository Configuration Factory
File: packages/core/db/repositories/factory.ts (new file)

import type { Database } from "../connection";
import { useDatabase } from "../connection";
import { wallets } from "../schema";
import { users } from "../tables";
import { gameSessions } from "../schema";
import { operators } from "../schema";
import { agentProfiles } from "../tables";
import type { Wallet, WalletDraft } from "../tables";
import type { User, UserDraft } from "../tables";
import type { GameSession, GameSessionDraft } from "../tables";
import type { OperatorWithProducts, OperatorDraft } from "../tables";
import type { AgentProfile } from "../tables";
import { GenericPersistenceAdapter } from "./base";

/**
 * Type-safe entity configurations for persistence adapters
 */
export const entityConfigs = {
  wallet: {
    table: wallets,
    prefix: "wallet:",
    toDraft: (w: Wallet): WalletDraft => ({
      ...w,
      createdAt: w.createdAt ? new Date(w.createdAt) : new Date(),
    }),
  },
  user: {
    table: users,
    prefix: "user:",
    toDraft: (u: User): UserDraft => ({
      ...u,
      createdAt: u.createdAt ? new Date(u.createdAt) : new Date(),
    }),
  },
  gameSession: {
    table: gameSessions,
    prefix: "session:",
    toDraft: (g: GameSession): GameSessionDraft => ({
      ...g,
      createdAt: g.createdAt ? new Date(g.createdAt) : new Date(),
    }),
  },
  operator: {
    table: operators,
    prefix: "operator:",
    toDraft: (o: OperatorWithProducts): OperatorDraft => ({
      ...o,
      createdAt: o.createdAt ? new Date(o.createdAt) : new Date(),
    }),
  },
  agentProfile: {
    table: agentProfiles,
    prefix: "agent_profile:",
    toDraft: (a: AgentProfile): AgentProfile => a,
  },
} as const;

export type EntityType = keyof typeof entityConfigs;

/**
 * Factory function to create a persistence adapter
 */
export function createPersistenceAdapter<T extends EntityType>(
  entityType: T,
  db?: Database,
): GenericPersistenceAdapter<any, any> {
  const config = entityConfigs[entityType];
  return new GenericPersistenceAdapter(
    db ?? useDatabase(),
    config.table,
    config.toDraft,
    config.prefix,
  );
}
Step 2.2: Refactor WalletRepository (Reference Implementation)
File: packages/core/db/repositories/wallet/wallet-repository.ts

/**
 * @file repositories/wallet/wallet-repository.ts
 * @description Refactored WalletRepository using BaseCachedRepository
 */

import type { RedisClient } from "bun";
import { eq } from "drizzle-orm";
import { CacheClient } from "../../_archive/caching/cache";

import { type Database, useDatabase } from "../../connection";
import type { Wallet } from "../../tables";
import { wallets } from "../../tables";
import { repositories } from "..";
import { shutdownManager } from "../shutdown";
import { createPersistenceAdapter } from "../factory";
import type { RepositoryConfig, BaseCachedRepository } from "../base";

// Re-export base class
import { BaseCachedRepository } from "../base";

/**
 * Configuration for WalletRepository
 */
export interface WalletRepositoryConfig extends RepositoryConfig {}

/**
 * Refactored WalletRepository - now uses BaseCachedRepository
 */
export class WalletRepository extends BaseCachedRepository<Wallet> {
  constructor(config: WalletRepositoryConfig) {
    const adapter = createPersistenceAdapter("wallet", config.db);
    
    super(config, adapter, {
      prefix: "wallet:",
      flushIntervalMs: 1000,
      maxBatchSize: 100,
    });
  }

  // --- Entity-specific implementations ---

  async findById(id: string): Promise<Wallet | null> {
    return await this.cache.fetch(id, async () => {
      const [wallet] = await this.db
        .select()
        .from(wallets)
        .where(eq(wallets.id, id))
        .limit(1);
      return wallet ?? null;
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
  }

  // --- Wallet-specific business methods ---

  async findByUserId(userId: string): Promise<Wallet> {
    const walletId = await this.cache.get<string>(`user:${userId}`);

    if (walletId) {
      const wallet = await this.cache.get<Wallet>(walletId);
      if (wallet) return wallet;
    }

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
      throw new Error("Balance must be positive");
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
    const wallet = await this.findByUserId(userId);
    wallet.creditBalance = Math.round(Number(wallet.creditBalance) + Math.round(bonusAmount));
    wallet.wagerRequirement = 0;
    wallet.wagerRemaining = 0;
    wallet.updatedAt = new Date();
    return await this.save(wallet);
  }

  async hasSufficientBalance(userId: string, amount: number): Promise<boolean> {
    const wallet = await this.findByUserId(userId);
    if (!wallet) return false;
    return Math.round(Number(wallet.creditBalance)) >= Math.round(amount);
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
    
    if (currentBalance + netDelta < 0) {
      console.warn(`[WalletRepo] Batch process results in negative balance for ${userId}`);
    }

    wallet.creditBalance = Math.round(currentBalance + netDelta);
    wallet.totalCreditsBet = Math.round(Number(wallet.totalCreditsBet || 0) + totalWager);
    wallet.totalCreditsWon = Math.round(Number(wallet.totalCreditsWon || 0) + totalWin);
    wallet.betCount = Math.round(Number(wallet.betCount || 0) + count);
    wallet.updatedAt = new Date();
    
    return await this.save(wallet);
  }
}
Step 2.3: Migrate Remaining Repositories
Follow the same pattern for:

UserRepository - Extend BaseCachedRepository<User>, implement findById, save, delete
GameSessionRepository - Extend BaseCachedRepository<GameSession>, implement entity methods
OperatorRepository - Extend BaseCachedRepository<OperatorWithProducts>, implement entity methods
AgentProfileRepository - Extend BaseCachedRepository<AgentProfile>, implement entity methods
Phase 3: Simplify Singleton Management (Week 3)
Step 3.1: Create Repository Registry
File: packages/core/db/repositories/registry.ts (new file)

import type { RedisClient } from "bun";
import type { RepositoryConfig, CleanableRepository } from "./base";

/**
 * Registry for managing repository singletons
 */
class RepositoryRegistry {
  private instances = new Map<string, any>();
  private configs = new Map<string, RepositoryConfig>();

  /**
   * Register a repository instance
   */
  register<T>(name: string, instance: T, config?: RepositoryConfig): void {
    this.instances.set(name, instance);
    if (config) {
      this.configs.set(name, config);
    }
  }

  /**
   * Get a registered repository
   */
  get<T>(name: string): T {
    const instance = this.instances.get(name);
    if (!instance) {
      throw new Error(`Repository not registered: ${name}. Call initRepositories() first.`);
    }
    return instance as T;
  }

  /**
   * Check if a repository is registered
   */
  has(name: string): boolean {
    return this.instances.has(name);
  }

  /**
   * Get all registered repository names
   */
  getNames(): string[] {
    return Array.from(this.instances.keys());
  }

  /**
   * Shutdown all registered repositories
   */
  async shutdown(timeoutMs = 10000): Promise<void> {
    const shutdownPromises: Promise<void>[] = [];

    for (const [name, instance] of this.instances) {
      try {
        // Call flush if available
        if (typeof instance.flush === "function") {
          shutdownPromises.push(
            Promise.race([
              instance.flush(),
              new Promise((resolve) => setTimeout(resolve, timeoutMs)),
            ]),
          );
        }
      } catch (error) {
        console.error(`[Registry] Error flushing ${name}:`, error);
      }
    }

    // Wait for all flushes
    await Promise.allSettled(shutdownPromises);

    // Stop all repositories
    for (const [name, instance] of this.instances) {
      try {
        if (typeof instance.stop === "function") {
          instance.stop();
        }
      } catch (error) {
        console.error(`[Registry] Error stopping ${name}:`, error);
      }
    }
  }

  /**
   * Clear all registered instances (useful for testing)
   */
  reset(): void {
    this.instances.clear();
    this.configs.clear();
  }
}

// Global registry instance
export const registry = new RepositoryRegistry();

// Type-safe accessor
export type RepositoryName = "wallet" | "user" | "operator" | "gameSession" | "agentProfile";

export function getRepository<T>(name: RepositoryName): T {
  return registry.get<T>(name);
}
Step 3.2: Refactor index.ts
File: packages/core/db/repositories/index.ts (simplified)

/**
 * @file repositories/index.ts
 * @description Simplified repository layer exports and factory.
 */

import { RedisClient } from "bun";
import { registry, type RepositoryName } from "./registry";
import { createPersistenceAdapter, entityConfigs } from "./factory";
import type { RepositoryConfig, BaseCachedRepository } from "./base";

// Repository classes
import { WalletRepository } from "./wallet/wallet-repository";
import { UserRepository } from "./user/user-repository";
import { OperatorRepository } from "./operator/operator-repository";
import { GameSessionRepository } from "./gameSession/game-session-repository";
import { AgentProfileRepository } from "./agent-profile-repository";

let globalRedis: RedisClient | null = null;

export function initRedis(url: string): RedisClient {
  if (!globalRedis) {
    console.log("Initializing Redis client with URL:", url);
    globalRedis = new RedisClient(url);
  }
  return globalRedis;
}

export function getRedis(): RedisClient {
  if (!globalRedis) {
    throw new Error("Redis not initialized. Call initRedis() first.");
  }
  return globalRedis;
}

export async function closeRedis(): Promise<void> {
  if (globalRedis) {
    globalRedis.close();
    globalRedis = null;
  }
}

/**
 * Initialize all repositories with shared configuration
 */
export function initRepositories(config?: {
  redisUrl: string;
  ttl?: number;
  debug?: boolean;
}): void {
  const baseConfig: RepositoryConfig = {
    redis: initRedis(config?.redisUrl || "redis://localhost:6379"),
    ttl: config?.ttl ?? 300,
    debug: config?.debug,
  };

  // Register repositories in dependency order
  // Note: UserRepository may need WalletRepository, handle this case
  
  registry.register("wallet", new WalletRepository(baseConfig), baseConfig);
  registry.register("operator", new OperatorRepository(baseConfig), baseConfig);
  registry.register("gameSession", new GameSessionRepository(baseConfig), baseConfig);
  
  // UserRepository depends on WalletRepository
  registry.register(
    "user", 
    new UserRepository({
      ...baseConfig,
      walletRepository: registry.get<WalletRepository>("wallet"),
    }), 
    baseConfig
  );
  
  registry.register("agentProfile", new AgentProfileRepository(baseConfig), baseConfig);
}

/**
 * Type-safe repository access via proxy
 */
export const repositories = new Proxy({} as Record<RepositoryName, any>, {
  get(_, name: string) {
    if (!registry.has(name)) {
      throw new Error(`Repository not initialized: ${name}. Call initRepositories() first.`);
    }
    return registry.get(name);
  },
});

// Re-export for backward compatibility
export { registry };

// Shutdown helper
export async function shutdownRepositories(): Promise<void> {
  await registry.shutdown();
}
Phase 4: Type Safety Improvements (Week 4)
Step 4.1: Fix Type Assertions
Replace unsafe patterns across all repositories:

// BEFORE (unsafe):
const result = await db.select().from(table).where(eq(table.id, id));
return (result[0] as Entity) || null;

// AFTER (type-safe):
const [entity] = await db.select().from(table).where(eq(table.id, id));
return entity ?? null;

// OR use query builder properly:
const entity = await db.query.table.findFirst({ where: { id } });
return entity ?? null;
Step 4.2: Add Strict Type Guards
// packages/core/db/repositories/utils.ts
export function assertDefined<T>(value: T | null | undefined, message = "Value not found"): asserts value is T {
  if (value === null || value === undefined) {
    throw new Error(message);
  }
}

export function ensurePositive(value: number, fieldName: string): number {
  if (value < 0) {
    throw new Error(`${fieldName} must be positive`);
  }
  return value;
}
Phase 5: Cleanup & Testing (Week 5)
Step 5.1: Remove Old Files (After Migration)
Once all repositories are migrated:

Delete individual persistence adapter files:

wallet/wallet-persistence.ts
user/user-persistence.ts
operator/operator-persistence.ts
gameSession/game-session-persistence.ts
AgentProfile already inline
Remove index.ts files in subdirectories (no longer needed)

Step 5.2: Update Exports
Final packages/core/db/repositories/index.ts exports:

// Core exports
export { BaseCachedRepository, GenericPersistenceAdapter } from "./base";
export { createPersistenceAdapter, entityConfigs } from "./factory";
export { registry, getRepository, initRepositories, shutdownRepositories } from "./registry";
export { repositories } from "./index";

// Repository classes (for direct instantiation if needed)
export { WalletRepository } from "./wallet/wallet-repository";
export { UserRepository } from "./user/user-repository";
export { OperatorRepository } from "./operator/operator-repository";
export { GameSessionRepository } from "./gameSession/game-session-repository";
export { AgentProfileRepository } from "./agent-profile-repository";

// Types
export type { RepositoryConfig, CachedRepositoryOptions } from "./base";
export type { WalletRepositoryConfig } from "./wallet/wallet-repository";
export type { UserRepositoryConfig } from "./user/user-repository";
// etc.
Implementation Checklist
Phase	Step	Task	Files to Create/Modify
1	1.1	Enhance base.ts with GenericPersistenceAdapter	base.ts
1	1.2	Add BaseCachedRepository class	base.ts
2	2.1	Create factory.ts	factory.ts (new)
2	2.2	Refactor WalletRepository	wallet/wallet-repository.ts
2	2.3	Refactor UserRepository	user/user-repository.ts
2	2.4	Refactor OperatorRepository	operator/operator-repository.ts
2	2.5	Refactor GameSessionRepository	gameSession/game-session-repository.ts
2	2.6	Refactor AgentProfileRepository	agent-profile-repository.ts
3	3.1	Create registry.ts	registry.ts (new)
3	3.2	Simplify index.ts	index.ts
4	4.1	Fix type assertions	All repository files
4	4.2	Add type utilities	utils.ts (new)
5	5.1	Remove old adapter files	Delete 4 persistence files
5	5.2	Finalize exports	index.ts
Risk Mitigation
Backup First: Run git stash or create backup branch before starting
Incremental Migration: Migrate one repository at a time, verify tests pass
Backward Compatibility: Keep old exports working during transition
Run Tests: Execute bun test after each repository migration
Type Check: Run bun run typecheck before committing
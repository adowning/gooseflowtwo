/**
 * @file cache/repositories/user-repository.ts
 * @description User repository using BaseCachedRepository with write-back caching.
 */

import type { RedisClient } from "bun";
import { eq } from "drizzle-orm";

import type { Database } from "../../connection";
import type { User, UserWithWallet } from "../../tables";
import { users } from "../../tables";
import { BaseCachedRepository, type RepositoryConfig } from "../base";
import { createPersistenceAdapter } from "../factory";
import type { WalletRepository } from "./wallet-repository";

/**
 * Configuration for UserRepository
 */
export interface UserRepositoryConfig extends RepositoryConfig {
  /** Redis client instance */
  redis: RedisClient;
  /** Database instance (optional, uses default if not provided) */
  db?: Database;
  /** Cache TTL in seconds (default: 300 = 5 minutes) */
  ttl?: number;
  /** Enable debug logging */
  debug?: boolean;
  /** Optional: inject WalletRepository to enable findWithWallet() */
  walletRepository?: WalletRepository;
}

export class UserRepository extends BaseCachedRepository<User> {
  private walletRepository?: WalletRepository;

  constructor(config: UserRepositoryConfig) {
    // Create persistence adapter using factory
    const persistenceAdapter = createPersistenceAdapter("user", config.db);

    // Call base class constructor with options
    super(
      config,
      persistenceAdapter,
      {
        prefix: "user:",
        flushIntervalMs: 1000,
        maxBatchSize: 100,
      },
    );

    this.walletRepository = config.walletRepository;
  }

  /**
   * Find user by ID using read-through caching
   */
  async findById(id: string): Promise<User | null> {
    return await this.cache.fetch(id, async () => {
      console.log("cache missed user");
      const result = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
      return (result[0] as User) || null;
    });
  }

  /**
   * Save user using write-through caching
   */
  async save(user: User): Promise<User> {
    user.xp = Number(user.xp);
    user.vipLevel = Number(user.vipLevel);

    // Use write-through caching via base class
    await this.cache.write(user.id, user);

    // Also maintain username and email index caches
    if (user.username) {
      await this.cache.set(`username:${user.username}`, user, this.cache.config.ttl);
    }

    if (user.email) {
      await this.cache.set(`email:${user.email}`, user, this.cache.config.ttl);
    }

    return user;
  }

  /**
   * Delete user using cache invalidation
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
   * Invalidate specific cache entry by ID
   */
  async invalidateCache(id: string): Promise<void> {
    await this.cache.invalidate([id]);
  }

  /**
   * Fetches a user and their wallet in a single call.
   * Both lookups run concurrently against the cache (usually two Redis GETs).
   */
  async findWithWallet(userId: string): Promise<UserWithWallet> {
    if (!this.walletRepository) {
      throw new Error(
        "UserRepository.findWithWallet() requires walletRepository to be injected via config.",
      );
    }

    const [user, activeWallet] = await Promise.all([
      this.findById(userId),
      this.walletRepository.findByUserId(userId),
    ]);

    if (!user) {
      throw new Error(`User not found: ${userId}`);
    }

    return { ...user, activeWallet };
  }

  /**
   * Find user by username
   */
  async findByUsername(username: string): Promise<User | null> {
    const cached = await this.cache.get<User>(`username:${username}`);
    if (cached) return cached;

    const result = await this.db.select().from(users).where(eq(users.username, username)).limit(1);
    const user = result[0] as User | undefined;

    if (user) {
      await this.cache.set(user.id, user);
      await this.cache.set(`username:${username}`, user, this.cache.config.ttl);
    }

    return user || null;
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<User | null> {
    const cached = await this.cache.get<User>(`email:${email}`);
    if (cached) return cached;

    const result = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    const user = result[0] as User | undefined;

    if (user) {
      await this.cache.set(user.id, user);
      await this.cache.set(`email:${email}`, user, this.cache.config.ttl);
    }

    return user || null;
  }

  /**
   * Find user by telegram ID
   */
  async findByTelegramId(telegramId: string): Promise<User | null> {
    // Use raw SQL to query telegramId column that may not be in the table type definition
    const result = await this.db
      .select()
      .from(users)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .where(eq((users as any).telegramId, telegramId))
      .limit(1);
    const user = result[0] as User | undefined;
    return user || null;
  }

  /**
   * Set online status for user
   */
  async setOnlineStatus(userId: string, isOnline: boolean): Promise<User> {
    return (
      (await this.update(userId, (user) => {
        user.status = isOnline ? "ONLINE" : "OFFLINE";
        if (isOnline) user.lastActivity = new Date();
        user.updatedAt = new Date();
        return user;
      })) ??
      (() => {
        throw new Error(`User not found: ${userId}`);
      })()
    );
  }

  /**
   * Update user activity timestamp
   */
  async updateActivity(userId: string): Promise<User> {
    return (
      (await this.update(userId, (user) => {
        user.lastActivity = new Date();
        user.updatedAt = new Date();
        return user;
      })) ??
      (() => {
        throw new Error(`User not found: ${userId}`);
      })()
    );
  }

  /**
   * Add XP to user
   */
  async addXp(userId: string, amount: number): Promise<User> {
    return (
      (await this.update(userId, (user) => {
        user.xp = Number(user.xp) + amount;
        user.updatedAt = new Date();
        return user;
      })) ??
      (() => {
        throw new Error(`User not found: ${userId}`);
      })()
    );
  }

  /**
   * Update user's VIP level
   */
  async updateVipLevel(userId: string, level: number): Promise<User> {
    return (
      (await this.update(userId, (user) => {
        user.vipLevel = level;
        user.updatedAt = new Date();
        return user;
      })) ??
      (() => {
        throw new Error(`User not found: ${userId}`);
      })()
    );
  }

  /**
   * Update user status
   */
  async updateStatus(
    userId: string,
    status: "ONLINE" | "OFFLINE" | "AWAY" | "BUSY",
  ): Promise<User> {
    return (
      (await this.update(userId, (user) => {
        user.status = status;
        user.updatedAt = new Date();
        return user;
      })) ??
      (() => {
        throw new Error(`User not found: ${userId}`);
      })()
    );
  }

  /**
   * Set active operator for user
   */
  async setActiveOperator(userId: string, operatorId: string): Promise<User> {
    return (
      (await this.update(userId, (user) => {
        user.activeOperatorId = operatorId;
        user.updatedAt = new Date();
        return user;
      })) ??
      (() => {
        throw new Error(`User not found: ${userId}`);
      })()
    );
  }

  /**
   * Set active game session for user
   */
  async setActiveGameSession(userId: string, sessionId: string | null): Promise<User> {
    return (
      (await this.update(userId, (user) => {
        user.activeGameSessionId = sessionId;
        user.updatedAt = new Date();
        return user;
      })) ??
      (() => {
        throw new Error(`User not found: ${userId}`);
      })()
    );
  }

  /**
   * Update user profile
   */
  async updateProfile(
    userId: string,
    updates: Partial<
      Pick<User, "name" | "surname" | "avatar" | "gender" | "age" | "location" | "caption">
    >,
  ): Promise<User> {
    return (
      (await this.update(userId, (user) => {
        Object.assign(user, updates);
        user.updatedAt = new Date();
        return user;
      })) ??
      (() => {
        throw new Error(`User not found: ${userId}`);
      })()
    );
  }

  /**
   * Check if user exists
   */
  async exists(userId: string): Promise<boolean> {
    const user = await this.findById(userId);
    return user !== null;
  }

  /**
   * Check if username is available
   */
  async isUsernameAvailable(username: string): Promise<boolean> {
    const user = await this.findByUsername(username);
    return user === null;
  }

  /**
   * Check if email is available
   */
  async isEmailAvailable(email: string): Promise<boolean> {
    const user = await this.findByEmail(email);
    return user === null;
  }
}

// packages/core/db/repositories/user/user-repository.ts - CORRECTED VERSION

/**
 * @file repositories/user/user-repository.ts
 * @description User repository using CacheClient with write-back caching.
 */

import type { RedisClient } from "bun";
import { eq } from "drizzle-orm";
import { CacheClient } from "../../_archive/caching/cache";
import { type Database, useDatabase } from "../../connection";
import type { User, UserWithWallet } from "../../tables";
import { users } from "../../tables";
import { CachedRepository } from "../base";
import { shutdownManager } from "../shutdown";
import type { WalletRepository } from "../wallet/wallet-repository";
import { UserPersistenceAdapter } from "./user-persistence";

export interface UserRepositoryConfig {
  redis: RedisClient;
  db?: Database;
  ttl?: number;
  debug?: boolean;
  /** Optional: inject WalletRepository to enable findWithWallet() */
  walletRepository?: WalletRepository;
}

// Internal type for cleanable repository
interface CleanableRepository {
  flush(): Promise<void>;
  stop(): void;
}

export class UserRepository extends CachedRepository<User> {
  private cache: CacheClient;
  private db: Database;
  private walletRepository?: WalletRepository;

  constructor(config: UserRepositoryConfig) {
    super();
    this.db = config.db || useDatabase();

    this.cache = new CacheClient({
      enabled: true,
      redis: config.redis, // Pass injected Redis client directly
      strategy: "write-back",
      ttl: config.ttl || 300,
      prefix: "user:",
      writeBack: {
        flushIntervalMs: 1000,
        maxBatchSize: 100,
        persistence: new UserPersistenceAdapter(this.db),
      },
    });

    this.walletRepository = config.walletRepository;

    // Use type assertion only for the specific interface needed
    shutdownManager.register(this as unknown as CleanableRepository);
  }

  stop(): void {
    this.cache.shutdown();
  }

  async flush(): Promise<void> {
    // Only flush the write queue, don't close Redis connection
    // This allows multiple repositories to flush sequentially
    const writeQueue = this.cache.getWriteQueue();
    if (writeQueue) {
      await writeQueue.flush();
    }
  }

  // ... rest of the methods remain the same
  async getStats() {
    return await this.cache.getStats();
  }

  async findById(id: string): Promise<User | null> {
    return await this.cache.fetch(id, async () => {
      console.log("cache missed user");
      const result = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
      return (result[0] as User) || null;
    });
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

  async save(user: User): Promise<User> {
    user.xp = Number(user.xp);
    user.vipLevel = Number(user.vipLevel);
    await this.cache.write(user.id, user);

    if (user.username) {
      await this.cache.set(`username:${user.username}`, user, this.cache.config.ttl);
    }

    if (user.email) {
      await this.cache.set(`email:${user.email}`, user, this.cache.config.ttl);
    }

    return user;
  }

  async delete(id: string): Promise<void> {
    await this.cache.invalidate([id]);
  }

  async invalidateCache(id: string): Promise<void> {
    await this.cache.invalidate([id]);
  }

  async invalidatePattern(pattern: string): Promise<void> {
    await this.cache.invalidatePattern(pattern);
  }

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

  async exists(userId: string): Promise<boolean> {
    const user = await this.findById(userId);
    return user !== null;
  }

  async isUsernameAvailable(username: string): Promise<boolean> {
    const user = await this.findByUsername(username);
    return user === null;
  }

  async isEmailAvailable(email: string): Promise<boolean> {
    const user = await this.findByEmail(email);
    return user === null;
  }
}

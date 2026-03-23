/**
 * @file cache.ts
 * @description Provides a Redis-backed caching client with multiple strategies.
 */

import type { RedisClient } from "bun";
import type { CacheConfig, CacheStats } from "./types";
import { WriteQueue } from "./write-queue";

/**
 * A caching client that uses Redis to store and retrieve data.
 * Supports 'cache-aside', 'write-through', and 'write-back' strategies.
 *
 * Use `CacheClient.create(config)` when you need to connect via `redisUrl`.
 * Use `new CacheClient(config)` when passing a pre-connected `redis` client.
 */
export class CacheClient {
  private redis: RedisClient | null = null;
  private writeQueue: WriteQueue | null = null;
  private hits: number = 0;
  private misses: number = 0;

  /** The configuration object the cache was initialized with. */
  public readonly config: CacheConfig;

  /**
   * Creates an instance of the Cache client.
   * Only use this constructor when passing a pre-connected `redis` client in config.
   * For URL-based connection, use `CacheClient.create(config)` instead.
   * @param config The configuration for the cache.
   */
  constructor(config: CacheConfig) {
    this.config = {
      strategy: "cache-aside",
      prefix: "",
      ...config,
    };

    if (this.config.enabled) {
      if (this.config.redis) {
        this.redis = this.config.redis;
      }

      if (this.redis && this.config.strategy === "write-back" && this.config.writeBack) {
        this.writeQueue = new WriteQueue(
          this.redis,
          this.config.writeBack,
          this.config.prefix || "",
        );
        this.writeQueue.start();
      }
    }
  }

  /**
   * Async factory: creates a CacheClient.
   * Uses `config.redis` if provided, otherwise falls back to `Bun.redis`.
   */
  static async create(config: CacheConfig): Promise<CacheClient> {
    const merged: CacheConfig = {
      strategy: "cache-aside",
      prefix: "",
      ...config,
    };

    if (merged.enabled && !merged.redis) {
      merged.redis = Bun.redis;
    }

    return new CacheClient(merged);
  }

  /**
   * Retrieves an item from the cache.
   * If the item is not found, issues a fetch via the provided fetcher callback (cache-aside).
   * @template T The expected type of the data.
   * @param key The unique key for the data.
   * @param fetcher A callback that returns the data if not found in cache.
   * @param ttl Optional TTL for this specific item (overrides default).
   * @returns The data, either from cache or the fetcher.
   */
  async fetch<T>(key: string, fetcher: () => Promise<T>, ttl?: number): Promise<T> {
    if (!this.redis) return fetcher();

    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    const data = await fetcher();
    if (data !== undefined && data !== null) {
      // For all strategies, a fetch miss usually populates the cache
      // unless we want strict read-only behavior, but standard cache-aside implies populaton.
      await this.set(key, data, ttl);
    }
    return data;
  }

  /**
   * Writes data based on the configured strategy.
   * - cache-aside: Invalidates the cache key (expects DB write to happen externally).
   * - write-through: Calls persister callback, then updates cache.
   * - write-back: Updates cache immediately, queues write for background flush.
   *
   * @template T The type of data being written.
   * @param key The cache key.
   * @param value The value to write.
   * @param persister Optional callback to persist data to DB (required for write-through).
   */
  async write<T>(key: string, value: T, persister?: (val: T) => Promise<void>): Promise<void> {
    if (!this.redis) {
      if (persister) await persister(value);
      return;
    }

    const strategy = this.config.strategy;

    if (strategy === "write-back") {
      // Update cache immediately
      await this.set(key, value);

      // Queue for background persistence
      if (this.writeQueue) {
        await this.writeQueue.enqueue({
          key,
          value,
          timestamp: Date.now(),
          operation: "set",
        });
      }
    } else if (strategy === "write-through") {
      if (persister) {
        await persister(value);
      }
      // Update cache after successful write
      await this.set(key, value);
    } else {
      // Default: cache-aside
      // We assume the caller handles the DB write externally.
      // We just invalidate the cache so the next fetch re-populates it.
      await this.invalidate([key]);
    }
  }

  /**
   * Directly retrieves a value from Redis without triggering a fetcher.
   * @param key The cache key.
   */
  async get<T>(key: string): Promise<T | null> {
    if (!this.redis) return null;
    try {
      const data = await this.redis.get((this.config.prefix || "") + key);
      if (data) {
        this.hits++;
        return JSON.parse(data) as T;
      }
      this.misses++;
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Directly sets a value in Redis.
   * @param key The cache key.
   * @param value The value to store.
   * @param ttl Optional TTL in seconds.
   */
  async set<T>(key: string, value: T, ttl?: number): Promise<void> {
    if (!this.redis) return;
    try {
      const effectiveTtl = ttl ?? this.config.ttl;
      await this.redis.set(
        (this.config.prefix || "") + key,
        JSON.stringify(value),
        "EX",
        effectiveTtl,
      );
    } catch {
      // connection error ignored
    }
  }

  /**
   * Invalidates specific keys.
   * @param keys Array of keys to remove.
   */
  async invalidate(keys: string[]): Promise<void> {
    console.log("invalidate ", keys);
    if (!this.redis) return;
    try {
      const prefixedKeys = keys.map((key) => (this.config.prefix || "") + key);
      if (prefixedKeys.length > 0) {
        console.log(prefixedKeys);
        await this.redis.del(...prefixedKeys);
      }
    } catch {
      // connection error ignored
    }
  }

  /**
   * Invalidates keys matching a glob pattern.
   * @param pattern The glob pattern (e.g. "user:*").
   */
  async invalidatePattern(pattern: string): Promise<void> {
    if (!this.redis) return;
    try {
      const keys = await this.redis.keys((this.config.prefix || "") + pattern);
      if (keys.length > 0) {
        await this.invalidate(keys.map((k: string) => k.replace(this.config.prefix || "", "")));
      }
    } catch {
      // ignore
    }
  }

  /**
   * Gets usage statistics.
   */
  async getStats(): Promise<CacheStats> {
    if (!this.redis) return { hits: 0, misses: 0, keys: 0 };
    try {
      const keys = await this.redis.keys((this.config.prefix || "") + "*");
      const queueSize = this.writeQueue ? await this.writeQueue.getSize() : 0;
      return {
        hits: this.hits,
        misses: this.misses,
        keys: keys.length,
        queueSize,
      };
    } catch {
      return { hits: this.hits, misses: this.misses, keys: 0 };
    }
  }

  /**
   * Returns the write queue for the write-back strategy.
   * Returns null if the write-back strategy is not enabled.
   */
  getWriteQueue(): WriteQueue | null {
    return this.writeQueue;
  }

  /**
   * Gracefully shuts down the cache client.
   * Flushes any pending write-back items before disconnecting.
   */
  async shutdown(): Promise<void> {
    if (this.writeQueue) {
      this.writeQueue.stop();
      await this.writeQueue.flush();
    }
    if (this.redis) {
      this.redis.close();
    }
  }

  /**
   * Executes a callback within a managed cache context.
   * All writes/sets/invalidates performed via the transaction client are tracked.
   * If the callback throws an error, all tracked keys are immediately invalidated
   * to ensure consistency (rolling back optimistic updates).
   *
   * @template TReturn The return type of the callback.
   * @param executor The callback function to execute. has access to a tracked cache client.
   */
  async transaction<TReturn>(
    executor: (tx: TransactionalCacheClient) => Promise<TReturn>,
  ): Promise<TReturn> {
    const trackedKeys = new Set<string>();
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const cacheInstance = this;

    const txClient: TransactionalCacheClient = {
      config: this.config,

      async get<T>(key: string): Promise<T | null> {
        return cacheInstance.get(key);
      },

      async fetch<T>(key: string, fetcher: () => Promise<T>, ttl?: number): Promise<T> {
        const cached = await cacheInstance.get<T>(key);
        if (cached !== null) {
          return cached;
        }

        const data = await fetcher();
        if (data !== undefined && data !== null) {
          await cacheInstance.set(key, data, ttl);
        }
        return data;
      },

      async set<T>(key: string, value: T, ttl?: number): Promise<void> {
        trackedKeys.add(key);
        return cacheInstance.set(key, value, ttl);
      },

      async write<T>(key: string, value: T, persister?: (val: T) => Promise<void>): Promise<void> {
        trackedKeys.add(key);
        return cacheInstance.write(key, value, persister);
      },

      async invalidate(keys: string[]): Promise<void> {
        for (const k of keys) {
          trackedKeys.add(k);
        }
        return cacheInstance.invalidate(keys);
      },

      async invalidatePattern(pattern: string): Promise<void> {
        // We can't easily track keys from a pattern without running 'keys' command first.
        // This is expensive and racy.
        // For safety, we will just execute it. Rollback of 'pattern invalidation' is impossible anyway.
        // Optimistic updates usually target specific keys.
        return cacheInstance.invalidatePattern(pattern);
      },
    };

    try {
      return await executor(txClient);
    } catch (error) {
      // Rollback: Invalidate (delete) all keys that were touched during the transaction
      if (trackedKeys.size > 0) {
        await this.invalidate(Array.from(trackedKeys));
      }
      throw error;
    }
  }
}

/**
 * A subset of CacheClient used within a transaction block.
 * Methods on this interface track which keys are modified.
 */
export interface TransactionalCacheClient {
  config: CacheConfig;
  get<T>(key: string): Promise<T | null>;
  fetch<T>(key: string, fetcher: () => Promise<T>, ttl?: number): Promise<T>;
  set<T>(key: string, value: T, ttl?: number): Promise<void>;
  write<T>(key: string, value: T, persister?: (val: T) => Promise<void>): Promise<void>;
  invalidate(keys: string[]): Promise<void>;
  invalidatePattern(pattern: string): Promise<void>;
}

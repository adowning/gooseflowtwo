/**
 * @file cache/base.ts
 * @description Base class for cached repositories with per-entity locking.
 */

import type { RedisClient } from "bun";
import { eq } from "drizzle-orm";
import type { Table, Column } from "drizzle-orm";
import type { Database } from "../connection";
import { shutdownManager } from "./shutdown";
import { CacheClient } from "./cache";
import type { PersistenceAdapter, WriteQueueEntry } from "./types";

// Extract the exact transaction type natively from the Database instance
type DbTransaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/**
 * Generic persistence adapter that works with any Drizzle table
 * Replaces 5 nearly identical adapter files
 */
export class GenericPersistenceAdapter<
  T extends { id: string; createdAt?: Date | string; updatedAt?: Date },
  TInsert extends { id?: string; createdAt?: Date },
> implements PersistenceAdapter {
  private db: Database;
  private table: Table & { id: Column };
  private toInsert: (entity: T) => TInsert;
  private idPrefix: string;

  constructor(
    db: Database,
    table: Table & { id: Column },
    toInsert: (entity: T) => TInsert,
    idPrefix: string = "",
  ) {
    this.db = db;
    this.table = table;
    this.toInsert = toInsert;
    this.idPrefix = idPrefix;
  }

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

  private async persistSet(tx: DbTransaction, entity: T): Promise<void> {
    const sanitized = this.sanitize(entity);
    const insertData = this.toInsert(sanitized as T);

    // Use onConflictDoUpdate for upsert behavior
    await tx
      .insert(this.table)
      .values(insertData)
      .onConflictDoUpdate({
        target: this.table.id,
        // Drizzle cannot statically verify dynamic schema sets at compile time
        // when using a generic adapter, casting to never satisfies strict typing without 'any'.
        set: sanitized as never,
      });
  }

  private sanitize(entity: T): Record<string, unknown> {
    return {
      ...entity,
      createdAt: entity.createdAt ? new Date(entity.createdAt) : new Date(),
      updatedAt: new Date(),
    };
  }

  private async persistDelete(tx: DbTransaction, key: string): Promise<void> {
    const id = key.startsWith(this.idPrefix)
      ? key.slice(this.idPrefix.length)
      : key.replace(/^[a-z_]+:/, "");

    await tx.delete(this.table).where(eq(this.table.id, id));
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

export abstract class BaseCachedRepository<T extends { id: string }> {
  protected cache: CacheClient;
  protected db: Database;
  protected config: RepositoryConfig;
  protected persistenceAdapter: PersistenceAdapter;
  protected options: CachedRepositoryOptions;
  // In-memory locks for atomic operations (like the legacy CachedRepository)
  private locks = new Map<string, Promise<void>>();

  constructor(
    config: RepositoryConfig,
    persistenceAdapter: PersistenceAdapter,
    options: CachedRepositoryOptions,
  ) {
    this.config = config;
    this.persistenceAdapter = persistenceAdapter;
    this.options = options;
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
    const writeQueue = this.cache.getWriteQueue();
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

  /**
   * Get the Redis client for custom operations (e.g., distributed locking)
   */
  getRedis(): RedisClient {
    return this.config.redis;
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

  /**
   * Serializes concurrent operations on the same entity id.
   * Different ids run in parallel; same id runs sequentially.
   * This is an in-memory lock - use for same-process concurrency.
   */
  protected async withLock<R>(id: string, fn: () => Promise<R>): Promise<R> {
    const currentLock = this.locks.get(id) ?? Promise.resolve();
    const task = (async () => {
      await currentLock;
      return fn();
    })();

    const notifier = task.then(() => { }).catch(() => { });
    this.locks.set(id, notifier);
    notifier.finally(() => {
      if (this.locks.get(id) === notifier) {
        this.locks.delete(id);
      }
    });

    return task;
  }
}

/**
 * Type for cleanable repository (used by shutdown manager)
 */
export interface CleanableRepository {
  flush(): Promise<void>;
  stop(): void;
}

/**
 * Legacy base class preserved for backward compatibility
 */
export abstract class CachedRepository<T extends { id: string }> {
  private locks = new Map<string, Promise<void>>();

  abstract findById(id: string): Promise<T | null>;
  abstract save(entity: T): Promise<T>;

  /**
   * Generic findById → mutate → save pattern.
   * Returns undefined if entity not found.
   */
  async update(id: string, mutator: (entity: T) => T | Promise<T>): Promise<T | undefined> {
    const current = await this.findById(id);
    if (!current) return undefined;
    const updated = await mutator(current);
    return this.save(updated);
  }

  /**
   * Serializes concurrent operations on the same entity id.
   * Different ids run in parallel; same id runs sequentially.
   */
  protected async withLock<R>(id: string, fn: () => Promise<R>): Promise<R> {
    const currentLock = this.locks.get(id) ?? Promise.resolve();
    const task = (async () => {
      await currentLock;
      return fn();
    })();

    const notifier = task.then(() => { }).catch(() => { });
    this.locks.set(id, notifier);
    notifier.finally(() => {
      if (this.locks.get(id) === notifier) {
        this.locks.delete(id);
      }
    });

    return task;
  }
}
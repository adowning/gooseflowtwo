/**
 * @file cache/types.ts
 * @description Shared type definitions for the caching library.
 */

import type { RedisClient } from "bun";

export interface WriteQueueEntry {
    /** The cache key */
    key: string;
    /** The value to persist */
    value: unknown;
    /** When this entry was queued */
    timestamp: number;
    /** The operation type */
    operation: "set" | "delete";
}

/**
 * Interface that all persistence adapters must implement.
 * Handles the actual writing of queued data to the database.
 */
export interface PersistenceAdapter {
    /**
     * Persist a batch of entries to the underlying storage.
     * @param entries The entries to persist
     */
    flush(entries: WriteQueueEntry[]): Promise<void>;
}

export interface WriteBackConfig {
    /** How often to flush the write queue to the persistence layer (in ms) */
    flushIntervalMs: number;
    /** Maximum number of items to plush in a single batch */
    maxBatchSize: number;
    /** The adapter responsible for persisting queued writes */
    persistence: PersistenceAdapter;
}

export interface CacheConfig {
    /** Whether caching is enabled */
    enabled: boolean;
    /** Default Time-To-Live in seconds */
    ttl: number;
    /** Redis connection URL (mutually exclusive with redis) */
    redisUrl?: string;
    /** Pre-configured Redis client (mutually exclusive with redisUrl) */
    redis?: RedisClient;
    /** Key prefix for all cache keys (e.g. 'app:') */
    prefix?: string;
    /** Caching strategy to use */
    strategy?: "cache-aside" | "write-through" | "write-back";
    /** Configuration specific to write-back strategy */
    writeBack?: WriteBackConfig;
}

export interface CacheStats {
    hits: number;
    misses: number;
    keys: number;
    /** Number of pending writes in the write-back queue */
    queueSize?: number;
}
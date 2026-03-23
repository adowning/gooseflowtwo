/**
 * @file write-queue.ts
 * @description Manages the Redis-based write queue for the write-back strategy.
 */

import type { RedisClient } from "bun";
import type { WriteBackConfig, WriteQueueEntry } from "./types";

export class WriteQueue {
  private redis: RedisClient;
  private config: WriteBackConfig;
  private prefix: string;
  private timer: Timer | null = null;
  private isFlushing = false;

  constructor(redis: RedisClient, config: WriteBackConfig, prefix: string) {
    this.redis = redis;
    this.config = config;
    this.prefix = prefix;
  }

  /**
   * Adds an entry to the write queue.
   * @param entry The entry to enqueue
   */
  async enqueue(entry: WriteQueueEntry): Promise<void> {
    const key = `${this.prefix}write-queue`;
    await this.redis.rpush(key, JSON.stringify(entry));
  }

  /**
   * Starts the background flushing worker.
   */
  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => this.flush(), this.config.flushIntervalMs);
  }

  /**
   * Stops the background flushing worker.
   */
  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /**
   * Manually triggers a flush of the queue.
   * Drains up to `maxBatchSize` items and persists them.
   */
  async flush(): Promise<void> {
    if (this.isFlushing) {
      return;
    }
    this.isFlushing = true;

    const key = `${this.prefix}write-queue`;

    try {
      // Retrieve batch from the head of the queue
      // range is inclusive, so 0 to N-1 gets N items
      const batchSize = this.config.maxBatchSize;
      const items = await this.redis.lrange(key, 0, batchSize - 1);

      if (items.length === 0) {
        this.isFlushing = false;
        return;
      }

      const entries: WriteQueueEntry[] = items
        .map((item) => {
          try {
            return JSON.parse(item);
          } catch {
            return null;
          }
        })
        .filter((e): e is WriteQueueEntry => e !== null);

      // Persist the batch
      if (entries.length > 0) {
        await this.config.persistence.flush(entries);
      }

      // Remove processed items from the queue
      // ltrim keeps the range specified, so we want to keep from batchSize onwards
      // If we processed N items, we want to keep indices N to end (-1)
      await this.redis.ltrim(key, items.length, -1);
    } catch (error) {
      console.error("[WriteQueue] Failed to flush write queue:", error);
      // In a real system, you might want dead-letter queue logic here
    } finally {
      this.isFlushing = false;
    }
  }

  /**
   * Gets the current size of the write queue.
   */
  async getSize(): Promise<number> {
    return await this.redis.llen(`${this.prefix}write-queue`);
  }
}

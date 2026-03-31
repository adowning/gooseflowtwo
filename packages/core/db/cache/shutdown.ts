/**
 * @file cache/shutdown.ts
 * @description Graceful shutdown manager for repositories.
 */

import { closeRedis } from "./index";

/**
 * Interface for components that need cleanup
 */
export interface Cleanable {
  flush(timeoutMs?: number): Promise<void>;
  stop(): void;
}

/**
 * Shutdown Manager
 *
 * Handles graceful shutdown of all registered repositories:
 * - Stops accepting new writes
 * - Waits for in-flight writes to complete
 * - Closes Redis and DB connections
 *
 * Usage:
 * ```typescript
 * const shutdownManager = new ShutdownManager();
 * shutdownManager.register(walletRepository);
 * shutdownManager.register(userRepository);
 *
 * process.on('SIGTERM', () => shutdownManager.shutdown());
 * process.on('SIGINT', () => shutdownManager.shutdown());
 * ```
 */
export class ShutdownManager {
  private repositories: Cleanable[] = [];
  private isShuttingDown = false;
  private flushTimeoutMs: number = 10000;

  /**
   * Register a repository for shutdown management
   */
  register(repository: Cleanable): void {
    this.repositories.push(repository);
  }

  /**
   * Set the flush timeout (default: 10 seconds)
   */
  setFlushTimeout(timeoutMs: number): void {
    this.flushTimeoutMs = timeoutMs;
  }

  /**
   * Perform graceful shutdown
   *
   * @param timeoutMs Maximum time to wait for pending writes (default: 10000ms)
   */
  async shutdown(timeoutMs?: number): Promise<void> {
    const effectiveTimeout = timeoutMs ?? this.flushTimeoutMs;

    if (this.isShuttingDown) {
      console.log("[Shutdown] Already shutting down...");
      return;
    }

    this.isShuttingDown = true;
    console.log(`[Shutdown] Starting graceful shutdown (timeout: ${effectiveTimeout}ms)...`);

    const start = Date.now();

    try {
      // Step 1: Stop accepting new writes and flush pending
      console.log(`[Shutdown] Flushing ${this.repositories.length} repositories...`);

      await this.flushRepositories(effectiveTimeout);

      const elapsed = Date.now() - start;
      console.log(`[Shutdown] Flush completed in ${elapsed}ms`);

      // Step 2: Stop all repositories (cleanup locks, etc.)
      console.log("[Shutdown] Stopping repositories...");
      this.stopRepositories();

      // Step 3: Close connections
      console.log("[Shutdown] Closing connections...");
      await this.closeConnections();

      const totalElapsed = Date.now() - start;
      console.log(`[Shutdown] Complete in ${totalElapsed}ms`);
    } catch (error) {
      console.error("[Shutdown] Error during shutdown:", error);
      // Force close connections even on error
      await this.closeConnections();
    }
  }

  /**
   * Flush all registered repositories
   */
  public async flushRepositories(timeoutMs: number): Promise<void> {
    const flushPromises = this.repositories.map(async (repo) => {
      try {
        await repo.flush(timeoutMs);
        console.log("[Shutdown] Repository flushed");
      } catch (error) {
        console.error("[Shutdown] Error flushing repository:", error);
      }
    });

    // Wait for all flushes with timeout
    await Promise.race([Promise.all(flushPromises), this.createTimeoutPromise(timeoutMs)]);
  }

  /**
   * Stop all repositories
   */
  private stopRepositories(): void {
    for (const repo of this.repositories) {
      try {
        repo.stop();
      } catch (error) {
        console.error("[Shutdown] Error stopping repository:", error);
      }
    }
  }

  /**
   * Close Redis and DB connections
   */
  private async closeConnections(): Promise<void> {
    try {
      await closeRedis();
      console.log("[Shutdown] Redis connection closed");
    } catch (error) {
      console.error("[Shutdown] Error closing Redis:", error);
    }

    // Close database connection
    // Note: Bun SQL connections are typically auto-managed by Bun runtime
    // and don't require explicit closing. The underlying pool is cleaned up
    // when the process exits. However, if an explicit close method exists,
    // we attempt to call it.
    try {
      const { useDatabase } = await import("../connection");
      const db = useDatabase();
      const dbAny = db as { end?: () => Promise<void>; close?: () => Promise<void> };
      if (typeof dbAny.end === "function") {
        await dbAny.end();
        console.log("[Shutdown] Database connection closed");
      } else if (typeof dbAny.close === "function") {
        await dbAny.close();
        console.log("[Shutdown] Database connection closed");
      } else {
        console.log("[Shutdown] Database connection (auto-managed by Bun)");
      }
    } catch (error) {
      console.error("[Shutdown] Error closing database:", error);
    }
  }

  /**
   * Create a timeout promise
   */
  private createTimeoutPromise(timeoutMs: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        console.log(`[Shutdown] Flush timeout after ${timeoutMs}ms`);
        resolve();
      }, timeoutMs);
    });
  }

  /**
   * Check if shutdown is in progress
   */
  getIsShuttingDown(): boolean {
    return this.isShuttingDown;
  }

  /**
   * Get number of registered repositories
   */
  getRepositoryCount(): number {
    return this.repositories.length;
  }
}

/**
 * Global shutdown manager instance
 */
export const shutdownManager = new ShutdownManager();

// Auto-register shutdown handlers
if (typeof process !== "undefined") {
  process.on("SIGTERM", () => {
    console.log("[Shutdown] Received SIGTERM");
    shutdownManager.shutdown();
  });

  process.on("SIGINT", () => {
    console.log("[Shutdown] Received SIGINT");
    shutdownManager.shutdown();
  });
}

/**
 * @file cache/shutdown.ts
 * @description Graceful shutdown manager for repositories.
 */

import { closeRedis } from "./index";
import { logger } from "../../utils/logger";

export interface Cleanable {
  flush(timeoutMs?: number): Promise<void>;
  stop(): void;
}

export class ShutdownManager {
  private repositories: Cleanable[] = [];
  private isShuttingDown = false;
  private flushTimeoutMs: number = 10000;

  register(repository: Cleanable): void {
    this.repositories.push(repository);
  }

  setFlushTimeout(timeoutMs: number): void {
    this.flushTimeoutMs = timeoutMs;
  }

  async shutdown(timeoutMs?: number): Promise<void> {
    const effectiveTimeout = timeoutMs ?? this.flushTimeoutMs;

    if (this.isShuttingDown) {
      logger.info("[Shutdown] Already shutting down...");
      return;
    }

    this.isShuttingDown = true;
    logger.info(`[Shutdown] Starting graceful shutdown (timeout: ${effectiveTimeout}ms)...`);

    const start = Date.now();

    try {
      logger.info(`[Shutdown] Flushing ${this.repositories.length} repositories...`);

      await this.flushRepositories(effectiveTimeout);

      const elapsed = Date.now() - start;
      logger.info(`[Shutdown] Flush completed in ${elapsed}ms`);

      logger.info("[Shutdown] Stopping repositories...");
      this.stopRepositories();

      logger.info("[Shutdown] Closing connections...");
      await this.closeConnections();

      const totalElapsed = Date.now() - start;
      logger.info(`[Shutdown] Complete in ${totalElapsed}ms`);
    } catch (error) {
      logger.error("[Shutdown] Error during shutdown:", error);
      await this.closeConnections();
    }
  }

  public async flushRepositories(timeoutMs: number): Promise<void> {
    const flushPromises = this.repositories.map(async (repo) => {
      try {
        await repo.flush(timeoutMs);
        logger.debug("[Shutdown] Repository flushed");
      } catch (error) {
        logger.error("[Shutdown] Error flushing repository:", error);
      }
    });

    await Promise.race([Promise.all(flushPromises), this.createTimeoutPromise(timeoutMs)]);
  }

  private stopRepositories(): void {
    for (const repo of this.repositories) {
      try {
        repo.stop();
      } catch (error) {
        logger.error("[Shutdown] Error stopping repository:", error);
      }
    }
  }

  private async closeConnections(): Promise<void> {
    try {
      await closeRedis();
      logger.info("[Shutdown] Redis connection closed");
    } catch (error) {
      logger.error("[Shutdown] Error closing Redis:", error);
    }

    try {
      const { useDatabase } = await import("../connection");
      const db = useDatabase();
      const dbAny = db as { end?: () => Promise<void>; close?: () => Promise<void> };
      if (typeof dbAny.end === "function") {
        await dbAny.end();
        logger.info("[Shutdown] Database connection closed");
      } else if (typeof dbAny.close === "function") {
        await dbAny.close();
        logger.info("[Shutdown] Database connection closed");
      } else {
        logger.info("[Shutdown] Database connection (auto-managed by Bun)");
      }
    } catch (error) {
      logger.error("[Shutdown] Error closing database:", error);
    }
  }

  private createTimeoutPromise(timeoutMs: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        logger.info(`[Shutdown] Flush timeout after ${timeoutMs}ms`);
        resolve();
      }, timeoutMs);
    });
  }

  getIsShuttingDown(): boolean {
    return this.isShuttingDown;
  }

  getRepositoryCount(): number {
    return this.repositories.length;
  }
}

export const shutdownManager = new ShutdownManager();

if (typeof process !== "undefined") {
  process.on("SIGTERM", () => {
    logger.info("[Shutdown] Received SIGTERM");
    shutdownManager.shutdown();
  });

  process.on("SIGINT", () => {
    logger.info("[Shutdown] Received SIGINT");
    shutdownManager.shutdown();
  });
}

/**
 * @file cache/registry.ts
 * @description Centralized registry for managing repository singletons.
 */

import type { RepositoryConfig, CleanableRepository } from "./base";
import { logger } from "../../utils/logger";

export type RepositoryName = "wallet" | "user" | "operator" | "gameSession" | "agentProfile";

export interface RegisteredRepository<T = unknown> {
  instance: T;
  config?: RepositoryConfig;
}

export class RepositoryRegistry {
  private instances: Map<string, unknown> = new Map();
  private configs: Map<string, RepositoryConfig> = new Map();

  register<T>(name: string, instance: T, config?: RepositoryConfig): void {
    this.instances.set(name, instance);
    if (config) {
      this.configs.set(name, config);
    }
  }

  get<T>(name: string): T {
    const instance = this.instances.get(name);
    if (!instance) {
      throw new Error(`Repository '${name}' not found. Did you forget to register it?`);
    }
    return instance as T;
  }

  has(name: string): boolean {
    return this.instances.has(name);
  }

  getNames(): string[] {
    return Array.from(this.instances.keys());
  }

  getConfig(name: string): RepositoryConfig | undefined {
    return this.configs.get(name);
  }

  async shutdown(timeoutMs: number = 10000): Promise<void> {
    const repositories = Array.from(this.instances.entries());
    const defaultTimeout = timeoutMs;

    logger.info(`[Registry] Shutting down ${repositories.length} repositories (timeout: ${defaultTimeout}ms)...`);

    const flushPromises = repositories.map(async ([name, instance]) => {
      const repo = instance as CleanableRepository;
      if (typeof repo.flush === "function") {
        try {
          await repo.flush();
          logger.debug(`[Registry] Flushed repository: ${name}`);
        } catch (error) {
          logger.error(`[Registry] Error flushing repository '${name}':`, error);
        }
      }
    });

    const flushTimeoutPromise = new Promise<void>((resolve) => {
      setTimeout(() => {
        logger.info(`[Registry] Flush timeout after ${defaultTimeout}ms`);
        resolve();
      }, defaultTimeout);
    });

    await Promise.allSettled([Promise.all(flushPromises), flushTimeoutPromise]);

    const stopPromises = repositories.map(async ([name, instance]) => {
      const repo = instance as CleanableRepository;
      if (typeof repo.stop === "function") {
        try {
          repo.stop();
          logger.debug(`[Registry] Stopped repository: ${name}`);
        } catch (error) {
          logger.error(`[Registry] Error stopping repository '${name}':`, error);
        }
      }
    });

    await Promise.allSettled(stopPromises);

    logger.info("[Registry] Shutdown complete");
  }

  reset(): void {
    this.instances.clear();
    this.configs.clear();
    logger.debug("[Registry] Reset - all repositories cleared");
  }
}

export const registry = new RepositoryRegistry();

export function getRepository<T>(name: RepositoryName): T {
  return registry.get<T>(name);
}

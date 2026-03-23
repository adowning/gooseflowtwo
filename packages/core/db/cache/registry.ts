/**
 * @file cache/registry.ts
 * @description Centralized registry for managing repository singletons.
 */

import type { RepositoryConfig, CleanableRepository } from "./base";

/**
 * Type-safe repository names
 */
export type RepositoryName = "wallet" | "user" | "operator" | "gameSession" | "agentProfile";

/**
 * Interface for registering a repository with optional config
 */
export interface RegisteredRepository<T = unknown> {
  instance: T;
  config?: RepositoryConfig;
}

/**
 * Repository Registry
 *
 * Centralized management of repository singletons with:
 * - Type-safe registration and retrieval
 * - Graceful shutdown with flush and stop
 * - Testing support via reset()
 *
 * Usage:
 * ```typescript
 * registry.register('wallet', walletRepository, { redis, ttl: 300 });
 * const wallet = registry.get<WalletRepository>('wallet');
 * await registry.shutdown(5000);
 * ```
 */
export class RepositoryRegistry {
  private instances: Map<string, unknown> = new Map();
  private configs: Map<string, RepositoryConfig> = new Map();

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
   * Get a repository by name
   * @throws Error if repository not found
   */
  get<T>(name: string): T {
    const instance = this.instances.get(name);
    if (!instance) {
      throw new Error(`Repository '${name}' not found. Did you forget to register it?`);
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
   * Get the config for a registered repository (if any)
   */
  getConfig(name: string): RepositoryConfig | undefined {
    return this.configs.get(name);
  }

  /**
   * Gracefully shutdown all repositories
   *
   * @param timeoutMs Maximum time to wait for flush (default: 10000ms)
   *
   * Process:
   * 1. Call flush() on all repositories that have it
   * 2. Call stop() on all repositories
   * 3. Uses Promise.allSettled for error handling
   * 4. Respects timeout (best-effort, does not cancel running operations)
   *
   * Note: The timeout is a best-effort graceful shutdown. Long-running flush
   * operations will continue in the background even after the timeout expires.
   * This ensures data consistency at the cost of potentially longer shutdowns.
   */
  async shutdown(timeoutMs: number = 10000): Promise<void> {
    const repositories = Array.from(this.instances.entries());
    const defaultTimeout = timeoutMs;

    console.log(`[Registry] Shutting down ${repositories.length} repositories (timeout: ${defaultTimeout}ms)...`);

    // Step 1: Flush all repositories with flush method
    const flushPromises = repositories.map(async ([name, instance]) => {
      const repo = instance as CleanableRepository;
      if (typeof repo.flush === "function") {
        try {
          await repo.flush();
          console.log(`[Registry] Flushed repository: ${name}`);
        } catch (error) {
          console.error(`[Registry] Error flushing repository '${name}':`, error);
        }
      }
    });

    // Wait for all flushes with timeout using Promise.allSettled
    const flushTimeoutPromise = new Promise<void>((resolve) => {
      setTimeout(() => {
        console.log(`[Registry] Flush timeout after ${defaultTimeout}ms`);
        resolve();
      }, defaultTimeout);
    });

    await Promise.allSettled([Promise.all(flushPromises), flushTimeoutPromise]);

    // Step 2: Stop all repositories
    const stopPromises = repositories.map(async ([name, instance]) => {
      const repo = instance as CleanableRepository;
      if (typeof repo.stop === "function") {
        try {
          repo.stop();
          console.log(`[Registry] Stopped repository: ${name}`);
        } catch (error) {
          console.error(`[Registry] Error stopping repository '${name}':`, error);
        }
      }
    });

    // Use Promise.allSettled to ensure all stop attempts complete
    await Promise.allSettled(stopPromises);

    console.log("[Registry] Shutdown complete");
  }

  /**
   * Reset the registry - clears all instances and configs
   * Useful for testing
   */
  reset(): void {
    this.instances.clear();
    this.configs.clear();
    console.log("[Registry] Reset - all repositories cleared");
  }
}

/**
 * Global registry instance
 */
export const registry = new RepositoryRegistry();

/**
 * Type-safe accessor for common repositories
 *
 * Usage:
 * ```typescript
 * const walletRepo = getRepository<WalletRepository>("wallet");
 * const userRepo = getRepository<UserRepository>("user");
 * ```
 */
export function getRepository<T>(name: RepositoryName): T {
  return registry.get<T>(name);
}

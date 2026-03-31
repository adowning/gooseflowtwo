/**
 * Session enrichment hooks for Better-Auth.
 *
 * This module provides synchronous enrichment hooks for data that MUST be in the session
 * (e.g., VIP info, roles, etc.). For async side-effects, use the global eventBus.
 *
 * @module @cashflow/core/auth/hooks
 */

import { eventBus } from "../events";
import type { CustomSessionData } from "./index";
import { logger } from "../utils/logger";

/**
 * Hook interface for session enrichment.
 */
export interface SessionEnrichmentHook {
  name: string;
  /**
   * Called during customSession to add ephemeral data to user session.
   * @returns Promise with enrichment data
   */
  enrich: (
    userId: string,
    operatorId: string | undefined,
  ) => Promise<Partial<Pick<CustomSessionData, "vipInfo">>>;
}

/**
 * Global hook registry for synchronous session enrichment.
 */
class HookRegistry {
  private hooks: Map<string, SessionEnrichmentHook> = new Map();

  register(hook: SessionEnrichmentHook): void {
    if (this.hooks.has(hook.name)) {
      logger.warn(`[Auth Hook] Hook "${hook.name}" already registered. Skipping.`);
      return;
    }
    this.hooks.set(hook.name, hook);
  }

  async executeAll(
    userId: string,
    operatorId: string | undefined,
  ): Promise<Partial<Pick<CustomSessionData, "vipInfo">>> {
    const results: Partial<Pick<CustomSessionData, "vipInfo">> = {};

    if (this.hooks.size === 0) return results;

    const hookPromises = Array.from(this.hooks.values()).map(async (hook) => {
      try {
        const hookResult = await hook.enrich(userId, operatorId);
        Object.assign(results, hookResult);
      } catch (error) {
        logger.error(
          `[Auth Hook] Error in ${hook.name}:`,
          error instanceof Error ? error.message : error,
        );
      }
    });

    await Promise.all(hookPromises);
    return results;
  }

  clear(): void {
    this.hooks.clear();
  }
}

const registry = new HookRegistry();

/**
 * Register a synchronous session enrichment hook.
 */
export function registerSessionHook(hook: SessionEnrichmentHook): void {
  registry.register(hook);
}

/**
 * Execute all hooks and emit "session.created" on the global eventBus.
 */
export async function executeSessionHooks(
  userId: string,
  operatorId: string | undefined,
  _sessionId?: string,
): Promise<Partial<Pick<CustomSessionData, "vipInfo">>> {
  const results = await registry.executeAll(userId, operatorId);

  return results;
}

/**
 * Triggered when a session is invalidated (logout/timeout).
 */
export function emitSessionInvalidated(userId: string, sessionId: string, reason = "na"): void {
  eventBus.emit("session.invalidated", {
    userId,
    sessionId,
    reason,
  });
}

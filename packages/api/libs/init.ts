import { registerSessionHook } from "@cashflow/core";
import { eventBus } from "@cashflow/core/events";
import { streamService } from "./stream.service";
import { logger } from "../utils/logger";

/**
 * Initialize API services and register session enrichment hooks.
 *
 * This function should be called during server startup, before any auth operations.
 * It registers VIP enrichment without creating circular dependencies:
 * - @cashflow/core exports hook interface (no import from api)
 * - @cashflow/api imports core and registers VIP hook
 * - Auth calls hooks during session creation
 *
 * Two patterns are used:
 * 1. Synchronous hooks (registerSessionHook) - for data that must be in the session
 * 2. Event subscriptions (onSessionCreated) - for async side-effects
 *
 * @example
 * ```typescript
 * import { initializeApiServices } from "@cashflow/api/services/init"
 *
 * // Initialize early in server startup
 * await initializeApiServices()
 * ```
 */
export async function initializeApiServices(): Promise<void> {
  logger.info("[API Services] Initializing API services...");

  // Start relay services to handle event -> transport translations
  // socketRelayService;
  void streamService;

  // Register VIP enrichment hook (synchronous - data must be in session)
  registerSessionHook({
    name: "vip-enrichment",
    enrich: async (userId, _operatorId) => {
      try {
        // Break circular dependency by importing vipService here
        const { vipService } = await import("../modules/vip/vip.service");

        // Ensure VIP service is fully initialized
        await vipService.ensureInitialized();

        // Generate ephemeral VipInfo for the session
        const vipInfo = await vipService.getVipInfo(userId);
        return { vipInfo: vipInfo ?? undefined };
      } catch (error) {
        logger.error(
          "[VIP Hook] Failed to enrich session: " + (error instanceof Error ? error.message : error),
        );
        // Fail open - return undefined VIP info instead of blocking auth
        return { vipInfo: undefined };
      }
    },
  });

  // Subscribe to session.created for async side-effects
  // This runs AFTER the session is built, fire-and-forget
  // onSessionCreated(async ({ userId, operatorId, sessionId }) => {
  // console.log(
  //   `[Session Event] Session created: user=${userId}, operator=${operatorId}, session=${sessionId}`,
  // );
  // Future: analytics, logging, real-time updates, etc.
  // });

  // Example: Subscribe to activity events for logging
  eventBus.onPrefix("activity.", (_eventType: string, _payload: unknown) => {
    // console.debug(`[Activity Event] ${eventType}: ${JSON.stringify(payload)}`)
  });

  logger.info("[API Services] Initialization complete");
}

/**
 * Get VIP service instance.
 * Useful for direct access to VIP operations.
 */
export async function getVipService(): Promise<
  typeof import("../modules/vip/vip.service").vipService
> {
  const { vipService } = await import("../modules/vip/vip.service");
  return vipService;
}

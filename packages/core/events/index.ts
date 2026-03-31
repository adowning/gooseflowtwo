/**
 * Event Bus module for the Cashflow monorepo.
 *
 * Provides a typed, singleton event bus for cross-cutting concerns
 * like session enrichment, activity tracking, and business events.
 *
 * @module @cashflow/core/events
 *
 * @example
 * ```typescript
 * import { eventBus, type WalletBalanceUpdatedPayload } from "@cashflow/core/events"
 *
 * // Subscribe to wallet events
 * eventBus.on("wallet.balance_updated", async (payload: WalletBalanceUpdatedPayload) => {
 *   // Sync to external systems, update UI, etc.
 * })
 *
 * // Emit when balance changes
 * eventBus.emit("wallet.balance_updated", {
 *   userId: "user_123",
 *   operatorId: "op_456",
 *   oldBalance: 1000,
 *   newBalance: 1500,
 *   delta: 500,
 *   reason: "deposit"
 * })
 * ```
 */

export { EventBus, eventBus } from "./bus";
export * from "./types";
export * from "./schemas";
export { emitValidated } from "./emit-validated";

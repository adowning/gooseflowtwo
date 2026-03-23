/**
 * Core EventBus implementation for cross-cutting concerns.
 *
 * @module @cashflow/core/events
 */

import { EventEmitter } from "node:events";

import type { EventHandler, EventPayloads, PrefixHandler } from "@cashflow/core/events";

/**
 * Type-safe event bus for application-wide event handling.
 *
 * Features:
 * - Strongly typed emit/subscribe via EventPayloads map
 * - Namespace prefix subscriptions (e.g., "session.*", "activity.*")
 * - Async-safe handlers with error isolation
 * - Singleton pattern for cross-package use
 *
 * @example
 * ```typescript
 * import { eventBus } from "@cashflow/core/events"
 *
 * // Subscribe to typed event
 * eventBus.on("session.created", async ({ userId, operatorId }) => {
 *   console.log(`Session created for user ${userId}`)
 * })
 *
 * // Subscribe to namespace prefix
 * eventBus.onPrefix("activity.", (eventType, payload) => {
 *   console.log(`Activity event: ${eventType}`, payload)
 * })
 *
 * // Emit typed event
 * eventBus.emit("session.created", {
 *   userId: "123",
 *   operatorId: "456",
 *   sessionId: "abc"
 * })
 * ```
 */
export class EventBus {
  private emitter: EventEmitter;
  private prefixHandlers: Map<string, Set<PrefixHandler>>;
  private anyHandlers: Set<PrefixHandler>;

  constructor() {
    this.emitter = new EventEmitter();
    this.emitter.setMaxListeners(100); // Allow many subscribers
    this.prefixHandlers = new Map();
    this.anyHandlers = new Set();
  }

  /**
   * Subscribe to a specific event type.
   */
  on<K extends keyof EventPayloads>(event: K, handler: EventHandler<K>): this {
    this.emitter.on(event, handler);
    return this;
  }

  /**
   * Subscribe to a specific event type (one-time).
   */
  once<K extends keyof EventPayloads>(event: K, handler: EventHandler<K>): this {
    this.emitter.once(event, handler);
    return this;
  }

  /**
   * Unsubscribe from a specific event type.
   */
  off<K extends keyof EventPayloads>(event: K, handler: EventHandler<K>): this {
    this.emitter.off(event, handler);
    return this;
  }

  /**
   * Subscribe to all events matching a namespace prefix.
   *
   * @param prefix - Event prefix to match (e.g., "session.", "activity.user.")
   * @param handler - Handler receives (eventType, payload)
   */
  onPrefix(prefix: string, handler: PrefixHandler): this {
    if (!this.prefixHandlers.has(prefix)) {
      this.prefixHandlers.set(prefix, new Set());
    }
    this.prefixHandlers.get(prefix)!.add(handler);
    return this;
  }

  /**
   * Unsubscribe from a namespace prefix.
   */
  offPrefix(prefix: string, handler: PrefixHandler): this {
    this.prefixHandlers.get(prefix)?.delete(handler);
    return this;
  }

  /**
   * Subscribe to all events (useful for debugging/logging).
   */
  onAny(handler: PrefixHandler): this {
    this.anyHandlers.add(handler);
    return this;
  }

  /**
   * Unsubscribe from all events.
   */
  offAny(handler: PrefixHandler): this {
    this.anyHandlers.delete(handler);
    return this;
  }

  /**
   * Emit an event synchronously.
   * Handlers are invoked but not awaited.
   */
  emit<K extends keyof EventPayloads>(event: K, payload: EventPayloads[K]): boolean {
    // Fire to exact subscribers
    const hasListeners = this.emitter.emit(event, payload);

    // Fire to prefix subscribers
    for (const [prefix, handlers] of this.prefixHandlers) {
      if ((event as string).startsWith(prefix)) {
        for (const handler of handlers) {
          this.safeInvoke(handler, event as string, payload);
        }
      }
    }

    // Fire to any handlers
    for (const handler of this.anyHandlers) {
      this.safeInvoke(handler, event as string, payload);
    }

    return hasListeners;
  }

  /**
   * Emit an event and wait for all handlers to complete.
   * Use this when you need to ensure handlers finish before continuing.
   */
  async emitAsync<K extends keyof EventPayloads>(
    event: K,
    payload: EventPayloads[K],
  ): Promise<void> {
    const promises: Promise<void>[] = [];

    // Collect exact subscriber promises
    const listeners = this.emitter.listeners(event) as EventHandler<K>[];
    for (const listener of listeners) {
      promises.push(this.safeInvokeAsync(listener, payload));
    }

    // Collect prefix subscriber promises
    for (const [prefix, handlers] of this.prefixHandlers) {
      if ((event as string).startsWith(prefix)) {
        for (const handler of handlers) {
          promises.push(this.safeInvokeAsync(handler, event as string, payload));
        }
      }
    }

    // Collect any handler promises
    for (const handler of this.anyHandlers) {
      promises.push(this.safeInvokeAsync(handler, event as string, payload));
    }

    await Promise.all(promises);
  }

  /**
   * Get the number of listeners for an event.
   */
  listenerCount<K extends keyof EventPayloads>(event: K): number {
    return this.emitter.listenerCount(event as string | symbol);
  }

  /**
   * Remove all listeners for an event.
   */
  removeAllListeners<K extends keyof EventPayloads>(event?: K): this {
    if (event) {
      this.emitter.removeAllListeners(event as string | symbol);
    } else {
      this.emitter.removeAllListeners();
      this.prefixHandlers.clear();
      this.anyHandlers.clear();
    }
    return this;
  }

  /**
   * Safely invoke a handler, catching and logging any errors.
   */
  private safeInvoke(handler: Function, ...args: unknown[]): void {
    try {
      const result = handler(...args);
      // Handle promise rejection
      if (result instanceof Promise) {
        result.catch((err) => {
          console.error("[EventBus] Async handler error:", err);
        });
      }
    } catch (err) {
      console.error("[EventBus] Handler error:", err);
    }
  }

  /**
   * Safely invoke a handler and return a promise.
   */
  private async safeInvokeAsync(handler: Function, ...args: unknown[]): Promise<void> {
    try {
      await handler(...args);
    } catch (err) {
      console.error("[EventBus] Handler error:", err);
    }
  }
}

/**
 * Singleton event bus instance for application-wide use.
 */
export const eventBus = new EventBus();

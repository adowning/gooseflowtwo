import { EventEmitter } from "node:events";

import type { EventHandler, EventPayloads, PrefixHandler } from "./types";
import { EventSchemas } from "./schemas";
import { logger } from "../utils/logger";
import { env } from "../config/server.env";

export class EventBus {
  private emitter: EventEmitter;
  private prefixHandlers: Map<string, Set<PrefixHandler>>;
  private anyHandlers: Set<PrefixHandler>;

  constructor() {
    this.emitter = new EventEmitter();
    this.emitter.setMaxListeners(100);
    this.prefixHandlers = new Map();
    this.anyHandlers = new Set();
  }

  on<K extends keyof EventPayloads>(event: K, handler: EventHandler<K>): this {
    this.emitter.on(event, handler);
    return this;
  }

  once<K extends keyof EventPayloads>(event: K, handler: EventHandler<K>): this {
    this.emitter.once(event, handler);
    return this;
  }

  off<K extends keyof EventPayloads>(event: K, handler: EventHandler<K>): this {
    this.emitter.off(event, handler);
    return this;
  }

  onPrefix(prefix: string, handler: PrefixHandler): this {
    if (!this.prefixHandlers.has(prefix)) {
      this.prefixHandlers.set(prefix, new Set());
    }
    this.prefixHandlers.get(prefix)!.add(handler);
    return this;
  }

  offPrefix(prefix: string, handler: PrefixHandler): this {
    this.prefixHandlers.get(prefix)?.delete(handler);
    return this;
  }

  onAny(handler: PrefixHandler): this {
    this.anyHandlers.add(handler);
    return this;
  }

  offAny(handler: PrefixHandler): this {
    this.anyHandlers.delete(handler);
    return this;
  }

  emit<K extends keyof EventPayloads>(event: K, payload: EventPayloads[K]): boolean {
    const hasListeners = this.emitter.emit(event, payload);

    for (const [prefix, handlers] of this.prefixHandlers) {
      if ((event as string).startsWith(prefix)) {
        for (const handler of handlers) {
          this.safeInvoke(handler, event as string, payload);
        }
      }
    }

    for (const handler of this.anyHandlers) {
      this.safeInvoke(handler, event as string, payload);
    }

    return hasListeners;
  }

  /**
   * Emit an event with Zod schema validation.
   * Validates the payload against the schema defined in EventSchemas before emitting.
   * Logs a warning in development if validation fails, throws in production.
   */
  emitValidated<K extends keyof EventPayloads>(
    event: K,
    payload: EventPayloads[K],
  ): boolean {
    const schema = EventSchemas[event];

    if (schema) {
      const result = schema.safeParse(payload);

      if (!result.success) {
        const errorMsg = `[EventBus] Validation failed for event "${String(event)}": ${result.error.message}`;

        if (env.NODE_ENV === "production") {
          throw new Error(errorMsg);
        } else {
          logger.warn(errorMsg);
        }
      }
    }

    return this.emit(event, payload);
  }

  async emitAsync<K extends keyof EventPayloads>(
    event: K,
    payload: EventPayloads[K],
  ): Promise<void> {
    const promises: Promise<void>[] = [];

    const listeners = this.emitter.listeners(event) as EventHandler<K>[];
    for (const listener of listeners) {
      promises.push(this.safeInvokeAsync(listener, payload));
    }

    for (const [prefix, handlers] of this.prefixHandlers) {
      if ((event as string).startsWith(prefix)) {
        for (const handler of handlers) {
          promises.push(this.safeInvokeAsync(handler, event as string, payload));
        }
      }
    }

    for (const handler of this.anyHandlers) {
      promises.push(this.safeInvokeAsync(handler, event as string, payload));
    }

    await Promise.all(promises);
  }

  listenerCount<K extends keyof EventPayloads>(event: K): number {
    return this.emitter.listenerCount(event);
  }

  removeAllListeners<K extends keyof EventPayloads>(event?: K): this {
    if (event) {
      this.emitter.removeAllListeners(event);
    } else {
      this.emitter.removeAllListeners();
      this.prefixHandlers.clear();
      this.anyHandlers.clear();
    }
    return this;
  }

  private safeInvoke(handler: Function, ...args: unknown[]): void {
    try {
      const result = handler(...args);
      if (result instanceof Promise) {
        result.catch((err) => {
          logger.error("[EventBus] Async handler error:", err);
        });
      }
    } catch (err) {
      logger.error("[EventBus] Handler error:", err);
    }
  }

  private async safeInvokeAsync(handler: Function, ...args: unknown[]): Promise<void> {
    try {
      await handler(...args);
    } catch (err) {
      logger.error("[EventBus] Handler error:", err);
    }
  }
}

export const eventBus = new EventBus();

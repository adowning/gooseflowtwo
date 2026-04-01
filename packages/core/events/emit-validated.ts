/**
 * Validated event emission wrapper.
 * Validates payloads against Zod schemas before emitting to the event bus.
 * @module @cashflow/core/events/emit-validated
 */

import { z } from "zod";

import { EventSchemas } from "./schemas";
import { eventBus } from "./bus";
import type { EventPayloads } from "./types";

/**
 * Type-safe emit function that validates payloads against Zod schemas.
 *
 * @param event - The event name (must be a key of EventSchemas)
 * @param payload - The payload to validate and emit
 * @throws Error if payload fails Zod validation
 *
 * @example
 * ```typescript
 * import { emitValidated } from "@cashflow/core/events/emit-validated";
 *
 * emitValidated("wallet.balance_updated", {
 *   userId: "user_123",
 *   oldBalance: 1000,
 *   newBalance: 1500,
 *   delta: 500,
 * });
 * ```
 */
export function emitValidated<K extends keyof typeof EventSchemas>(
  event: K,
  payload: z.infer<(typeof EventSchemas)[K]>,
): void {
  const schema = EventSchemas[event];
  const result = schema.safeParse(payload);

  if (!result.success) {
    const error = result.error;
    const issues = error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");

    throw new Error(
      `Invalid payload for event "${String(event)}": ${issues}`,
    );
  }

  eventBus.emit(event, result.data as EventPayloads[K]);
}

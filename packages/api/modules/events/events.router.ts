import type { EventPayloads } from "@cashflow/core/events";
import { eventIterator } from "@orpc/server";
import { z } from "zod";
import { authed } from "../../libs/context";
import { streamService } from "../../libs/stream.service";
import { logger } from "../../utils/logger";
import { presenceService } from "../users/presence.service";

/**
 * Discriminated union of all possible typed events the server can push to a client.
 */
export type TypedEvent = {
  [K in keyof EventPayloads]: { type: K; data: EventPayloads[K] };
}[keyof EventPayloads];

const TypedEventSchema = z.custom<TypedEvent>((val) => {
  return typeof val === "object" && val !== null && "type" in val;
});

export function isTypedEvent(event: unknown): event is TypedEvent {
  if (typeof event !== "object" || event === null) return false;
  const obj = event as Record<string, unknown>;
  return typeof obj.type === "string" && "data" in obj;
}

export const eventsRouter = {
  stream: authed.output(eventIterator(TypedEventSchema)).handler(async function* ({
    context,
    signal,
  }) {
    const userId = context.userContext.user.id;
    const user = context.userContext.user;
    const connectionId = crypto.randomUUID();

    // 1. Register Connection
    presenceService.handleConnect(connectionId, user);
    logger.debug(`[EventsRouter] User ${userId} subscribed to event stream`);

    try {
      // The for await loop inherently pauses here until streamService pushes an event.
      // If the client disconnects, the signal aborts and breaks this loop automatically.
      for await (const event of streamService.userPublisher.subscribe(userId, { signal })) {
        logger.debug(`[EventsRouter] Relaying event to user ${userId}: ${event.type}`);

        // Just yield the event directly.
        yield event;
      }
    } finally {
      // 2. Unregister Connection
      logger.debug(`[EventsRouter] User ${userId} unsubscribed from event stream`);
      presenceService.handleDisconnect(connectionId, user);
    }
  }),
};

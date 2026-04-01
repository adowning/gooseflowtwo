import { eventBus } from "@cashflow/core";
import { EventPublisher } from "@orpc/server";
import { type Channel, createChannel, createSession, type Session } from "better-sse";
import type { TypedEvent } from "../modules/events/events.router";
import { presenceService } from "../modules/users/presence.service";
import { logger } from "../utils/logger";

/**
 * StreamService
 *
 * Central registry for all real-time SSE communications.
 * Handles global broadcasting (Lobby), user-specific targeting, and operator-specific targeting.
 *
 * better-sse Channel → raw SSE fan-out (lobbyChannel) for direct SSE clients.
 * EventPublisher    → typed oRPC stream delivery per userId / operatorId.
 *
 * Utilizes better-sse session state for efficient filtering of the raw SSE channel.
 */
export class StreamService {
  private static instance: StreamService;
  private readonly lobbyChannel: Channel;

  /**
   * Typed pub-sub for oRPC event streams, keyed by userId.
   * Consumers call `userPublisher.subscribe(userId, { signal })` to receive
   * a fully-typed AsyncIterable<TypedEvent> — no manual queue or callback maps.
   */
  readonly userPublisher = new EventPublisher<Record<string, TypedEvent>>();

  /**
   * Typed pub-sub for operator-scoped dashboard streams, keyed by operatorId.
   */
  readonly operatorPublisher = new EventPublisher<Record<string, TypedEvent>>();

  private constructor() {
    this.lobbyChannel = createChannel();
    this.initListeners();
  }

  static getInstance(): StreamService {
    if (!StreamService.instance) {
      StreamService.instance = new StreamService();
    }
    return StreamService.instance;
  }

  /**
   * Register a raw better-sse session (for standard SSE clients / admin tools).
   */
  async registerSession(req: Request, res: Response, userId: string): Promise<Session> {
    const session = await createSession(req, res);

    // Store userId in the session state for native channel filter callbacks.
    session.state.userId = userId;

    // Join the global lobby channel.
    this.lobbyChannel.register(session);

    return session;
  }

  private initListeners(): void {
    // Listen for ALL events on the internal eventBus and fan them out.
    eventBus.onAny((event, payload: unknown) => {
      logger.debug(`[StreamService] Received event: ${event as string} ${JSON.stringify(payload)}`);

      const eventName = event as string;
      const payloadObj = payload as Record<string, unknown> | null | undefined;

      // Extract potential targets from payload
      const userId = payloadObj?.userId as string | undefined;
      const targetUserId = payloadObj?.targetUserId as string | undefined;
      const senderId = payloadObj?.senderId as string | undefined;
      const targetOperatorId = payloadObj?.operatorId as string | undefined;

      // effectiveTargetUserId determines if this is a "personally targeted" event
      const effectiveTargetUserId = userId || targetUserId;

      // Build the single, typed event object once.
      const typedEvent = { type: eventName, data: payload } as TypedEvent;

      if (effectiveTargetUserId) {
        // Targeted broadcast for the primary recipient
        this.userPublisher.publish(effectiveTargetUserId, typedEvent);

        // If there's a senderId that is different, deliver to sender too (e.g. DMs, chat messages)
        // This ensures the message appears in other tabs/devices of the sender.
        if (senderId && senderId !== effectiveTargetUserId) {
          this.userPublisher.publish(senderId, typedEvent);
        }

        // Targeted broadcast to specific user(s) via better-sse native filtering.
        this.lobbyChannel.broadcast(payload, eventName, {
          filter: (session) =>
            session.state.userId === effectiveTargetUserId || session.state.userId === senderId,
        });
      }

      if (targetOperatorId) {
        // Deliver to operator dashboard subscriber via EventPublisher.
        this.operatorPublisher.publish(targetOperatorId, typedEvent);
      }

      // Special handling for user presence events - broadcast to same-operator users
      if (eventName === "user.online" || eventName === "user.offline") {
        const presencePayload = payloadObj as {
          operatorId?: string;
          userId?: string;
        };
        const eventOperatorId = presencePayload?.operatorId;
        const triggeringUserId = presencePayload?.userId;

        if (eventOperatorId) {
          const onlineUsers = presenceService.getOnlineUsersSnapshot();
          for (const u of onlineUsers) {
            // Don't send to the user who triggered the event, and only send to same operator
            if (u.id !== triggeringUserId && u.operatorId === eventOperatorId) {
              this.userPublisher.publish(u.id, typedEvent);
            }
          }
        }
      }

      if (!effectiveTargetUserId && !targetOperatorId) {
        // Global broadcast — push to every connected better-sse session.
        this.lobbyChannel.broadcast(payload, eventName);

        // Global broadcast for oRPC subscribers:
        // Iterate over all online users and publish to their specific channels.
        const onlineUsers = presenceService.getOnlineUsersSnapshot();
        logger.debug(
          `[StreamService] Global broadcast of ${eventName} to ${onlineUsers.length} users`,
        );
        for (const u of onlineUsers) {
          this.userPublisher.publish(u.id, typedEvent);
        }
      }
    });
  }
}

export const streamService = StreamService.getInstance();

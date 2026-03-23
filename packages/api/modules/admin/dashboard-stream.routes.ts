/**
 * Dashboard Stream Routes (SSE)
 *
 * Thin handler — pulse metrics + health queries live in dashboard.service.ts.
 * The SSE generator loop and its mutable state arrays remain here since they
 * are transport-level concerns (push/shift on betsHistory/ggrTrend per tick).
 */

import { eventIterator, withEventMeta } from "@orpc/server";
import { authed } from "../..";
import { dashboardService } from "./dashboard.service";
import { DashboardEventSchema } from "./dashboard-stream.types";

const streamPulse = authed.output(eventIterator(DashboardEventSchema)).handler(async function* ({
  context,
  signal,
}) {
  let eventId = 0;
  const betsHistory: number[] = [];
  const ggrTrend: number[] = [];
  let previousActiveSessions = 0;
  const operatorId = context.userContext.user?.activeOperatorId || "default-op-id";
  try {
    while (!signal?.aborted) {
      const data = await dashboardService.fetchPulseMetrics(
        betsHistory,
        ggrTrend,
        previousActiveSessions,
        operatorId,
      );
      previousActiveSessions = data.activeSessions;
      yield withEventMeta({ type: "pulse" as const, data }, { id: String(++eventId) });
      if (eventId % 2 === 0) {
        const healthData = await dashboardService.fetchHealthStatus();
        yield withEventMeta(
          { type: "health" as const, data: healthData },
          { id: String(++eventId) },
        );
      }
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(resolve, 2000);
        signal?.addEventListener(
          "abort",
          () => {
            clearTimeout(timeout);
            reject(new Error("Stream aborted"));
          },
          { once: true },
        );
      });
    }
  } catch (e) {
    if (!signal?.aborted) throw e;
  }
});

export const dashboardStreamRouter = { streamPulse };

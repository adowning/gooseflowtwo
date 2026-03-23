/**
 * Dashboard Routes (oRPC v2)
 *
 * Thin handlers — all business logic lives in dashboard.service.ts
 */

import { z } from "zod";
import { authed } from "../../orpc.router";
import { dashboardService } from "./dashboard.service";

const getData = authed.handler(async () => {
  return dashboardService.getDashboardData();
});

const getBetsHistory = authed
  .input(
    z.object({
      range: z.enum(["1h", "24h", "7d"]),
    }),
  )
  .handler(async ({ input }) => {
    return dashboardService.getBetsHistory(input.range);
  });

const getPlayerDetail = authed
  .input(
    z.object({
      playerId: z.string(),
    }),
  )
  .handler(async ({ input }) => {
    return dashboardService.getPlayerDetail(input.playerId);
  });

const getGameHistory = authed
  .input(
    z.object({
      playerId: z.string(),
      page: z.number().min(1).default(1),
      limit: z.number().min(1).max(50).default(8),
    }),
  )
  .handler(async ({ input }) => {
    return dashboardService.getGameHistory(input.playerId, input.page, input.limit);
  });

const getAuditLogs = authed
  .input(
    z.object({
      page: z.number().min(1).default(1),
      limit: z.number().min(1).max(100).default(20),
    }),
  )
  .handler(async ({ input }) => {
    return dashboardService.getAuditLogs(input.page, input.limit);
  });

const getGamesAnalytics = authed.handler(async () => {
  return dashboardService.getGamesAnalytics();
});

// Export the router as a plain JavaScript object (oRPC pattern)
export const dashboardRouter = {
  getData,
  getBetsHistory,
  getPlayerDetail,
  getGameHistory,
  getAuditLogs,
  getGamesAnalytics,
};

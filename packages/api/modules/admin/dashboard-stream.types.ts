import { z } from "zod";

// ============================================================
// Dashboard Streaming Types - Single Source of Truth
// ============================================================

/**
 * Provider/Game revenue metrics for the revenue breakdown table
 */
export const ProviderMetricSchema = z.object({
  name: z.string(),
  ggrToday: z.number(),
  ggrMtd: z.number(),
  betsToday: z.number(),
  rtpActual: z.number(),
  rtpTheoretical: z.number(),
  variance: z.number(),
  status: z.enum(["good", "warning", "critical"]),
});

export type ProviderMetric = z.infer<typeof ProviderMetricSchema>;

/**
 * Health status for individual services
 */
export const HealthStatusSchema = z.object({
  service: z.string(),
  status: z.enum(["healthy", "degraded", "down"]),
  latencyP50: z.number(),
  latencyP95: z.number().optional(),
  latencyP99: z.number().optional(),
  lastCheck: z.string(),
});

export type HealthStatus = z.infer<typeof HealthStatusSchema>;

/**
 * System-wide health status
 */
export const SystemHealthSchema = z.object({
  api: HealthStatusSchema,
  database: HealthStatusSchema,
  redis: HealthStatusSchema,
  paymentGateways: z.record(z.string(), HealthStatusSchema),
  gameProviders: z.record(z.string(), HealthStatusSchema),
});

export type SystemHealth = z.infer<typeof SystemHealthSchema>;

/**
 * User summary for leaderboards (top winners/losers)
 */
export const UserSummarySchema = z.object({
  id: z.string(),
  username: z.string(),
  avatar: z.string(),
  amount: z.number(),
  rank: z.number(),
});

export type UserSummary = z.infer<typeof UserSummarySchema>;

/**
 * Recently registered user
 */
export const LatestUserSchema = z.object({
  id: z.string(),
  username: z.string(),
  avatar: z.string(),
  createdAt: z.string(),
  totalDeposited: z.number(),
});

export type LatestUser = z.infer<typeof LatestUserSchema>;

/**
 * Pending withdrawals summary
 */
export const PendingWithdrawalsSchema = z.object({
  count: z.number(),
  value: z.number(),
});

export type PendingWithdrawals = z.infer<typeof PendingWithdrawalsSchema>;

/**
 * Margin analysis data for house edge visualization
 */
export const MarginAnalysisSchema = z.object({
  totalWagered: z.number(),
  houseEdgeTheoretical: z.number(),
  houseEdgeActual: z.number(),
  varianceValue: z.number(),
});

export type MarginAnalysis = z.infer<typeof MarginAnalysisSchema>;

/**
 * Real-time pulse metrics streamed to dashboard
 */
export const PulseMetricsSchema = z.object({
  ggrToday: z.number(),
  ggrPeriod: z.enum(["today", "week", "month"]),
  ggrTrend: z.array(z.number()),
  activeSessions: z.number(),
  sessionsTrend: z.enum(["up", "down", "stable"]),
  betsPerSecond: z.number(),
  betsHistory: z.array(z.number()),
  handleToday: z.number(),
  currentRtp: z.number(),
  theoreticalRtp: z.number(),
  depositsToday: z.number(),
  withdrawalsToday: z.number(),
  currentWalletFloat: z.number(),
  pendingWithdrawals: PendingWithdrawalsSchema,
  revenueByProvider: z.array(ProviderMetricSchema),
  marginAnalysis: MarginAnalysisSchema,
  topWinners: z.array(UserSummarySchema),
  topLosers: z.array(UserSummarySchema),
  topGameWinners: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      title: z.string(),
      developer: z.string(),
      amount: z.number(),
      rank: z.number(),
    }),
  ),
  topGameLosers: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      title: z.string(),
      developer: z.string(),
      amount: z.number(),
      rank: z.number(),
    }),
  ),
  latestUsers: z.array(LatestUserSchema),
  deposits30d: z.number(),
  withdrawals30d: z.number(),
  criticalAlerts: z.number(),
  emergencyStop: z.boolean(),
});

export type PulseMetrics = z.infer<typeof PulseMetricsSchema>;

/**
 * Alert notification from stream
 */
export const AlertEventSchema = z.object({
  severity: z.enum(["info", "warning", "critical"]),
  message: z.string(),
});

export type AlertEvent = z.infer<typeof AlertEventSchema>;

/**
 * Discriminated union of all dashboard stream event types
 */
export const DashboardEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("pulse"), data: PulseMetricsSchema }),
  z.object({ type: z.literal("health"), data: SystemHealthSchema }),
  z.object({ type: z.literal("alert"), data: AlertEventSchema }),
]);

export type DashboardEvent = z.infer<typeof DashboardEventSchema>;

/**
 * Real-time state maintained by the composable
 */
export interface RealtimeState {
  connected: boolean;
  lastUpdate: Date | null;
  pulse: PulseMetrics;
  health: SystemHealth;
  connectionAttempts: number;
}

/**
 * Default values for initialization
 */
export const defaultHealthStatus: HealthStatus = {
  service: "unknown",
  status: "down",
  latencyP50: 0,
  lastCheck: new Date().toISOString(),
};

export const defaultSystemHealth: SystemHealth = {
  api: { ...defaultHealthStatus, service: "API" },
  database: { ...defaultHealthStatus, service: "Database" },
  redis: { ...defaultHealthStatus, service: "Redis" },
  paymentGateways: {},
  gameProviders: {},
};

export const defaultPulseMetrics: PulseMetrics = {
  ggrToday: 0,
  ggrPeriod: "today",
  ggrTrend: [],
  activeSessions: 0,
  sessionsTrend: "stable",
  betsPerSecond: 0,
  betsHistory: [],
  handleToday: 0,
  currentRtp: 0,
  theoreticalRtp: 96.0,
  depositsToday: 0,
  withdrawalsToday: 0,
  currentWalletFloat: 0,
  pendingWithdrawals: { count: 0, value: 0 },
  revenueByProvider: [],
  marginAnalysis: {
    totalWagered: 0,
    houseEdgeTheoretical: 4.0,
    houseEdgeActual: 0,
    varianceValue: 0,
  },
  topWinners: [],
  topLosers: [],
  topGameWinners: [],
  topGameLosers: [],
  latestUsers: [],
  deposits30d: 0,
  withdrawals30d: 0,
  criticalAlerts: 0,
  emergencyStop: false,
};

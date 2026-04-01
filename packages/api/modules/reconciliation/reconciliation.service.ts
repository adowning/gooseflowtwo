import { and, betLogs, db, eq, gte, sql } from "@cashflow/core";
import { env } from "@cashflow/core/config/server.env";
import { logger } from "../../utils/logger";

/**
 * ReconciliationService
 *
 * Periodically verifies operator financial data integrity by comparing:
 * 1. Expected balance change from bet_logs (source of truth)
 * 2. Actual balance in operators table
 *
 * Alerts on discrepancies but does NOT auto-correct (safety first)
 */
export class ReconciliationService {
  private static instance: ReconciliationService;
  private timer: NodeJS.Timer | null = null;
  private readonly RECONCILIATION_INTERVAL_MS = 60 * 60 * 1000; // 1 hour
  private readonly ALERT_THRESHOLD_CENTS = 500; // $5 threshold
  private lastReconciliationAt: Date | null = null;

  private constructor() {}

  public static getInstance(): ReconciliationService {
    if (!ReconciliationService.instance) {
      ReconciliationService.instance = new ReconciliationService();
    }
    return ReconciliationService.instance;
  }

  /**
   * Start hourly reconciliation checks
   * In development: First run after 5 minutes, then hourly
   * In production: First run immediately, then hourly
   */
  public start(): void {
    if (this.timer) return;

    const isDev = env.NODE_ENV === "development";
    const initialDelayMs = isDev ? 5 * 60 * 1000 : 0; // 5 min in dev, immediate in prod

    logger.info(
      `[ReconciliationService] Starting ${isDev ? "(dev mode: 5min delay)" : "(production)"} reconciliation checks`,
    );

    if (isDev) {
      logger.info("[ReconciliationService] Dev mode: First reconciliation in 5 minutes...");
    }

    // Schedule first run with delay (5min in dev, immediate in prod)
    setTimeout(() => {
      this.runReconciliation();
    }, initialDelayMs);

    // Schedule hourly runs (starting after initial delay)
    this.timer = setInterval(() => {
      this.runReconciliation();
    }, this.RECONCILIATION_INTERVAL_MS);
  }

  /**
   * Stop reconciliation checks
   */
  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      logger.info("[ReconciliationService] Stopped");
    }
  }

  /**
   * Run reconciliation for all operators
   */
  private async runReconciliation(): Promise<void> {
    const startTime = Date.now();
    logger.info(`[ReconciliationService] Starting reconciliation at ${new Date().toISOString()}`);

    try {
      const allOperators = await db.query.operators.findMany({
        columns: {
          id: true,
          name: true,
          currentBankCreditBalance: true,
        },
      });

      let discrepanciesFound = 0;
      let totalChecked = 0;

      for (const operator of allOperators) {
        const result = await this.reconcileOperator(operator);
        totalChecked++;

        if (result.hasDiscrepancy) {
          discrepanciesFound++;
          this.alertDiscrepancy(operator, result);
        }
      }

      this.lastReconciliationAt = new Date();
      const duration = Date.now() - startTime;

      logger.info(
        `[ReconciliationService] Completed in ${duration}ms. Checked: ${totalChecked}, Discrepancies: ${discrepanciesFound}`,
      );
    } catch (err) {
      logger.error("[ReconciliationService] Reconciliation failed: " + (err instanceof Error ? err.message : err));
    }
  }

  /**
   * Reconcile a single operator
   */
  private async reconcileOperator(operator: {
    id: string;
    name: string;
    currentBankCreditBalance: number | null;
  }): Promise<ReconciliationResult> {
    try {
      // Get expected change from bet_logs since last reconciliation
      // If never run, check last 24 hours
      const since = this.lastReconciliationAt
        ? this.lastReconciliationAt
        : new Date(Date.now() - 24 * 60 * 60 * 1000);

      // Calculate expected balance change from bet_logs
      const expectedResult = await db
        .select({
          totalWager: sql<number>`COALESCE(SUM(${betLogs.creditsBet}), 0)`,
          totalWin: sql<number>`COALESCE(SUM(${betLogs.creditsWon}), 0)`,
          netChange: sql<number>`COALESCE(SUM(${betLogs.netCreditDelta}), 0)`,
          count: sql<number>`COUNT(*)`,
        })
        .from(betLogs)
        .where(and(eq(betLogs.operatorId, operator.id), gte(betLogs.createdAt, since)));

      const expectedNetChange = expectedResult[0]?.netChange || 0;
      const betCount = expectedResult[0]?.count || 0;

      const allTimeExpected = await db
        .select({
          totalNetChange: sql<number>`COALESCE(SUM(${betLogs.netCreditDelta}), 0)`,
        })
        .from(betLogs)
        .where(eq(betLogs.operatorId, operator.id));

      const totalExpectedNetChange = allTimeExpected[0]?.totalNetChange || 0;
      const currentBalance = operator.currentBankCreditBalance || 0;
      const actualNetChange = currentBalance;
      const discrepancy = actualNetChange - totalExpectedNetChange;

      return {
        operatorId: operator.id,
        operatorName: operator.name,
        hasDiscrepancy: Math.abs(discrepancy) > this.ALERT_THRESHOLD_CENTS,
        discrepancy,
        expectedNetChange: totalExpectedNetChange,
        actualNetChange,
        recentBetCount: betCount,
        recentNetChange: expectedNetChange,
      };
    } catch (err) {
      logger.error(`[ReconciliationService] Failed to reconcile operator ${operator.id}: ` + (err instanceof Error ? err.message : err));
      return {
        operatorId: operator.id,
        operatorName: operator.name,
        hasDiscrepancy: false,
        discrepancy: 0,
        expectedNetChange: 0,
        actualNetChange: 0,
        recentBetCount: 0,
        recentNetChange: 0,
        error: String(err),
      };
    }
  }

  /**
   * Alert on discrepancy (logs + could integrate with monitoring)
   */
  private alertDiscrepancy(
    operator: { id: string; name: string },
    result: ReconciliationResult,
  ): void {
    const discrepancyDollars = (result.discrepancy / 100).toFixed(2);
    const expectedDollars = (result.expectedNetChange / 100).toFixed(2);
    const actualDollars = (result.actualNetChange / 100).toFixed(2);

    logger.error("╔══════════════════════════════════════════════════════════════╗");
    logger.error("║           OPERATOR BALANCE DISCREPANCY DETECTED              ║");
    logger.error("╚══════════════════════════════════════════════════════════════╝");
    logger.error(`Operator:        ${operator.name} (${operator.id})`);
    logger.error(`Discrepancy:       $${discrepancyDollars}`);
    logger.error(`Expected Balance:  $${expectedDollars}`);
    logger.error(`Actual Balance:    $${actualDollars}`);
    logger.error(`Recent Bets:       ${result.recentBetCount}`);
    logger.error(`Timestamp:         ${new Date().toISOString()}`);
    logger.error("═══════════════════════════════════════════════════════════════");
    logger.error("ACTION REQUIRED: Manual investigation needed.");
    logger.error("Auto-correction is DISABLED for safety.");
    logger.error("═══════════════════════════════════════════════════════════════");

    // TODO: Integrate with your alerting system (Discord, Slack, PagerDuty, etc.)
    // Example: await sendAlert({ type: 'BALANCE_DISCREPANCY', ...result });
  }

  /**
   * Get last reconciliation timestamp
   */
  public getLastReconciliationAt(): Date | null {
    return this.lastReconciliationAt;
  }

  /**
   * Manually trigger reconciliation (for testing/admin)
   */
  public async reconcileNow(): Promise<void> {
    await this.runReconciliation();
  }
}

interface ReconciliationResult {
  operatorId: string;
  operatorName: string;
  hasDiscrepancy: boolean;
  discrepancy: number;
  expectedNetChange: number;
  actualNetChange: number;
  recentBetCount: number;
  recentNetChange: number;
  error?: string;
}

export const reconciliationService = ReconciliationService.getInstance();

/**
 * Post-run validation and statistics reporting.
 */
import { logger } from "@cashflow/api";

interface TableStats {
  [tableName: string]: number;
}

interface HistoricalReport {
  mode: string;
  durationMs: number;
  operatorId: string;
  operatorName: string;
  totalUsers: number;
  totalDeposits: number;
  totalWithdrawals: number;
  totalBets: number;
  totalWins: number;
  rowsInserted: TableStats;
  personaDistribution: Record<string, number>;
  ledgerValid: boolean;
  ledgerErrors: string[];
}

interface LiveReport {
  totalActors: number;
  completedActors: number;
  errorRate: number;
  totalSpins: number;
  totalBet: number;
  totalWon: number;
  avgSessionDurationMs: number;
  errors: { actorId: string; error: string }[];
}

/**
 * Print a historical mode report.
 */
export function printHistoricalReport(report: HistoricalReport): void {
  logger.info("\n" + "=".repeat(60));
  logger.info("📊 HISTORICAL SIMULATION REPORT");
  logger.info("=".repeat(60));
  logger.info(`  Mode:           ${report.mode}`);
  logger.info(`  Duration:       ${(report.durationMs / 1000).toFixed(1)}s`);
  logger.info(`  Operator:       ${report.operatorName} (${report.operatorId})`);
  logger.info("");
  logger.info("  --- Users ---");
  logger.info(`  Total Users:    ${report.totalUsers}`);
  logger.info("");
  logger.info("  Persona Distribution:");
  for (const [persona, count] of Object.entries(report.personaDistribution)) {
    const pct = ((count / report.totalUsers) * 100).toFixed(1);
    logger.info(`    ${persona.padEnd(15)} ${String(count).padStart(4)} (${pct}%)`);
  }
  logger.info("");
  logger.info("  --- Financial ---");
  logger.info(`  Deposits:       ${report.totalDeposits}`);
  logger.info(`  Withdrawals:    ${report.totalWithdrawals}`);
  logger.info(`  Bets:           ${report.totalBets}`);
  logger.info(`  Wins:           ${report.totalWins}`);
  logger.info("");
  logger.info("  --- Rows Inserted ---");
  for (const [table, count] of Object.entries(report.rowsInserted)) {
    logger.info(`    ${table.padEnd(25)} ${count}`);
  }
  logger.info("");
  logger.info("  --- Ledger Validation ---");
  if (report.ledgerValid) {
    logger.info("    ✅ All user ledgers balanced");
  } else {
    logger.error("    ❌ Ledger errors found:");
    for (const err of report.ledgerErrors) {
      logger.error(`      - ${err}`);
    }
  }
  logger.info("=".repeat(60));
}

/**
 * Print a live mode report.
 */
export function printLiveReport(report: LiveReport): void {
  logger.info("\n" + "=".repeat(60));
  logger.info("📊 LIVE SIMULATION REPORT");
  logger.info("=".repeat(60));
  logger.info(`  Total Actors:      ${report.totalActors}`);
  logger.info(`  Completed:         ${report.completedActors}`);
  logger.info(`  Error Rate:        ${(report.errorRate * 100).toFixed(1)}%`);
  logger.info(`  Total Spins:       ${report.totalSpins}`);
  logger.info(`  Total Bet:         ${(report.totalBet / 100).toFixed(2)}`);
  logger.info(`  Total Won:         ${(report.totalWon / 100).toFixed(2)}`);
  logger.info(`  Avg Session:       ${(report.avgSessionDurationMs / 1000).toFixed(1)}s`);
  if (report.errors.length > 0) {
    logger.info("");
    logger.info("  --- Errors ---");
    for (const e of report.errors.slice(0, 20)) {
      logger.info(`    [${e.actorId}] ${e.error}`);
    }
    if (report.errors.length > 20) {
      logger.info(`    ... and ${report.errors.length - 20} more`);
    }
  }
  logger.info("=".repeat(60));
}

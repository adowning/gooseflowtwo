/**
 * Post-run validation and statistics reporting.
 */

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
  console.log("\n" + "=".repeat(60));
  console.log("📊 HISTORICAL SIMULATION REPORT");
  console.log("=".repeat(60));
  console.log(`  Mode:           ${report.mode}`);
  console.log(`  Duration:       ${(report.durationMs / 1000).toFixed(1)}s`);
  console.log(`  Operator:       ${report.operatorName} (${report.operatorId})`);
  console.log("");
  console.log("  --- Users ---");
  console.log(`  Total Users:    ${report.totalUsers}`);
  console.log("");
  console.log("  Persona Distribution:");
  for (const [persona, count] of Object.entries(report.personaDistribution)) {
    const pct = ((count / report.totalUsers) * 100).toFixed(1);
    console.log(`    ${persona.padEnd(15)} ${String(count).padStart(4)} (${pct}%)`);
  }
  console.log("");
  console.log("  --- Financial ---");
  console.log(`  Deposits:       ${report.totalDeposits}`);
  console.log(`  Withdrawals:    ${report.totalWithdrawals}`);
  console.log(`  Bets:           ${report.totalBets}`);
  console.log(`  Wins:           ${report.totalWins}`);
  console.log("");
  console.log("  --- Rows Inserted ---");
  for (const [table, count] of Object.entries(report.rowsInserted)) {
    console.log(`    ${table.padEnd(25)} ${count}`);
  }
  console.log("");
  console.log("  --- Ledger Validation ---");
  if (report.ledgerValid) {
    console.log("    ✅ All user ledgers balanced");
  } else {
    console.log("    ❌ Ledger errors found:");
    for (const err of report.ledgerErrors) {
      console.log(`      - ${err}`);
    }
  }
  console.log("=".repeat(60));
}

/**
 * Print a live mode report.
 */
export function printLiveReport(report: LiveReport): void {
  console.log("\n" + "=".repeat(60));
  console.log("📊 LIVE SIMULATION REPORT");
  console.log("=".repeat(60));
  console.log(`  Total Actors:      ${report.totalActors}`);
  console.log(`  Completed:         ${report.completedActors}`);
  console.log(`  Error Rate:        ${(report.errorRate * 100).toFixed(1)}%`);
  console.log(`  Total Spins:       ${report.totalSpins}`);
  console.log(`  Total Bet:         ${(report.totalBet / 100).toFixed(2)}`);
  console.log(`  Total Won:         ${(report.totalWon / 100).toFixed(2)}`);
  console.log(`  Avg Session:       ${(report.avgSessionDurationMs / 1000).toFixed(1)}s`);
  if (report.errors.length > 0) {
    console.log("");
    console.log("  --- Errors ---");
    for (const e of report.errors.slice(0, 20)) {
      console.log(`    [${e.actorId}] ${e.error}`);
    }
    if (report.errors.length > 20) {
      console.log(`    ... and ${report.errors.length - 20} more`);
    }
  }
  console.log("=".repeat(60));
}

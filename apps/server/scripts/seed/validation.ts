import { logger } from "@cashflow/api";
import { betLogs, db, sql } from "../db";
import type { Bot } from "./bot";
import { assert, SimError } from "./error";

interface UserWithWallet {
  id: string;
  username: string;
  xp: number;
  activeWallet: {
    totalCreditsBet: number;
    totalFiatDeposited: number;
    betCount: number;
  } | null;
}

export async function validateSimulation(
  initialOperatorBalance: number,
  initialGameStats: Map<
    string,
    { totalBets: number; totalBetAmount: number; totalWonAmount: number }
  >,
  initialBetCount: number,
  bots: Bot[],
) {
  logger.info("\n\n📊 Running End-of-Simulation Validation...");

  // 1. Fetch Final State
  const finalOperator = await db.query.operators.findFirst({
    where: { name: "BOT_OP" },
  });

  // STRICT ASSERTION: Operator must exist
  assert(finalOperator, "Final operator state not found");

  const finalGameStats = await db.query.games.findMany({
    columns: {
      id: true,
      name: true,
      totalBets: true,
      totalBetAmount: true,
      totalWonAmount: true,
    },
  });

  const [betCount] = await db.select({ count: sql<number>`count(*)` }).from(betLogs);

  // 5. Calculate Deltas
  const finalBalance = finalOperator.currentBankCreditBalance || 0;
  const balanceDelta = finalBalance - initialOperatorBalance;

  let totalBetsDelta = 0;
  for (const game of finalGameStats) {
    const initial = initialGameStats.get(game.id);
    if (initial) {
      totalBetsDelta += (game.totalBets || 0) - initial.totalBets;
    }
  }

  const betLogDelta = Number(betCount?.count || 0) - initialBetCount;
  if (balanceDelta !== 0) {
    logger.info(`📈 Operator balance moved by ${balanceDelta / 100} credits (${betLogDelta} bets)`);
  }

  // LOGIC CHECK: Game Stats vs Bet Logs
  if (totalBetsDelta !== betLogDelta) {
    throw new SimError("Data Integrity Failure: Game Stats do not match Bet Logs", {
      gameStatsDelta: totalBetsDelta,
      betLogDelta: betLogDelta,
      diff: totalBetsDelta - betLogDelta,
    });
  }

  // LOGIC CHECK: Balance Movement
  if (balanceDelta === 0 && totalBetsDelta > 0) {
    // NOTE: This might be valid if wins == losses exactly, but highly unlikely
    logger.warn("⚠️ WARNING: Operator balance did not move despite bets being placed.");
  }

  // LOGIC CHECK: VIP XP
  // We sample 3 users. If they are way off, we crash.
  const sampleUsers = (await db.query.users.findMany({
    //@ts-expect-error
    where: (u, { inArray }) =>
      inArray(
        u.id,
        bots.slice(0, 3).map((b) => b.id),
      ),
    columns: { id: true, username: true, xp: true },
    with: { activeWallet: true },
  })) as unknown as UserWithWallet[];

  for (const user of sampleUsers) {
    // const userWallet = (user.activeWallet || 0)
    const expectedXp = Math.floor(
      ((user.activeWallet?.totalCreditsBet || 0) + (user.activeWallet?.totalFiatDeposited || 0)) *
        0.1,
    );
    const actualXp = user.xp || 0;

    // Race Condition Check: actualXP should not be significantly HIGHER than expectedXP
    // (If it is, it means wagers were counted for XP but lost in the wallet totals)
    if (actualXp > expectedXp + 5) {
      throw new SimError("VIP XP Calculation Mismatch (Race Condition?)", {
        userId: user.id,
        username: user.username,
        expected: expectedXp,
        actual: actualXp,
        potentialLostWager: (actualXp - expectedXp) * 10,
      });
    }

    // Flooring Drift Check: actualXP should be within drift range of expectedXP
    // Max drift is approx 1 XP per bet (due to floor(amount * 0.1))
    const betCount = user.activeWallet?.betCount || 0;
    const minExpectedXp = expectedXp - betCount - 10; // +10 for safety
    if (actualXp < minExpectedXp) {
      throw new SimError("VIP XP Calculation Mismatch (Under-counting?)", {
        userId: user.id,
        username: user.username,
        expected: expectedXp,
        actual: actualXp,
        betCount,
        minExpected: minExpectedXp,
      });
    }
  }

  logger.info("✅ Validation Passed: Integrity Checks OK.");
}

import fs from "node:fs";
import { logger } from "@cashflow/api";
import type { Bot } from "./bot";
import {
  type UserWeekData,
  WAGE_AGGREGATE_FILE,
  WAGE_TRACKING_FILE,
  type WeeklyAggregate,
} from "./shared";

export function aggregateWeeklyData(allBots: Bot[]): WeeklyAggregate[] {
  const weekMap = new Map<string, UserWeekData[]>();

  for (const bot of allBots) {
    for (const weekData of bot.weeklyStats) {
      const weekKey = weekData.weekStart.toISOString().split("T")[0];
      if (!weekMap.has(weekKey!)) weekMap.set(weekKey!, []);
      weekMap.get(weekKey!)?.push(weekData);
    }
  }

  const aggregates: WeeklyAggregate[] = [];
  for (const [weekStartStr, userWeeks] of weekMap.entries()) {
    const weekStart = new Date(weekStartStr);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const aggregate: WeeklyAggregate = {
      weekStart,
      weekEnd,
      totalUsers: userWeeks.length,
      activeUsers: userWeeks.filter((w) => w.sessionsPlayed > 0).length,
      totalStartingDepositWR: userWeeks.reduce((sum, w) => sum + w.startingDepositWR, 0),
      totalStartingBonusWR: userWeeks.reduce((sum, w) => sum + w.startingBonusWR, 0),
      totalDepositWRAdded: userWeeks.reduce((sum, w) => sum + w.depositWRAdded, 0),
      totalBonusWRAdded: userWeeks.reduce((sum, w) => sum + w.bonusWRAdded, 0),
      totalDepositWRCompleted: userWeeks.reduce((sum, w) => sum + w.depositWRCompleted, 0),
      totalBonusWRCompleted: userWeeks.reduce((sum, w) => sum + w.bonusWRCompleted, 0),
      totalEndingDepositWR: userWeeks.reduce((sum, w) => sum + w.endingDepositWR, 0),
      totalEndingBonusWR: userWeeks.reduce((sum, w) => sum + w.endingBonusWR, 0),
      totalBetsPlaced: userWeeks.reduce((sum, w) => sum + w.totalBetsPlaced, 0),
      totalWins: userWeeks.reduce((sum, w) => sum + w.totalWins, 0),
      totalDepositAmount: userWeeks.reduce((sum, w) => sum + w.totalDepositAmount, 0),
      totalWithdrawalAmount: userWeeks.reduce((sum, w) => sum + w.totalWithdrawalAmount, 0),
      avgDepositWRPerUser: 0,
      avgBonusWRPerUser: 0,
      avgBetsPerUser: 0,
      avgWinsPerUser: 0,
      wageringCompletionRate: 0,
    };

    if (aggregate.totalUsers > 0) {
      aggregate.avgDepositWRPerUser = aggregate.totalStartingDepositWR / aggregate.totalUsers;
      aggregate.avgBonusWRPerUser = aggregate.totalStartingBonusWR / aggregate.totalUsers;
      aggregate.avgBetsPerUser = aggregate.totalBetsPlaced / aggregate.totalUsers;
      aggregate.avgWinsPerUser = aggregate.totalWins / aggregate.totalUsers;
    }

    const totalStartingWR = aggregate.totalStartingDepositWR + aggregate.totalStartingBonusWR;
    const totalCompletedWR = aggregate.totalDepositWRCompleted + aggregate.totalBonusWRCompleted;
    if (totalStartingWR > 0) {
      aggregate.wageringCompletionRate = (totalCompletedWR / totalStartingWR) * 100;
    }

    aggregates.push(aggregate);
  }

  return aggregates.sort((a, b) => a.weekStart.getTime() - b.weekStart.getTime());
}

export function saveWageTrackingData(allBots: Bot[]) {
  const allWeekData: UserWeekData[] = [];
  for (const bot of allBots) {
    for (const weekData of bot.weeklyStats) {
      allWeekData.push(weekData);
    }
  }
  fs.writeFileSync(WAGE_TRACKING_FILE, JSON.stringify(allWeekData, null, 2));
  logger.info(`💾 Saved ${allWeekData.length} user-week data points to ${WAGE_TRACKING_FILE}`);
}

export function saveWageAggregates(aggregates: WeeklyAggregate[]) {
  fs.writeFileSync(WAGE_AGGREGATE_FILE, JSON.stringify(aggregates, null, 2));
  logger.info(`💾 Saved ${aggregates.length} weekly aggregates to ${WAGE_AGGREGATE_FILE}`);
}

export function displayWeeklyAggregates(aggregates: WeeklyAggregate[]) {
  logger.info(
    "\n┌────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐",
  );
  logger.info(
    "│                                                                               WEEKLY WAGE TRACKING AGGREGATES                                                                               │",
  );
  logger.info(
    "├────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┤",
  );

  for (const agg of aggregates) {
    const weekStr = `${agg.weekStart.toISOString().split("T")[0]} to ${agg.weekEnd.toISOString().split("T")[0]}`;
    logger.info(`│ Week: ${weekStr.padEnd(70)} │`);
    logger.info(
      `│   Users: ${agg.totalUsers.toString().padStart(3)} (${agg.activeUsers.toString().padStart(3)} active) | Starting WR: ${((agg.totalStartingDepositWR + agg.totalStartingBonusWR) / 100).toFixed(2).padStart(10)} | Added WR: ${((agg.totalDepositWRAdded + agg.totalBonusWRAdded) / 100).toFixed(2).padStart(10)} │`,
    );
    logger.info(
      `│   Completed WR: ${((agg.totalDepositWRCompleted + agg.totalBonusWRCompleted) / 100).toFixed(2).padStart(12)} | Ending WR: ${((agg.totalEndingDepositWR + agg.totalEndingBonusWR) / 100).toFixed(2).padStart(12)} | Completion Rate: ${agg.wageringCompletionRate.toFixed(1).padStart(6)}% │`,
    );
    logger.info(
      `│   Total Bets: ${(agg.totalBetsPlaced / 100).toFixed(2).padStart(12)} | Total Wins: ${(agg.totalWins / 100).toFixed(2).padStart(12)} | depositLogs: ${(agg.totalDepositAmount / 100).toFixed(2).padStart(12)} | Withdrawals: ${(agg.totalWithdrawalAmount / 100).toFixed(2).padStart(10)} │`,
    );
    logger.info(
      "├────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┤",
    );
  }

  const totalWeeks = aggregates.length;
  const totalUsers = aggregates.reduce((sum, agg) => sum + agg.totalUsers, 0);
  const totalActiveUsers = aggregates.reduce((sum, agg) => sum + agg.activeUsers, 0);
  const avgCompletionRate =
    aggregates.reduce((sum, agg) => sum + agg.wageringCompletionRate, 0) / totalWeeks;
  const totalAllBets = aggregates.reduce((sum, agg) => sum + agg.totalBetsPlaced, 0);
  const totalAllWins = aggregates.reduce((sum, agg) => sum + agg.totalWins, 0);

  logger.info(
    "│ SUMMARY STATISTICS                                                                                                                         │",
  );
  logger.info(
    `│   Total Weeks: ${totalWeeks.toString().padStart(3)} | Total Users: ${totalUsers.toString().padStart(3)} | Active Users: ${totalActiveUsers.toString().padStart(3)} (${((totalActiveUsers / totalUsers) * 100).toFixed(1)}%)                      │`,
  );
  logger.info(
    `│   Avg Completion Rate: ${avgCompletionRate.toFixed(1).padStart(6)}% | Total Bets: ${(totalAllBets / 100).toFixed(2).padStart(12)} | Total Wins: ${(totalAllWins / 100).toFixed(2).padStart(12)} | Net GGR: ${((totalAllBets - totalAllWins) / 100).toFixed(2).padStart(12)} │`,
  );
  logger.info(
    "└────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘",
  );
}

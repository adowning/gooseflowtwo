// =============================================================================
// OPERATOR SERVICE
// Uses OperatorRepository for caching operations
// =============================================================================

import {
  betLogs,
  db,
  type Database,
  depositLogs,
  games,
  type OperatorWithProducts,
  operatorDailyStats,
  operators,
  products,
  repositories,
  users,
  wallets,
  withdrawalLogs,
} from "@cashflow/core";
import { and, desc, eq, gte, lt, sql, sum } from "drizzle-orm";
import type { LogEntry } from "../../utils/logging";
import { logger } from "../../utils/logger";

// =============================================================================
// OPERATOR SERVICE
// =============================================================================

export class OperatorService {
  /**
   * Process batch of spin outcomes for operator stats
   * Updates operator balances and daily statistics
   */
  async processBatchOutcome(entries: LogEntry[], txOrDb?: Database): Promise<void> {
    if (entries.length === 0) return;

    logger.info(`Processing batch outcome for ${entries.length} entries`);

    // Group entries by operator AND date (using entry timestamp for accurate daily stats)
    // This ensures logs from different virtual days get correct daily stats
    const opsByDate = new Map<
      string,
      Map<
        string,
        {
          wager: number;
          win: number;
          realWager: number;
          bonusWager: number;
          count: number;
          netChange: number;
        }
      >
    >();

    for (const entry of entries) {
      // Use entry timestamp for date grouping (supports time-travel in seed scripts)
      const entryDate = new Date(entry.timestamp).toISOString().substring(0, 10);

      if (!opsByDate.has(entry.operatorId)) {
        opsByDate.set(entry.operatorId, new Map());
      }
      const dateMap = opsByDate.get(entry.operatorId);
      if (!dateMap) throw new Error('ouch')
      const current = dateMap.get(entryDate) || {
        wager: 0,
        win: 0,
        realWager: 0,
        bonusWager: 0,
        count: 0,
        netChange: 0,
      };
      current.wager += entry.wagerAmount;
      current.win += entry.creditsWon;
      current.realWager += entry.paidReal;
      current.bonusWager += entry.paidBonus;
      current.count += 1;
      current.netChange += entry.wagerAmount - entry.creditsWon;
      dateMap.set(entryDate, current);
    }

    try {
      const executeUpdate = async (tx: Database) => {
        // Process each operator
        for (const [opId, dateMap] of opsByDate.entries()) {
          // Aggregate totals across all dates for operator balance update
          let totalWagerAllDates = 0;
          let totalWinAllDates = 0;
          let totalRealWagerAllDates = 0;
          let _totalBonusWagerAllDates = 0;
          let _totalCountAllDates = 0;

          for (const stats of dateMap.values()) {
            totalWagerAllDates += stats.wager;
            totalWinAllDates += stats.win;
            totalRealWagerAllDates += stats.realWager;
            _totalBonusWagerAllDates += stats.bonusWager;
            _totalCountAllDates += stats.count;
          }

          const totalNetChange = totalWagerAllDates - totalWinAllDates;
          const totalGgrGross = totalWagerAllDates - totalWinAllDates;
          const ratioReal =
            totalWagerAllDates > 0 ? totalRealWagerAllDates / totalWagerAllDates : 0;
          const totalGgrReal = Math.round(totalGgrGross * ratioReal);
          const totalGgrBonus = totalGgrGross - totalGgrReal;

          // 1. Atomic update of operator balance and performance metrics (once per operator)
          const [updatedOp] = (await tx
            .update(operators)
            .set({
              currentBankCreditBalance: sql`${operators.currentBankCreditBalance} + ${totalNetChange}`,
              currentPlayerLiabilityCredits: sql`${operators.currentPlayerLiabilityCredits} - ${totalNetChange}`,
              weeklyTurnoverCredits: sql`${operators.weeklyTurnoverCredits} + ${totalWagerAllDates}`,
              weeklyPayoutCredits: sql`${operators.weeklyPayoutCredits} + ${totalWinAllDates}`,
              weeklyNetGgrCredits: sql`${operators.weeklyNetGgrCredits} + ${totalGgrGross}`,
              weeklyGgrRealCredits: sql`${operators.weeklyGgrRealCredits} + ${totalGgrReal}`,
              weeklyGgrBonusCredits: sql`${operators.weeklyGgrBonusCredits} + ${totalGgrBonus}`,
              updatedAt: sql`now()`,
            })
            .where(eq(operators.id, opId))
            .returning({
              currentBankCreditBalance: operators.currentBankCreditBalance,
            })) as {
              currentBankCreditBalance: number;
            }[];

          if (!updatedOp) continue;

          // Invalidate cache
          await repositories.operator.getCacheClient().invalidate([opId]);

          // 2. Upsert Daily Stats for each date
          for (const [dateStr, stats] of dateMap.entries()) {
            const totalWager = Math.round(stats.wager);
            const totalWin = Math.round(stats.win);
            const netChange = totalWager - totalWin;

            const ggrGross = totalWager - totalWin;
            const ratioReal = stats.wager > 0 ? stats.realWager / stats.wager : 0;
            const batchGgrReal = Math.round(ggrGross * ratioReal);
            const batchGgrBonus = ggrGross - batchGgrReal;

            // For daily stats, we track the balance at the time of this batch
            // Since we process in order, the ending balance from previous updates
            // becomes the beginning balance for this date's stats
            const finalBalance = updatedOp.currentBankCreditBalance;
            const calculatedBeginning = finalBalance - netChange;

            await tx
              .insert(operatorDailyStats)
              .values({
                operatorId: opId,
                date: dateStr,
                totalTurnoverCredits: totalWager,
                totalPayoutCredits: totalWin,
                ggrGrossCredits: ggrGross,
                ggrRealCredits: batchGgrReal,
                ggrBonusCredits: batchGgrBonus,
                totalBets: stats.count,
                beginningBankBalance: calculatedBeginning,
                endingBankBalance: finalBalance,
                updatedAt: new Date(),
              })
              .onConflictDoUpdate({
                target: [operatorDailyStats.operatorId, operatorDailyStats.date],
                set: {
                  totalTurnoverCredits: sql`${operatorDailyStats.totalTurnoverCredits} + ${totalWager}`,
                  totalPayoutCredits: sql`${operatorDailyStats.totalPayoutCredits} + ${totalWin}`,
                  ggrGrossCredits: sql`${operatorDailyStats.ggrGrossCredits} + ${ggrGross}`,
                  ggrRealCredits: sql`${operatorDailyStats.ggrRealCredits} + ${batchGgrReal}`,
                  ggrBonusCredits: sql`${operatorDailyStats.ggrBonusCredits} + ${batchGgrBonus}`,
                  totalBets: sql`${operatorDailyStats.totalBets} + ${stats.count}`,
                  endingBankBalance: finalBalance,
                  updatedAt: sql`now()`,

                  beginningBankBalance: sql`
                      CASE 
                          WHEN ${operatorDailyStats.totalBets} = 0 THEN ${calculatedBeginning}
                          ELSE ${operatorDailyStats.beginningBankBalance}
                      END
                    `,
                },
              });
          }
        }
      };

      if (txOrDb) {
        await executeUpdate(txOrDb);
      } else {
        await db.transaction(async (tx) => {
          await executeUpdate(tx);
        });
      }
    } catch (err) {
      logger.error("[Operator] Batch update failed: " + (err instanceof Error ? err.message : err));
      // Re-throw so the caller (LoggingService) knows it failed!
      throw err;
    }
  }

  /**
   * Get operator by ID
   */
  async getOperator(operatorId: string): Promise<OperatorWithProducts | null> {
    return repositories.operator.findById(operatorId);
  }

  /**
   * Process single spin outcome (convenience method)
   */
  async processSpinOutcome(_operatorId: string, _netChange: number): Promise<void> {
    // Update operator balance through direct DB update
    // The cache will be invalidated in processBatchOutcome
    logger.warn(
      "[OperatorService] processSpinOutcome is deprecated, use processBatchOutcome instead",
    );
  }

  // =========================================================================
  // READ PATH — Operator Info & Financial Summary
  // Extracted from: cashier.ts getOperatorInfo, financial.ts getOperator
  // =========================================================================

  /**
   * Get operator info for cashier display (name, bank balance, liability)
   * Extracted from: cashier.ts getOperatorInfo
   */
  async getOperatorInfo(operatorId: string) {
    const operator = await db.query.operators.findFirst({
      where: { id: operatorId },
      with: {
        products: true,
      },
    });

    if (!operator) return null;

    return {
      id: operator.id,
      name: operator.name,
      currentBankCreditBalance: Number(operator.currentBankCreditBalance) / 100,
      currentPlayerLiabilityCredits: Number(operator.currentPlayerLiabilityCredits) / 100,
      products: operator.products,
    };
  }

  /**
   * Upsert a product (create or update)
   */
  async upsertProduct(
    operatorId: string,
    productData: {
      id?: string;
      title: string;
      priceInCents: number;
      amountToReceiveInCredits: number;
      bonusTotalInCredits?: number;
      bonusSpins?: number;
      image?: string;
      targeting?: string;
      minDeposits?: number;
      availability?: string;
      themeColor?: string;
      isActive?: boolean;
      isFeatured?: boolean;
    },
  ) {
    const now = new Date();

    if (productData.id) {
      // Update existing product
      const [updated] = await db
        .update(products)
        .set({
          title: productData.title,
          priceInCents: productData.priceInCents,
          amountToReceiveInCredits: productData.amountToReceiveInCredits,
          bonusTotalInCredits: productData.bonusTotalInCredits ?? 0,
          bonusSpins: productData.bonusSpins ?? 0,
          image: productData.image,
          targeting: productData.targeting ?? "all",
          minDeposits: productData.minDeposits ?? 0,
          availability: productData.availability ?? "both",
          themeColor: productData.themeColor ?? "purple",
          isActive: productData.isActive ?? true,
          isFeatured: productData.isFeatured ?? false,
          updatedAt: now,
        })
        .where(eq(products.id, productData.id))
        .returning();

      return updated;
    } else {
      // Create new product
      const [created] = await db
        .insert(products)
        .values({
          title: productData.title,
          operatorId,
          priceInCents: productData.priceInCents,
          amountToReceiveInCredits: productData.amountToReceiveInCredits,
          bonusTotalInCredits: productData.bonusTotalInCredits ?? 0,
          bonusSpins: productData.bonusSpins ?? 0,
          image: productData.image,
          targeting: productData.targeting ?? "all",
          minDeposits: productData.minDeposits ?? 0,
          availability: productData.availability ?? "both",
          themeColor: productData.themeColor ?? "purple",
          isActive: productData.isActive ?? true,
          isFeatured: productData.isFeatured ?? false,
        })
        .returning();

      return created;
    }
  }

  /**
   * Get operator financial summary with weekly GGR and player liability
   * Extracted from: financial.ts getOperator
   */
  async getFinancialSummary() {
    const operatorResult = await db.select().from(operators).limit(1);
    const operator = operatorResult[0];
    if (!operator) return null;

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const weeklyBetLogsResult = await db
      .select({
        totalCreditsBet: sql<number>`sum(${betLogs.creditsBet})`.mapWith(Number),
        totalCreditsWon: sql<number>`sum(${betLogs.creditsWon})`.mapWith(Number),
      })
      .from(betLogs)
      .where(sql`${betLogs.createdAt} >= ${sevenDaysAgo}`);

    const weeklyStats = weeklyBetLogsResult[0];
    const weeklyTurnoverCredits = weeklyStats?.totalCreditsBet ?? 0;
    const weeklyPayoutCredits = weeklyStats?.totalCreditsWon ?? 0;
    const weeklyNetGgrCredits = weeklyTurnoverCredits - weeklyPayoutCredits;

    const playerLiability = await db
      .select({
        totalCreditBalance: sql<number>`sum(${wallets.creditBalance})`.mapWith(Number),
      })
      .from(wallets);

    const currentPlayerLiabilityCredits = playerLiability[0]?.totalCreditBalance ?? 0;

    return {
      operator: {
        ...operator,
        weeklyTurnoverCredits,
        weeklyPayoutCredits,
        weeklyNetGgrCredits,
        currentPlayerLiabilityCredits,
      },
    };
  }

  // =========================================================================
  // READ PATH — Operator Dashboard Overview
  // Extracted from: routers/operators.ts getOverview handler
  // =========================================================================

  /**
   * Returns all data needed for the operator dashboard overview page.
   * Computes metrics, game stats, traffic bars, recent activity, big wins,
   * game sparklines, and player directory.
   */
  async getOverview(operatorId: string) {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfYesterday = new Date(startOfDay);
    startOfYesterday.setDate(startOfDay.getDate() - 1);
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // --- 0. Get operator ID for filtering (handle case where it's passed or use default) ---
    const opId = operatorId || "";

    // --- 1. Metrics (Real Data + Trends) ---
    const formatK = (num: number) =>
      `$${(num / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })}k`;

    // Daily GGR (Today)
    const todayGgrResult = await db
      .select({
        totalWager: sum(betLogs.creditsBet),
        totalWin: sum(betLogs.creditsWon),
      })
      .from(betLogs)
      .where(gte(betLogs.createdAt, startOfDay));

    const todayGGR =
      (Number(todayGgrResult[0]?.totalWager || 0) - Number(todayGgrResult[0]?.totalWin || 0)) / 100;

    // Daily Deposits (Today)
    const todayDepositsResult = await db
      .select({ total: sum(depositLogs.amountPaidInCents) })
      .from(depositLogs)
      .where(and(gte(depositLogs.createdAt, startOfDay), eq(depositLogs.status, "completed")));

    const todayDeposits = Number(todayDepositsResult[0]?.total || 0) / 100;

    // Active Players (Last 24h)
    const activePlayersResult = await db.execute(sql`
      SELECT COUNT(DISTINCT user_id) as count
      FROM bet_logs
      WHERE created_at >= ${twentyFourHoursAgo.toISOString()}
    `);
    const activePlayers = Number(activePlayersResult[0]?.count || 0);

    // Trends (Compare to Yesterday)
    const yesterdayGgrResult = await db
      .select({
        totalWager: sum(betLogs.creditsBet),
        totalWin: sum(betLogs.creditsWon),
      })
      .from(betLogs)
      .where(and(gte(betLogs.createdAt, startOfYesterday), lt(betLogs.createdAt, startOfDay)));

    const yesterdayGGR =
      (Number(yesterdayGgrResult[0]?.totalWager || 0) -
        Number(yesterdayGgrResult[0]?.totalWin || 0)) /
      100;

    const yesterdayDepositsResult = await db
      .select({ total: sum(depositLogs.amountPaidInCents) })
      .from(depositLogs)
      .where(
        and(
          gte(depositLogs.createdAt, startOfYesterday),
          lt(depositLogs.createdAt, startOfDay),
          eq(depositLogs.status, "completed"),
        ),
      );

    const yesterdayDeposits = Number(yesterdayDepositsResult[0]?.total || 0) / 100;

    const calculateTrend = (current: number, previous: number) => {
      if (previous === 0) return current > 0 ? "+100% ↑" : "0% -";
      const percent = ((current - previous) / previous) * 100;
      return `${percent > 0 ? "+" : ""}${percent.toFixed(0)}% ${percent > 0 ? "↑" : "↓"}`;
    };

    const ggrTrend = calculateTrend(todayGGR, yesterdayGGR);
    const depositsTrend = calculateTrend(todayDeposits, yesterdayDeposits);

    const metrics = [
      {
        label: "Daily GGR",
        value: formatK(todayGGR),
        trend: ggrTrend,
        trendColor: ggrTrend.includes("+") ? "text-accent-green" : "text-accent-pink",
        cardClass: "neon-card-green",
        textClass: "text-accent-green",
      },
      {
        label: "Deposits",
        value: formatK(todayDeposits),
        trend: depositsTrend,
        trendColor: depositsTrend.includes("+") ? "text-accent-green" : "text-accent-pink",
        cardClass: "neon-card-pink",
        textClass: "text-accent-pink",
      },
      {
        label: "Active",
        value: activePlayers.toLocaleString(),
        trend: "Stable",
        trendColor: "text-white/40",
        cardClass: "neon-card-yellow",
        textClass: "text-accent-yellow",
      },
    ];

    // --- 2. Game Stats (Real Wager Volume by Category) ---
    const gameStatsResult = await db
      .select({
        category: games.category,
        volume: sum(betLogs.creditsBet),
      })
      .from(betLogs)
      .innerJoin(games, eq(betLogs.gameId, games.id))
      .where(gte(betLogs.createdAt, twentyFourHoursAgo))
      .groupBy(games.category);

    const totalVolume = gameStatsResult.reduce((acc, curr) => acc + Number(curr.volume), 0);

    const categoryColors: Record<string, string> = {
      slots: "text-accent-pink",
      live: "text-accent-green",
      arcade: "text-accent-yellow",
      table: "text-accent-blue",
    };

    let gameStats = gameStatsResult
      .map((stat) => ({
        name: (stat.category?.charAt(0).toUpperCase() || "") + (stat.category?.slice(1) || ""),
        value: totalVolume > 0 ? Math.round((Number(stat.volume) / totalVolume) * 100) : 0,
        colorClass: categoryColors[stat.category || ""] || "text-white",
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 3);

    if (gameStats.length === 0) {
      gameStats = [
        { name: "Slots", value: 0, colorClass: "text-accent-pink" },
        { name: "Live", value: 0, colorClass: "text-accent-green" },
        { name: "Arcade", value: 0, colorClass: "text-accent-yellow" },
      ];
    }

    // --- 3. Traffic Data (Last 24h by hour) ---
    const trafficQuery = sql`
      SELECT
          extract(hour from created_at) as hour,
          count(*) as count
      FROM bet_logs
      WHERE created_at >= ${twentyFourHoursAgo.toISOString()}
      GROUP BY 1
      ORDER BY 1 ASC
    `;
    const trafficResult = await db.execute(trafficQuery);
    const trafficMap = new Map<number, number>();
    (trafficResult as unknown[]).forEach((r) => {
      const row = r as { hour: unknown; count: unknown };
      trafficMap.set(Number(row.hour), Number(row.count));
    });

    const trafficDataArr = [];
    const currentHour = now.getHours();
    for (let i = 23; i >= 0; i--) {
      let h = currentHour - i;
      if (h < 0) h += 24;
      trafficDataArr.push({ hour: h, count: trafficMap.get(h) || 0 });
    }

    const maxTraffic = Math.max(...trafficDataArr.map((d) => d.count), 1);
    const trafficData = trafficDataArr.map((d) => ({
      height: `${Math.round((d.count / maxTraffic) * 100)}%`,
      highlight: d.count > maxTraffic * 0.8 && d.count > 0,
    }));

    // --- 3.5. Revenue Flow (Hourly Revenue + Winnings for last 24h) ---
    const revenueQuery = sql`
      SELECT
          extract(hour from created_at) as hour,
          sum(credits_bet) as revenue,
          sum(credits_won) as winnings
      FROM bet_logs
      WHERE created_at >= ${twentyFourHoursAgo.toISOString()}
      GROUP BY 1
      ORDER BY 1 ASC
    `;
    const revenueResult = await db.execute(revenueQuery);
    const revenueMap = new Map<number, { revenue: number; winnings: number }>();
    (revenueResult as unknown[]).forEach((r) => {
      const row = r as { hour: unknown; revenue: unknown; winnings: unknown };
      revenueMap.set(Number(row.hour), {
        revenue: Number(row.revenue),
        winnings: Number(row.winnings),
      });
    });

    const revenueFlowArr = [];
    for (let i = 23; i >= 0; i--) {
      let h = currentHour - i;
      if (h < 0) h += 24;
      const data = revenueMap.get(h) || { revenue: 0, winnings: 0 };
      revenueFlowArr.push({
        hour: h,
        revenue: data.revenue / 100,
        winnings: data.winnings / 100,
      });
    }

    const maxRevenue = Math.max(...revenueFlowArr.map((d) => d.revenue), 1);
    const maxWinnings = Math.max(...revenueFlowArr.map((d) => d.winnings), 1);
    const revenueFlow = revenueFlowArr.map((d) => ({
      revenue: d.revenue,
      winnings: d.winnings,
      revenueHeight: `${Math.round((d.revenue / maxRevenue) * 100)}%`,
      winningsHeight: `${Math.round((d.winnings / maxWinnings) * 100)}%`,
    }));

    // --- 4. Recent Activity (Deposits AND Withdrawals) ---
    const recentDeposits = await db
      .select({
        id: depositLogs.id,
        user: users.username,
        amount: depositLogs.amountPaidInCents,
        createdAt: depositLogs.createdAt,
        avatar: users.avatar,
        type: sql<string>`'deposit'`,
      })
      .from(depositLogs)
      .leftJoin(users, eq(depositLogs.userId, users.id))
      .where(eq(depositLogs.status, "completed"))
      .orderBy(desc(depositLogs.createdAt))
      .limit(10);

    const recentWithdrawals = await db
      .select({
        id: withdrawalLogs.id,
        user: users.username,
        amount: withdrawalLogs.amountCents,
        createdAt: withdrawalLogs.createdAt,
        avatar: users.avatar,
        type: sql<string>`'withdrawal'`,
      })
      .from(withdrawalLogs)
      .leftJoin(users, eq(withdrawalLogs.userId, users.id))
      .where(eq(withdrawalLogs.status, "completed"))
      .orderBy(desc(withdrawalLogs.createdAt))
      .limit(10);

    const combinedActivity = [...recentDeposits, ...recentWithdrawals]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 10);

    const recentActivity = combinedActivity.map((act, i) => ({
      id: i + 1,
      user: act.user || "Unknown",
      type: act.type as "deposit" | "withdrawal",
      desc: act.type === "deposit" ? "Deposited" : "Withdrew",
      time: act.createdAt.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      amount: `${act.type === "deposit" ? "+" : "-"}${(Number(act.amount) / 100).toFixed(2)}`,
      img: this.getAvatarUrl(act.avatar),
      initials: act.user ? act.user.substring(0, 2).toUpperCase() : "??",
    }));

    // --- 5. Feed Items (Real Big Wins) ---
    const bigWins = await db
      .select({
        id: betLogs.id,
        user: users.username,
        game: betLogs.gameName,
        wager: betLogs.creditsBet,
        win: betLogs.creditsWon,
        createdAt: betLogs.createdAt,
        avatar: users.avatar,
        userId: users.id,
      })
      .from(betLogs)
      .leftJoin(users, eq(betLogs.userId, users.id))
      .where(and(gte(betLogs.createdAt, twentyFourHoursAgo), gte(betLogs.creditsWon, 10000)))
      .orderBy(desc(betLogs.createdAt))
      .limit(7);

    const feedItems = bigWins.map((w, i) => {
      const isJackpot = w.win > 100000;
      return {
        id: i + 1,
        type: (isJackpot ? "jackpot" : "win") as "jackpot" | "win",
        label: isJackpot ? "Jackpot" : undefined,
        user: w.user || "Unknown",
        time: w.createdAt.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        amount: `$${(w.win / 100).toFixed(0)}`,
        game: w.game,
        img: this.getAvatarUrl(w.avatar),
        initials: w.user ? w.user.substring(0, 2).toUpperCase() : undefined,
        icon: isJackpot ? "workspace_premium" : "trending_up",
        userId: w.userId,
      };
    });

    // --- 6. Games List (Sparklines + Active Users) ---
    const topGames = await db.select().from(games).orderBy(desc(games.totalBetAmount)).limit(5);

    const gamesList = await Promise.all(
      topGames.map(async (g, index) => {
        const sparkQuery = sql`
          SELECT
              extract(hour from created_at) as hour,
              sum(credits_bet) as vol
          FROM bet_logs
          WHERE game_id = ${g.id} AND created_at >= ${twentyFourHoursAgo.toISOString()}
          GROUP BY 1
          ORDER BY 1 ASC
        `;
        const sparkResult = await db.execute(sparkQuery);
        const sparkMap = new Map<number, number>();
        (sparkResult as unknown[]).forEach((r) => {
          const row = r as { hour: unknown; vol: unknown };
          sparkMap.set(Number(row.hour), Number(row.vol));
        });

        const chartData = [];
        for (let i = 9; i >= 0; i--) {
          let h = currentHour - i;
          if (h < 0) h += 24;
          chartData.push(Number(sparkMap.get(h) || 0) / 100);
        }

        const thirtyMinsAgo = new Date(now.getTime() - 30 * 60 * 1000);
        const activeResult = await db.execute(sql`
          SELECT count(distinct user_id) as count
          FROM bet_logs
          WHERE game_id = ${g.id} AND created_at >= ${thirtyMinsAgo.toISOString()}
        `);
        const activeCount = Number(activeResult[0]?.count || 0);

        const categoryIcons: Record<string, string> = {
          slots: "casino",
          live: "videocam",
          arcade: "joystick",
          table: "style",
        };

        // Cycle through colors: blue, green, yellow, purple
        const colors = [
          {
            color: "accent-blue",
            stroke: "#3b82f6",
            borderClass: "neon-border-blue",
          },
          {
            color: "accent-green",
            stroke: "#22c55e",
            borderClass: "neon-border-green",
          },
          {
            color: "accent-yellow",
            stroke: "#eab308",
            borderClass: "neon-border-gold",
          },
          {
            color: "accent-purple",
            stroke: "#a855f7",
            borderClass: "neon-border-purple",
          },
        ];
        const colorIndex = index % colors.length;
        const theme = colors[colorIndex]!;

        return {
          ...g,
          active: activeCount,
          icon: categoryIcons[g.category || "slots"] || "casino",
          img: `https://images.cashflowcasino.com/${g.name}.webp`,
          color: theme.color,
          stroke: theme.stroke,
          borderClass: theme.borderClass,
          chartData: chartData.length > 0 ? chartData : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          totalBet: `$${((g.totalBetAmount || 0) / 100).toLocaleString()}`,
          payout: `$${((g.totalWonAmount || 0) / 100).toLocaleString()}`,
          highlight: false,
        };
      }),
    );
    if (gamesList[0]) gamesList[0].highlight = true;

    // --- 7. Live Players (Currently online users based on isOnline flag)
    const liveUsersCondition = opId
      ? and(eq(users.status, "ONLINE"), eq(users.activeOperatorId, opId))
      : eq(users.status, "ONLINE");
    const liveUsersResult = await db
      .select({
        count: sql<number>`count(*)::int`,
      })
      .from(users)
      .where(liveUsersCondition);
    const livePlayers = Number(liveUsersResult[0]?.count || 0);

    // --- 8. Player Directory ---
    const recentPlayers = await db
      .select({
        id: users.id,
        name: users.username,
        credits: wallets.creditBalance,
        avatar: users.avatar,
        lastActivity: users.lastActivity,
        status: users.status,
      })
      .from(users)
      .leftJoin(wallets, eq(users.id, wallets.userId))
      .orderBy(desc(users.lastActivity));

    const playerDirectory = recentPlayers.map((p) => ({
      id: p.id,
      name: p.name || "Unknown",
      credits: ((p.credits || 0) / 100).toLocaleString(),
      img: this.getAvatarUrl(p.avatar) || "",
      lastActivity: p.lastActivity,
      status: p.status,
      statusColor: "bg-brand-cyan",
    }));
    playerDirectory.sort((a, b) => Number(b.lastActivity) - Number(a.lastActivity));
    return {
      metrics,
      gameStats,
      trafficData,
      revenueFlow,
      recentActivity,
      feedItems,
      gamesList,
      playerDirectory,
      livePlayers,
    };
  }

  async getWithdrawals(limit = 20) {
    const withdrawals = await db
      .select({
        id: withdrawalLogs.id,
        user: users.username,
        amount: withdrawalLogs.amountCents,
        createdAt: withdrawalLogs.createdAt,
        avatar: users.avatar,
        status: withdrawalLogs.status,
      })
      .from(withdrawalLogs)
      .leftJoin(users, eq(withdrawalLogs.userId, users.id))
      .orderBy(desc(withdrawalLogs.createdAt))
      .limit(limit);

    return withdrawals.map((w, i) => ({
      id: i + 1,
      user: w.user || "Unknown",
      type: "withdrawal" as const,
      desc: "Withdrew",
      time: w.createdAt.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      amount: `- ${(Number(w.amount) / 100).toFixed(2)}`,
      img: this.getAvatarUrl(w.avatar),
      initials: w.user ? w.user.substring(0, 2).toUpperCase() : "??",
      status: w.status,
    }));
  }

  async getDeposits(limit = 20) {
    const deposits = await db
      .select({
        id: depositLogs.id,
        user: users.username,
        amount: depositLogs.amountPaidInCents,
        createdAt: depositLogs.createdAt,
        avatar: users.avatar,
        status: depositLogs.status,
      })
      .from(depositLogs)
      .leftJoin(users, eq(depositLogs.userId, users.id))
      .orderBy(desc(depositLogs.createdAt))
      .limit(limit);

    return deposits.map((d, i) => ({
      id: i + 1,
      user: d.user || "Unknown",
      type: "deposit" as const,
      desc: "Deposited",
      time: d.createdAt.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      amount: `+ ${(Number(d.amount) / 100).toFixed(2)}`,
      img: this.getAvatarUrl(d.avatar),
      initials: d.user ? d.user.substring(0, 2).toUpperCase() : "??",
      status: d.status,
    }));
  }

  async getBiggestWins(limit = 20) {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const wins = await db
      .select({
        id: betLogs.id,
        user: users.username,
        game: betLogs.gameName,
        wager: betLogs.creditsBet,
        win: betLogs.creditsWon,
        createdAt: betLogs.createdAt,
        avatar: users.avatar,
      })
      .from(betLogs)
      .leftJoin(users, eq(betLogs.userId, users.id))
      .where(and(gte(betLogs.createdAt, sevenDaysAgo), gte(betLogs.creditsWon, 1000)))
      .orderBy(desc(betLogs.creditsWon))
      .limit(limit);

    return wins.map((w, i) => ({
      id: i + 1,
      user: w.user || "Unknown",
      game: w.game,
      wager: (Number(w.wager) / 100).toFixed(2),
      win: `$${(Number(w.win) / 100).toLocaleString()}`,
      time: w.createdAt.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      img: this.getAvatarUrl(w.avatar),
      initials: w.user ? w.user.substring(0, 2).toUpperCase() : "??",
      multiplier: Number(w.wager) > 0 ? (Number(w.win) / Number(w.wager)).toFixed(1) : "0",
    }));
  }

  async getLuckiestWins(limit = 20) {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const wins = await db
      .select({
        id: betLogs.id,
        user: users.username,
        game: betLogs.gameName,
        wager: betLogs.creditsBet,
        win: betLogs.creditsWon,
        createdAt: betLogs.createdAt,
        avatar: users.avatar,
      })
      .from(betLogs)
      .leftJoin(users, eq(betLogs.userId, users.id))
      .where(
        and(
          gte(betLogs.createdAt, sevenDaysAgo),
          gte(betLogs.creditsWon, 1000),
          gte(betLogs.creditsBet, 100),
        ),
      )
      .orderBy(desc(sql`${betLogs.creditsWon}::float / ${betLogs.creditsBet}::float`))
      .limit(limit);

    return wins.map((w, i) => ({
      id: i + 1,
      user: w.user || "Unknown",
      game: w.game,
      wager: (Number(w.wager) / 100).toFixed(2),
      win: `$${(Number(w.win) / 100).toLocaleString()}`,
      time: w.createdAt.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      img: this.getAvatarUrl(w.avatar),
      initials: w.user ? w.user.substring(0, 2).toUpperCase() : "??",
      multiplier: Number(w.wager) > 0 ? (Number(w.win) / Number(w.wager)).toFixed(1) : "0",
    }));
  }

  private getAvatarUrl(avatar: string | null): string | null {
    if (!avatar) return null;
    if (avatar.startsWith("http")) return avatar;
    if (avatar.startsWith("/images/")) return avatar;
    return `/images/avatars/${avatar}`;
  }
}

export const operatorService = new OperatorService();

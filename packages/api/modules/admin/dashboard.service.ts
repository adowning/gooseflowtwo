/**
 * Dashboard Service
 *
 * Extracted from: routers/dashboard.routes.ts + routers/dashboard-stream.routes.ts
 * All dashboard data queries and business logic live here.
 * Routes are thin handlers that validate input and delegate to this service.
 */

import { ORPCError } from "@orpc/client";
import {
  and,
  betLogs,
  count,
  db,
  depositLogs,
  desc,
  eq,
  games,
  gte,
  ne,
  operators,
  sql,
  sum,
  users,
  wallets,
  withdrawalLogs,
} from "../../";
import { vipService } from "../vip/vip.service";

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

interface RawGameHistoryRow {
  id: string;
  gameName: string | null;
  creditsBet: number | null;
  creditsWon: number | null;
  createdAt: Date | string | null;
}

/**
 * Formats a raw bet_logs row into the game-history shape consumed by the dashboard UI.
 * Used by both getPlayerDetail (recent 10) and getGameHistory (paginated).
 */
function formatGameHistoryEntry(game: RawGameHistoryRow) {
  const date = new Date(game.createdAt || new Date());
  const isWin = (game.creditsWon || 0) > (game.creditsBet || 0);
  const payout = isWin
    ? `$${(((game.creditsWon || 0) - (game.creditsBet || 0)) / 100).toFixed(2)}`
    : `$${((game.creditsBet || 0) / 100).toFixed(2)}`;

  return {
    id: game.id,
    gameName: game.gameName || "Unknown",
    gameImage: `https://images.cashflowcasino.com/${game.gameName}.webp`,
    date: date.toLocaleDateString(),
    time: date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    betAmount: `$${((game.creditsBet || 0) / 100).toFixed(2)}`,
    payout,
    status: isWin ? ("win" as const) : ("loss" as const),
    multiplier: isWin
      ? `+${((((game.creditsWon || 0) - (game.creditsBet || 0)) / (game.creditsBet || 1)) * 100).toFixed(0)}%`
      : undefined,
  };
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

class DashboardService {
  // -----------------------------------------------------------------------
  // GET /api/dashboard — main overview
  // -----------------------------------------------------------------------
  async getDashboardData() {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // --- 1. Stats Cards ---

    // Total GGR (Last 7 Days)
    const ggrResult = await db
      .select({
        totalWager: sum(betLogs.creditsBet),
        totalWin: sum(betLogs.creditsWon),
      })
      .from(betLogs)
      .where(gte(betLogs.createdAt, sevenDaysAgo));

    const totalGGR =
      (Number(ggrResult[0]?.totalWager || 0) - Number(ggrResult[0]?.totalWin || 0)) / 100;

    // Active Players (Last 7 Days)
    const activePlayersResult = await db.execute(sql`
      SELECT COUNT(DISTINCT user_id) as count
      FROM bet_logs
      WHERE created_at >= ${sevenDaysAgo.toISOString()}
    `);
    const activePlayers = Number(activePlayersResult[0]?.count || 0);

    // New Users (Last 7 Days)
    const newUsersResult = await db
      .select({ count: count(users.id) })
      .from(users)
      .where(sql`${users.createdAt} >= ${sevenDaysAgo.toISOString()}`);
    const newUsers = Number(newUsersResult[0]?.count || 0);

    // Total Deposits (Last 7 Days)
    const totalDepositsResult = await db
      .select({ total: sum(depositLogs.amountPaidInCents) })
      .from(depositLogs)
      .where(and(gte(depositLogs.createdAt, sevenDaysAgo), eq(depositLogs.status, "completed")));
    const totalDeposits = Number(totalDepositsResult[0]?.total || 0) / 100;

    // --- 2. Top Games by GGR ---
    const topGamesData = await db
      .select({
        name: betLogs.gameName,
        totalWager: sum(betLogs.creditsBet),
        totalWin: sum(betLogs.creditsWon),
      })
      .from(betLogs)
      .groupBy(betLogs.gameName)
      .orderBy(desc(sql`sum(credits_bet) - sum(credits_won)`))
      .limit(5);

    const formattedTopGames = topGamesData.map((g) => ({
      name: g.name,
      ggr: (Number(g.totalWager) - Number(g.totalWin)) / 100,
    }));

    // --- 3. Recent Activities ---
    const recentBets = await db
      .select({
        id: betLogs.id,
        userId: betLogs.userId,
        creditsWon: betLogs.creditsWon,
        creditsBet: betLogs.creditsBet,
        username: users.username,
        gameName: betLogs.gameName,
        wager: betLogs.creditsBet,
        win: betLogs.creditsWon,
        createdAt: betLogs.createdAt,
      })
      .from(betLogs)
      .leftJoin(users, eq(betLogs.userId, users.id))
      .orderBy(desc(betLogs.createdAt))
      .limit(5);

    const recentActivities = recentBets.map((bet) => ({
      id: bet.id,
      user: bet.userId,
      activity: "BET",
      description:
        bet.creditsWon > bet.creditsBet
          ? `won $${((bet.creditsWon - bet.creditsBet) / 100).toFixed(2)} on ${bet.gameName}`
          : `bet $${(bet.creditsBet / 100).toFixed(2)} on ${bet.gameName}`,
      timestamp: bet.createdAt,
      status: "COMPLETED",
    }));

    // --- 4. Bonus Breakdown ---
    const bonusData = await db
      .select({
        type: depositLogs.status,
        bonusAmountReceivedInCents: sum(depositLogs.bonusAmountReceivedInCents),
      })
      .from(depositLogs)
      .groupBy(depositLogs.status);

    const bonusBreakdownData = bonusData.map((b) => ({
      value: Number(b.bonusAmountReceivedInCents) / 100,
      name: "depositBonus",
    }));

    // --- 5. Recent Transactions ---
    const recentDeposits = await db
      .select({
        id: depositLogs.id,
        username: users.username,
        amountPaidInCents: depositLogs.amountPaidInCents,
        status: depositLogs.status,
        createdAt: depositLogs.createdAt,
      })
      .from(depositLogs)
      .leftJoin(users, eq(depositLogs.userId, users.id))
      .where(eq(depositLogs.status, "completed"))
      .orderBy(desc(depositLogs.createdAt))
      .limit(5);

    const formattedTransactions = recentDeposits.map((t) => ({
      id: t.id,
      user: t.username,
      type: "DEPOSIT",
      amount: t.amountPaidInCents / 100,
      status: t.status,
      timestamp: t.createdAt,
    }));

    // --- 6. Latest Users ---
    const latestUsersList = await db
      .select({
        username: users.username,
        avatar: users.avatar,
        balance: wallets.creditBalance,
        totalDeposited: wallets.totalFiatDeposited,
        totalCreditsBet: wallets.totalCreditsBet,
        createdAt: users.createdAt,
      })
      .from(users)
      .leftJoin(wallets, eq(users.id, wallets.userId))
      .orderBy(desc(users.createdAt))
      .limit(5);

    const formattedLatestUsers = latestUsersList.map((u) => ({
      username: u.username,
      img: u.avatar || "avatar-03.avif",
      deposit: (u.totalDeposited || 0) / 100,
      bonus: 0,
      bets: (u.totalCreditsBet || 0) / 100,
      balance: (u.balance || 0) / 100,
      time: u.createdAt,
    }));

    // --- 7. Hot Products ---
    const hotProducts = await db
      .select({
        name: games.name,
        thumbnail: games.thumbnailUrl,
        rtp: games.currentRtp,
        volatility: games.volatility,
        totalBets: games.totalBets,
        ggr: sql<number>`${games.totalBetAmount} - ${games.totalBetAmount}`,
      })
      .from(games)
      .orderBy(desc(sql`${games.totalBetAmount} - ${games.totalWonAmount}`))
      .limit(5);

    const formattedHotProducts = hotProducts.map((g) => ({
      name: g.name,
      img: g.thumbnail || "/images/vol1.png",
      ggr: Number(g.ggr) / 100,
      rtp: g.rtp,
      bets: g.totalBets,
      volatility: g.volatility,
    }));

    return {
      statsCards: [
        {
          title: "Total GGR",
          value: totalGGR.toFixed(2),
          unit: "$",
          comparison: "+0%",
          period: "vs. last 7 days",
          icon: "Coin",
        },
        {
          title: "Active Players",
          value: activePlayers.toString(),
          unit: "",
          comparison: "+0%",
          period: "vs. last 7 days",
          icon: "User",
        },
        {
          title: "New Users",
          value: newUsers.toString(),
          unit: "",
          comparison: "+0%",
          period: "vs. last 7 days",
          icon: "UserPlus",
        },
        {
          title: "Total Deposits",
          value: totalDeposits.toFixed(2),
          unit: "$",
          comparison: "+0%",
          period: "vs. last 7 days",
          icon: "ArrowUpCircle",
        },
      ],
      recentActivities: recentActivities,
      topGamesByGGR: { title: "Top Games by GGR", data: formattedTopGames },
      bonusBreakdown: {
        title: "Bonus Classification",
        data: bonusBreakdownData,
      },
      recentTransactions: formattedTransactions,
      latestUsers: { title: "New Users", data: formattedLatestUsers },
      hotProductsList: { title: "Hot Games", data: formattedHotProducts },
    };
  }

  // -----------------------------------------------------------------------
  // GET /api/dashboard/bets-history
  // -----------------------------------------------------------------------
  async getBetsHistory(range: "1h" | "24h" | "7d") {
    const now = new Date();
    const startDate = new Date();
    let interval: "minute" | "hour" | "day" = "minute";

    if (range === "1h") {
      startDate.setHours(now.getHours() - 1);
      interval = "minute";
    } else if (range === "24h") {
      startDate.setDate(now.getDate() - 1);
      interval = "hour";
    } else if (range === "7d") {
      startDate.setDate(now.getDate() - 7);
      interval = "day";
    }

    let timeSeriesQuery;
    if (interval === "minute") {
      timeSeriesQuery = sql`
        SELECT
            series as bucket,
            COALESCE(COUNT(bet_logs.id), 0) as count
        FROM generate_series(
            date_trunc('minute', ${startDate.toISOString()}::timestamp),
            date_trunc('minute', ${now.toISOString()}::timestamp),
            '1 minute'::interval
        ) as series
        LEFT JOIN bet_logs ON date_trunc('minute', bet_logs.created_at) = series
        GROUP BY series
        ORDER BY series ASC
      `;
    } else if (interval === "hour") {
      timeSeriesQuery = sql`
        SELECT
            series as bucket,
            COALESCE(COUNT(bet_logs.id), 0) as count
        FROM generate_series(
            date_trunc('hour', ${startDate.toISOString()}::timestamp),
            date_trunc('hour', ${now.toISOString()}::timestamp),
            '1 hour'::interval
        ) as series
        LEFT JOIN bet_logs ON date_trunc('hour', bet_logs.created_at) = series
        GROUP BY series
        ORDER BY series ASC
      `;
    } else {
      timeSeriesQuery = sql`
        SELECT
            series as bucket,
            COALESCE(COUNT(bet_logs.id), 0) as count
        FROM generate_series(
            date_trunc('day', ${startDate.toISOString()}::timestamp),
            date_trunc('day', ${now.toISOString()}::timestamp),
            '1 day'::interval
        ) as series
        LEFT JOIN bet_logs ON date_trunc('day', bet_logs.created_at) = series
        GROUP BY series
        ORDER BY series ASC
      `;
    }

    const result = await db.execute(timeSeriesQuery);
    const data = (result as unknown as { count: string | number }[]).map((r) => Number(r.count));

    return { data, range, interval };
  }

  // -----------------------------------------------------------------------
  // GET /api/dashboard/player-detail
  // -----------------------------------------------------------------------
  async getPlayerDetail(playerId: string) {
    // Fetch user basic info and wallet data
    const userData = await db
      .select({
        id: users.id,
        displayName: users.username,
        username: users.username,
        email: users.email,
        avatar: users.avatar,
        status: users.status,
        vipLevel: users.vipLevel,
        xp: users.xp,
        createdAt: users.createdAt,
        creditBalance: wallets.creditBalance,
        totalFiatDeposited: wallets.totalFiatDeposited,
        totalCreditsBet: wallets.totalCreditsBet,
        totalCreditsWon: wallets.totalCreditsWon,
      })
      .from(users)
      .leftJoin(wallets, eq(users.id, wallets.userId))
      .where(eq(users.id, playerId))
      .limit(1);

    if (!userData.length) {
      throw new ORPCError("NOT_FOUND", { message: "Player not found" });
    }

    const user = userData[0];

    // --- 1. Balance Information ---
    const balance = {
      estimated: `$${((user?.creditBalance || 0) / 100).toFixed(2)}`,
      tokens: ((user?.creditBalance || 0) / 100).toString(),
      crystals: "0",
    };

    // --- 2. Wagering Progress ---
    const wageringProgress =
      user?.totalFiatDeposited && user.totalFiatDeposited > 0
        ? Math.min(Math.round(((user?.totalCreditsBet || 0) / user.totalFiatDeposited) * 100), 100)
        : 0;

    // --- 3. Game History (Recent 10 games) ---
    const gameHistoryData = await db
      .select({
        id: betLogs.id,
        gameName: betLogs.gameName,
        creditsBet: betLogs.creditsBet,
        creditsWon: betLogs.creditsWon,
        createdAt: betLogs.createdAt,
      })
      .from(betLogs)
      .where(eq(betLogs.userId, playerId))
      .leftJoin(games, eq(betLogs.gameId, games.id))
      .orderBy(desc(betLogs.createdAt))
      .limit(10);

    const gameHistory = gameHistoryData.map(formatGameHistoryEntry);

    // --- 4. Transactions (Deposits & Withdrawals) ---
    const [depositsData, withdrawalsData] = await Promise.all([
      db
        .select({
          id: depositLogs.id,
          amountPaidInCents: depositLogs.amountPaidInCents,
          createdAt: depositLogs.createdAt,
          status: depositLogs.status,
          method: depositLogs.method,
        })
        .from(depositLogs)
        .where(eq(depositLogs.userId, playerId))
        .orderBy(desc(depositLogs.createdAt))
        .limit(10),
      db
        .select({
          id: withdrawalLogs.id,
          amountCents: withdrawalLogs.amountCents,
          createdAt: withdrawalLogs.createdAt,
          status: withdrawalLogs.status,
          method: sql<string>`'Crypto'`,
        })
        .from(withdrawalLogs)
        .where(eq(withdrawalLogs.userId, playerId))
        .orderBy(desc(withdrawalLogs.createdAt))
        .limit(10),
    ]);

    const depositTransactions = depositsData.map(
      (deposit: {
        createdAt: Date | string | number;
        id: string;
        method: string | null;
        status: string;
        amountPaidInCents: number;
      }) => {
        const date = new Date(deposit.createdAt);
        return {
          id: deposit.id,
          type: "deposit" as const,
          method: deposit.method || "Card",
          date: date.toLocaleDateString(),
          status:
            deposit.status === "COMPLETED"
              ? ("Completed" as const)
              : deposit.status === "pending"
                ? ("Processing" as const)
                : ("Failed" as const),
          amount: `$${(deposit.amountPaidInCents / 100).toFixed(2)}`,
        };
      },
    );

    const withdrawalTransactions = withdrawalsData.map(
      (withdrawal: {
        createdAt: Date | string | number;
        id: string;
        method: string;
        status: string;
        amountCents: number;
      }) => {
        const date = new Date(withdrawal.createdAt);
        return {
          id: withdrawal.id,
          type: "withdrawal" as const,
          method: withdrawal.method || "Crypto",
          date: date.toLocaleDateString(),
          status:
            withdrawal.status === "APPROVED"
              ? ("Completed" as const)
              : withdrawal.status === "pending"
                ? ("Processing" as const)
                : ("Failed" as const),
          amount: `$${(withdrawal.amountCents / 100).toFixed(2)}`,
        };
      },
    );

    // Combine and sort by date (most recent first)
    const transactions = [...depositTransactions, ...withdrawalTransactions]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 20);

    // --- 5. Player Statistics ---
    const totalBets = gameHistoryData.length;
    const totalCreditsBet = (user?.totalCreditsBet || 0) / 100;
    const totalCreditsWon = (user?.totalCreditsWon || 0) / 100;
    const netProfit = totalCreditsBet - totalCreditsWon;
    const avgBet = totalBets > 0 ? totalCreditsBet / totalBets : 0;
    const winRate =
      totalBets > 0 ? (gameHistory.filter((g) => g.status === "win").length / totalBets) * 100 : 0;

    const playerStats = [
      {
        label: "Total Bets",
        value: totalBets.toString(),
        icon: "i-lucide-target",
        color: "text-primary-400",
        bg: "bg-primary-500/10",
        border: "border-primary-500/20",
      },
      {
        label: "Total Wagered",
        value: `$${totalCreditsBet.toFixed(2)}`,
        icon: "i-lucide-coins",
        color: "text-purple-400",
        bg: "bg-purple-500/10",
        border: "border-purple-500/20",
      },
      {
        label: "Total Won",
        value: `$${totalCreditsWon.toFixed(2)}`,
        icon: "i-lucide-trophy",
        color: "text-warning-400",
        bg: "bg-warning-500/10",
        border: "border-warning-500/20",
      },
      {
        label: "Net Profit",
        value: `$${netProfit.toFixed(2)}`,
        icon: netProfit >= 0 ? "i-lucide-arrow-up-right" : "i-lucide-arrow-down-right",
        color: netProfit >= 0 ? "text-green-400" : "text-red-400",
        bg: netProfit >= 0 ? "bg-green-500/10" : "bg-red-500/10",
        border: netProfit >= 0 ? "border-green-500/20" : "border-red-500/20",
      },
      {
        label: "Avg Bet",
        value: `$${avgBet.toFixed(2)}`,
        icon: "i-lucide-zap",
        color: "text-cyan-400",
        bg: "bg-cyan-500/10",
        border: "border-cyan-500/20",
      },
      {
        label: "Win Rate",
        value: `${winRate.toFixed(1)}%`,
        icon: "i-lucide-gift",
        color: "text-pink-400",
        bg: "bg-pink-500/10",
        border: "border-pink-500/20",
      },
    ];

    // Fetch VIP info for the player
    const vipInfo = await vipService.getVipInfo(playerId);

    return {
      ...userData[0],
      balance,
      wageringProgress,
      gameHistory,
      transactions,
      playerStats,
      vipInfo,
    };
  }

  // -----------------------------------------------------------------------
  // GET /api/dashboard/game-history (paginated)
  // -----------------------------------------------------------------------
  async getGameHistory(playerId: string, page: number, limit: number) {
    const offset = (page - 1) * limit;

    const gameHistoryData = await db
      .select({
        id: betLogs.id,
        gameName: betLogs.gameName,
        creditsBet: betLogs.creditsBet,
        creditsWon: betLogs.creditsWon,
        createdAt: betLogs.createdAt,
      })
      .from(betLogs)
      .where(eq(betLogs.userId, playerId))
      .leftJoin(games, eq(betLogs.gameId, games.id))
      .orderBy(desc(betLogs.creditsWon))
      .limit(limit)
      .offset(offset);

    const gameHistory = gameHistoryData.map(formatGameHistoryEntry);

    // Total count for pagination
    const totalCountResult = await db
      .select({ count: count(betLogs.id) })
      .from(betLogs)
      .where(eq(betLogs.userId, playerId));

    const totalCount = Number(totalCountResult[0]?.count || 0);
    const totalPages = Math.ceil(totalCount / limit);
    const hasMore = page < totalPages;

    return {
      gameHistory,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
        hasMore,
        hasPrevious: page > 1,
      },
    };
  }

  // -----------------------------------------------------------------------
  // GET /api/dashboard/audit-logs
  // -----------------------------------------------------------------------
  async getAuditLogs(page: number, limit: number) {
    const offset = (page - 1) * limit;

    const logs = await db
      .select({
        id: betLogs.id,
        username: users.username,
        gameName: betLogs.gameName,
        creditsBet: betLogs.creditsBet,
        creditsWon: betLogs.creditsWon,
        netCreditDelta: betLogs.netCreditDelta,
        status: betLogs.status,
        createdAt: betLogs.createdAt,
      })
      .from(betLogs)
      .leftJoin(users, eq(betLogs.userId, users.id))
      .orderBy(desc(betLogs.createdAt))
      .limit(limit)
      .offset(offset);

    const [totalCount] = await db
      .select({
        count: sql<number>`count(*)`.mapWith(Number),
      })
      .from(betLogs);

    let totalPages = 0;
    if (totalCount) totalPages = Math.ceil(totalCount.count / limit);

    return {
      logs,
      pagination: {
        page,
        limit,
        totalCount: totalCount?.count || 0,
        totalPages,
        hasMore: page < totalPages,
        hasPrevious: page > 1,
      },
    };
  }

  // -----------------------------------------------------------------------
  // GET /api/dashboard/games-analytics
  // -----------------------------------------------------------------------
  async getGamesAnalytics() {
    const gamesData = await db
      .select({
        id: games.id,
        name: games.name,
        title: games.title,
        developer: games.developer,
        targetRtp: games.targetRtp,
        totalBetAmount: games.totalBetAmount,
        totalWonAmount: games.totalWonAmount,
        minBet: games.minBet,
        maxBet: games.maxBet,
        status: games.gameStatus,
      })
      .from(games)
      .where(ne(games.name, "Lobby"));

    const analytics = gamesData.map((game) => {
      const actualRtp =
        game.totalBetAmount && game.totalBetAmount > 0
          ? (Number(game.totalWonAmount) / Number(game.totalBetAmount)) * 100
          : 0;
      return {
        ...game,
        actualRtp: actualRtp,
      };
    });

    return analytics;
  }

  // -----------------------------------------------------------------------
  // Pulse metrics (for SSE stream)
  // -----------------------------------------------------------------------
  async fetchPulseMetrics(
    betsHistory: number[],
    ggrTrend: number[],
    previousActiveSessions: number,
    operatorId: string,
  ) {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const oneSecondAgo = new Date(now.getTime() - 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      pulseResult,
      providerStats,
      topWinnersResult,
      topLosersResult,
      topGameWinnersResult,
      topGameLosersResult,
      latestUsersResult,
      operatorData,
    ] = await Promise.all([
      db.execute(
        sql`SELECT (SELECT COALESCE(SUM(credits_bet - credits_won), 0) FROM bet_logs WHERE created_at >= ${todayStart}) AS "ggrToday", (SELECT COALESCE(SUM(credits_bet), 0) FROM bet_logs WHERE created_at >= ${todayStart}) AS "handleToday", (SELECT COALESCE(SUM(credits_won), 0) FROM bet_logs WHERE created_at >= ${todayStart}) AS "winToday", (SELECT COUNT(*) FROM users WHERE status IN ('online', 'ingame')) AS "activeSessions", (SELECT COUNT(*) FROM bet_logs WHERE created_at >= ${oneSecondAgo}) AS "betsPerSecond", (SELECT COALESCE(SUM(amount_paid_in_cents), 0) FROM deposit_logs WHERE created_at >= ${todayStart} AND status = 'COMPLETED') AS "depositsToday", (SELECT COALESCE(SUM(credit_balance), 0) FROM wallets) AS "currentWalletFloat", (SELECT COALESCE(SUM(amount_paid_in_cents), 0) FROM deposit_logs WHERE created_at >= ${thirtyDaysAgo} AND status = 'COMPLETED' AND operator_id = ${operatorId}) AS "deposits30d", (SELECT COALESCE(SUM(amount_cents), 0) FROM withdrawal_logs WHERE created_at >= ${thirtyDaysAgo} AND status = 'completed' AND operator_id = ${operatorId}) AS "withdrawals30d"`,
      ),
      db
        .select({
          developer: games.developer,
          wagerToday: sum(
            sql`CASE WHEN ${betLogs.createdAt} >= ${todayStart} THEN ${betLogs.creditsBet} ELSE 0 END`,
          ),
          winToday: sum(
            sql`CASE WHEN ${betLogs.createdAt} >= ${todayStart} THEN ${betLogs.creditsWon} ELSE 0 END`,
          ),
          wagerMtd: sum(betLogs.creditsBet),
          winMtd: sum(betLogs.creditsWon),
        })
        .from(betLogs)
        .innerJoin(games, eq(betLogs.gameId, games.id))
        .where(sql`${betLogs.createdAt} >= ${monthStart}`)
        .groupBy(games.developer),
      db
        .select({
          id: users.id,
          username: users.username,
          avatar: users.avatar,
          amount: sql<number>`(${wallets.totalCreditsWon} - ${wallets.totalCreditsBet})`,
        })
        .from(wallets)
        .innerJoin(users, eq(wallets.userId, users.id))
        .orderBy(desc(sql`(${wallets.totalCreditsWon} - ${wallets.totalCreditsBet})`))
        .limit(5),
      db
        .select({
          id: users.id,
          username: users.username,
          avatar: users.avatar,
          amount: sql<number>`(${wallets.totalCreditsBet} - ${wallets.totalCreditsWon})`,
        })
        .from(wallets)
        .innerJoin(users, eq(wallets.userId, users.id))
        .orderBy(desc(sql`(${wallets.totalCreditsBet} - ${wallets.totalCreditsWon})`))
        .limit(5),
      db
        .select({
          id: games.id,
          name: games.name,
          title: games.title,
          developer: games.developer,
          amount: sql<number>`SUM(${betLogs.creditsWon} - ${betLogs.creditsBet})`,
        })
        .from(betLogs)
        .innerJoin(games, eq(betLogs.gameId, games.id))
        .groupBy(games.id)
        .orderBy(desc(sql`SUM(${betLogs.creditsWon} - ${betLogs.creditsBet})`))
        .limit(5),
      db
        .select({
          id: games.id,
          name: games.name,
          title: games.title,
          developer: games.developer,
          amount: sql<number>`SUM(${betLogs.creditsBet} - ${betLogs.creditsWon})`,
        })
        .from(betLogs)
        .innerJoin(games, eq(betLogs.gameId, games.id))
        .groupBy(games.id)
        .orderBy(desc(sql`SUM(${betLogs.creditsBet} - ${betLogs.creditsWon})`))
        .limit(5),
      db
        .select({
          id: users.id,
          username: users.username,
          avatar: users.avatar,
          createdAt: users.createdAt,
          totalDeposited: wallets.totalFiatDeposited,
        })
        .from(users)
        .leftJoin(wallets, eq(users.id, wallets.userId))
        .orderBy(desc(users.createdAt))
        .limit(5),
      db
        .select({ emergencyStop: operators.emergencyStop })
        .from(operators)
        .where(eq(operators.id, operatorId))
        .limit(1),
    ]);

    const rawPulse = pulseResult[0] as unknown as PulseSqlResult;
    const {
      ggrToday,
      handleToday,
      winToday,
      activeSessions,
      betsPerSecond,
      depositsToday,
      currentWalletFloat,
      deposits30d,
      withdrawals30d,
    } = rawPulse;

    const currentRtp =
      Number(handleToday) > 0 ? (Number(winToday) / Number(handleToday)) * 100 : 96.0;
    betsHistory.push(Number(betsPerSecond));
    if (betsHistory.length > 60) betsHistory.shift();
    ggrTrend.push(Number(ggrToday) / 100);
    if (ggrTrend.length > 60) ggrTrend.shift();
    let sessionsTrend: "up" | "down" | "stable" = "stable";
    if (Number(activeSessions) > previousActiveSessions) sessionsTrend = "up";
    else if (Number(activeSessions) < previousActiveSessions) sessionsTrend = "down";

    const revenueByProvider = providerStats.map((stat) => {
      const wToday = Number(stat.wagerToday || 0);
      const vToday = Number(stat.winToday || 0);
      const wMtd = Number(stat.wagerMtd || 0);
      const vMtd = Number(stat.winMtd || 0);
      const rtp = wMtd > 0 ? (vMtd / wMtd) * 100 : 0;
      return {
        name: stat.developer || "Unknown",
        ggrToday: wToday - vToday,
        ggrMtd: wMtd - vMtd,
        betsToday: wToday,
        rtpActual: Number(rtp.toFixed(2)),
        rtpTheoretical: 96.0,
        variance: Number((96.0 - rtp).toFixed(2)),
        status:
          rtp > 100
            ? "critical"
            : rtp > 98
              ? "warning"
              : ("good" as "good" | "warning" | "critical"),
      };
    });

    const sumWagerMtd = providerStats.reduce((acc, curr) => acc + Number(curr.wagerMtd || 0), 0);
    const sumWinMtd = providerStats.reduce((acc, curr) => acc + Number(curr.winMtd || 0), 0);
    const actualEdge = sumWagerMtd > 0 ? ((sumWagerMtd - sumWinMtd) / sumWagerMtd) * 100 : 4.0;
    const emergencyStop = operatorData[0]?.emergencyStop ?? false;

    return {
      ggrToday: Number(ggrToday),
      ggrPeriod: "today" as const,
      ggrTrend: [...ggrTrend],
      activeSessions: Number(activeSessions),
      sessionsTrend,
      betsPerSecond: Number(betsPerSecond),
      betsHistory: [...betsHistory],
      handleToday: Number(handleToday),
      currentRtp,
      theoreticalRtp: 96.0,
      depositsToday: Number(depositsToday),
      withdrawalsToday: 0,
      currentWalletFloat: Number(currentWalletFloat),
      pendingWithdrawals: { count: 0, value: 0 },
      revenueByProvider,
      marginAnalysis: {
        totalWagered: sumWagerMtd,
        houseEdgeTheoretical: 4.0,
        houseEdgeActual: Number(actualEdge.toFixed(2)),
        varianceValue: Number((actualEdge - 4.0).toFixed(2)),
      },
      topWinners: topWinnersResult.map((u, i: number) => ({
        id: u.id,
        username: u.username || "Unknown",
        avatar: u.avatar || "avatar-01.webp",
        amount: Number(u.amount || 0),
        rank: i + 1,
      })),
      topLosers: topLosersResult.map((u, i: number) => ({
        id: u.id,
        username: u.username || "Unknown",
        avatar: u.avatar || "avatar-01.webp",
        amount: Number(u.amount || 0),
        rank: i + 1,
      })),
      topGameWinners: topGameWinnersResult.map((g, i: number) => ({
        id: g.id,
        name: g.name,
        title: g.title || g.name,
        developer: g.developer || "unknown",
        amount: Number(g.amount || 0),
        rank: i + 1,
      })),
      topGameLosers: topGameLosersResult.map((g, i: number) => ({
        id: g.id,
        name: g.name,
        title: g.title || g.name,
        developer: g.developer || "unknown",
        amount: Number(g.amount || 0),
        rank: i + 1,
      })),
      latestUsers: latestUsersResult.map((u) => ({
        id: u.id,
        username: u.username || "New User",
        avatar: u.avatar || "avatar-01.webp",
        createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : new Date().toISOString(),
        totalDeposited: Number(u.totalDeposited || 0),
      })),
      deposits30d: Number(deposits30d),
      withdrawals30d: Number(withdrawals30d),
      criticalAlerts: currentRtp > 100 ? 1 : 0,
      emergencyStop,
    };
  }

  // -----------------------------------------------------------------------
  // Health status (for SSE stream)
  // -----------------------------------------------------------------------
  async fetchHealthStatus() {
    return {
      api: {
        service: "API",
        status: "healthy" as const,
        latencyP50: 12,
        lastCheck: new Date().toISOString(),
      },
      database: {
        service: "Database",
        status: "healthy" as const,
        latencyP50: 2,
        lastCheck: new Date().toISOString(),
      },
      redis: {
        service: "Redis",
        status: "healthy" as const,
        latencyP50: 1,
        lastCheck: new Date().toISOString(),
      },
      paymentGateways: {},
      gameProviders: {},
    };
  }
}

// ---------------------------------------------------------------------------
// Types used by fetchPulseMetrics
// ---------------------------------------------------------------------------

interface PulseSqlResult {
  ggrToday: string | number;
  handleToday: string | number;
  winToday: string | number;
  activeSessions: string | number;
  betsPerSecond: string | number;
  depositsToday: string | number;
  currentWalletFloat: string | number;
  withdrawalsToday?: string | number;
  pendingWithdrawalsCount?: string | number;
  pendingWithdrawalsValue?: string | number;
  deposits30d: string | number;
  withdrawals30d: string | number;
}

export const dashboardService = new DashboardService();

// =============================================================================
// OPERATOR REPORTS SERVICE
// =============================================================================
// All reports: financial summary, dashboard overview, activity queries

import {
	betLogs,
	type Database,
	db,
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
} from '@cashflow/core';
import { and, desc, eq, gte, lt, sql, sum } from 'drizzle-orm';
import { logger } from '../../utils/logger';

// =============================================================================
// OPERATOR REPORTS SERVICE
// =============================================================================

class OperatorReportsService {
	private static instance: OperatorReportsService;

	private constructor() {}

	static getInstance(): OperatorReportsService {
		if (!OperatorReportsService.instance) {
			OperatorReportsService.instance = new OperatorReportsService();
		}
		return OperatorReportsService.instance;
	}

	private async resolveOperatorIds(
		operatorId: string,
		includeBots: boolean
	): Promise<string[]> {
		const ids = [operatorId];
		if (includeBots) {
			const botOp = await db.query.operators.findFirst({
				where: { name: 'BOT_OP' },
			});
			if (botOp) ids.push(botOp.id);
		}
		return ids;
	}

	async getFinancialSummary(operatorId: string, includeBots = false) {
		const opIds = await this.resolveOperatorIds(operatorId, includeBots);
		const opIdIn = sql`${betLogs.operatorId} IN (${sql.join(
			opIds.map((id) => sql`${id}`),
			sql`, `
		)})`;

		const operator = await db.query.operators.findFirst({
			where: { id: operatorId },
		});
		if (!operator) return null;

		const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

		const weeklyBetLogsResult = await db
			.select({
				totalCreditsBet: sql<number>`sum(${betLogs.creditsBet})`.mapWith(
					Number
				),
				totalCreditsWon: sql<number>`sum(${betLogs.creditsWon})`.mapWith(
					Number
				),
			})
			.from(betLogs)
			.where(and(sql`${betLogs.createdAt} >= ${sevenDaysAgo}`, opIdIn));

		const weeklyStats = weeklyBetLogsResult[0];
		const weeklyTurnoverCredits = weeklyStats?.totalCreditsBet ?? 0;
		const weeklyPayoutCredits = weeklyStats?.totalCreditsWon ?? 0;
		const weeklyNetGgrCredits = weeklyTurnoverCredits - weeklyPayoutCredits;

		const walletIdIn = sql`${wallets.operatorId} IN (${sql.join(
			opIds.map((id) => sql`${id}`),
			sql`, `
		)})`;
		const playerLiability = await db
			.select({
				totalCreditBalance: sql<number>`sum(${wallets.creditBalance})`.mapWith(
					Number
				),
			})
			.from(wallets)
			.where(walletIdIn);

		const currentPlayerLiabilityCredits =
			playerLiability[0]?.totalCreditBalance ?? 0;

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

	/**
	 * Returns all data needed for the operator dashboard overview page.
	 * Computes metrics, game stats, traffic bars, recent activity, big wins,
	 * game sparklines, and player directory.
	 */
	async getOverview(operatorId: string, includeBots = false) {
		const opIds = await this.resolveOperatorIds(operatorId, includeBots);
		const now = new Date();
		const startOfDay = new Date(
			now.getFullYear(),
			now.getMonth(),
			now.getDate()
		);
		const startOfYesterday = new Date(startOfDay);
		startOfYesterday.setDate(startOfDay.getDate() - 1);
		const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

		const opIdIn = sql`${betLogs.operatorId} IN (${sql.join(
			opIds.map((id) => sql`${id}`),
			sql`, `
		)})`;
		const formatK = (num: number) =>
			`$${(num / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })}k`;

		// --- 1. Metrics (Real Data + Trends) ---
		const todayGgrResult = await db
			.select({
				totalWager: sum(betLogs.creditsBet),
				totalWin: sum(betLogs.creditsWon),
			})
			.from(betLogs)
			.where(and(gte(betLogs.createdAt, startOfDay), opIdIn));

		const todayGGR =
			(Number(todayGgrResult[0]?.totalWager || 0) -
				Number(todayGgrResult[0]?.totalWin || 0)) /
			100;

		const todayDepositsResult = await db
			.select({ total: sum(depositLogs.amountPaidInCents) })
			.from(depositLogs)
			.where(
				and(
					gte(depositLogs.createdAt, startOfDay),
					eq(depositLogs.status, 'completed'),
					sql`${depositLogs.operatorId} IN (${sql.join(
						opIds.map((id) => sql`${id}`),
						sql`, `
					)})`
				)
			);

		const todayDeposits = Number(todayDepositsResult[0]?.total || 0) / 100;

		const activePlayersResult = await db.execute(sql`
      SELECT COUNT(DISTINCT user_id) as count
      FROM bet_logs
      WHERE created_at >= ${twentyFourHoursAgo.toISOString()}
        AND operator_id IN (${sql.join(
					opIds.map((id) => sql`${id}`),
					sql`, `
				)})
    `);
		const activePlayers = Number(activePlayersResult[0]?.count || 0);

		// Trends (Compare to Yesterday)
		const yesterdayGgrResult = await db
			.select({
				totalWager: sum(betLogs.creditsBet),
				totalWin: sum(betLogs.creditsWon),
			})
			.from(betLogs)
			.where(
				and(
					gte(betLogs.createdAt, startOfYesterday),
					lt(betLogs.createdAt, startOfDay),
					opIdIn
				)
			);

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
					eq(depositLogs.status, 'completed'),
					sql`${depositLogs.operatorId} IN (${sql.join(
						opIds.map((id) => sql`${id}`),
						sql`, `
					)})`
				)
			);

		const yesterdayDeposits =
			Number(yesterdayDepositsResult[0]?.total || 0) / 100;

		const calculateTrend = (current: number, previous: number) => {
			if (previous === 0) return current > 0 ? '+100% ↑' : '0% -';
			const percent = ((current - previous) / previous) * 100;
			return `${percent > 0 ? '+' : ''}${percent.toFixed(0)}% ${percent > 0 ? '↑' : '↓'}`;
		};

		const ggrTrend = calculateTrend(todayGGR, yesterdayGGR);
		const depositsTrend = calculateTrend(todayDeposits, yesterdayDeposits);

		const metrics = [
			{
				label: 'Daily GGR',
				value: formatK(todayGGR),
				trend: ggrTrend,
				trendColor: ggrTrend.includes('+')
					? 'text-accent-green'
					: 'text-accent-pink',
				cardClass: 'neon-card-green',
				textClass: 'text-accent-green',
			},
			{
				label: 'Deposits',
				value: formatK(todayDeposits),
				trend: depositsTrend,
				trendColor: depositsTrend.includes('+')
					? 'text-accent-green'
					: 'text-accent-pink',
				cardClass: 'neon-card-pink',
				textClass: 'text-accent-pink',
			},
			{
				label: 'Active',
				value: activePlayers.toLocaleString(),
				trend: 'Stable',
				trendColor: 'text-white/40',
				cardClass: 'neon-card-yellow',
				textClass: 'text-accent-yellow',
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
			.where(and(gte(betLogs.createdAt, twentyFourHoursAgo), opIdIn))
			.groupBy(games.category);

		const totalVolume = gameStatsResult.reduce(
			(acc, curr) => acc + Number(curr.volume),
			0
		);

		const categoryColors: Record<string, string> = {
			slots: 'text-accent-pink',
			live: 'text-accent-green',
			arcade: 'text-accent-yellow',
			table: 'text-accent-blue',
		};

		let gameStats = gameStatsResult
			.map((stat) => ({
				name:
					(stat.category?.charAt(0).toUpperCase() || '') +
					(stat.category?.slice(1) || ''),
				value:
					totalVolume > 0
						? Math.round((Number(stat.volume) / totalVolume) * 100)
						: 0,
				colorClass: categoryColors[stat.category || ''] || 'text-white',
			}))
			.sort((a, b) => b.value - a.value)
			.slice(0, 3);

		if (gameStats.length === 0) {
			gameStats = [
				{ name: 'Slots', value: 0, colorClass: 'text-accent-pink' },
				{ name: 'Live', value: 0, colorClass: 'text-accent-green' },
				{ name: 'Arcade', value: 0, colorClass: 'text-accent-yellow' },
			];
		}

		// --- 3. Traffic Data (Last 24h by hour) ---
		const trafficQuery = sql`
      SELECT
          extract(hour from created_at) as hour,
          count(*) as count
      FROM bet_logs
      WHERE created_at >= ${twentyFourHoursAgo.toISOString()}
        AND operator_id IN (${sql.join(
					opIds.map((id) => sql`${id}`),
					sql`, `
				)})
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
        AND operator_id IN (${sql.join(
					opIds.map((id) => sql`${id}`),
					sql`, `
				)})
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
			.where(
				and(
					eq(depositLogs.status, 'completed'),
					sql`${depositLogs.operatorId} IN (${sql.join(
						opIds.map((id) => sql`${id}`),
						sql`, `
					)})`
				)
			)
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
			.where(
				and(
					eq(withdrawalLogs.status, 'completed'),
					sql`${withdrawalLogs.operatorId} IN (${sql.join(
						opIds.map((id) => sql`${id}`),
						sql`, `
					)})`
				)
			)
			.orderBy(desc(withdrawalLogs.createdAt))
			.limit(10);

		const combinedActivity = [...recentDeposits, ...recentWithdrawals]
			.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
			.slice(0, 10);

		const recentActivity = combinedActivity.map((act) => ({
			id: 0,
			user: act.user || 'Unknown',
			type: act.type as 'deposit' | 'withdrawal',
			desc: act.type === 'deposit' ? 'Deposited' : 'Withdrew',
			time: act.createdAt.toLocaleTimeString([], {
				hour: '2-digit',
				minute: '2-digit',
			}),
			amount: `${act.type === 'deposit' ? '+' : '-'}${(Number(act.amount) / 100).toFixed(2)}`,
			img: this.getAvatarUrl(act.avatar),
			initials: act.user ? act.user.substring(0, 2).toUpperCase() : '??',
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
			.where(
				and(
					gte(betLogs.createdAt, twentyFourHoursAgo),
					gte(betLogs.creditsWon, 10000),
					opIdIn
				)
			)
			.orderBy(desc(betLogs.createdAt))
			.limit(7);

		const feedItems = bigWins.map((w) => {
			const isJackpot = w.win > 100000;
			return {
				id: 0,
				type: (isJackpot ? 'jackpot' : 'win') as 'jackpot' | 'win',
				label: isJackpot ? 'Jackpot' : undefined,
				user: w.user || 'Unknown',
				time: w.createdAt.toLocaleTimeString([], {
					hour: '2-digit',
					minute: '2-digit',
				}),
				amount: `$${(w.win / 100).toFixed(0)}`,
				game: w.game,
				img: this.getAvatarUrl(w.avatar),
				initials: w.user ? w.user.substring(0, 2).toUpperCase() : undefined,
				icon: isJackpot ? 'workspace_premium' : 'trending_up',
				userId: w.userId,
			};
		});

		// --- 6. Games List (Sparklines + Active Users) ---
		const topGames = await db
			.select()
			.from(games)
			.orderBy(desc(games.totalBetAmount))
			.limit(5);

		const gamesList = await Promise.all(
			topGames.map(async (g, index) => {
				const sparkQuery = sql`
          SELECT
              extract(hour from created_at) as hour,
              sum(credits_bet) as vol
          FROM bet_logs
          WHERE game_id = ${g.id}
            AND created_at >= ${twentyFourHoursAgo.toISOString()}
            AND operator_id IN (${sql.join(
							opIds.map((id) => sql`${id}`),
							sql`, `
						)})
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
          WHERE game_id = ${g.id}
            AND created_at >= ${thirtyMinsAgo.toISOString()}
            AND operator_id IN (${sql.join(
							opIds.map((id) => sql`${id}`),
							sql`, `
						)})
        `);
				const activeCount = Number(activeResult[0]?.count || 0);

				const categoryIcons: Record<string, string> = {
					slots: 'casino',
					live: 'videocam',
					arcade: 'joystick',
					table: 'style',
				};

				const colors = [
					{
						color: 'accent-blue',
						stroke: '#3b82f6',
						borderClass: 'neon-border-blue',
					},
					{
						color: 'accent-green',
						stroke: '#22c55e',
						borderClass: 'neon-border-green',
					},
					{
						color: 'accent-yellow',
						stroke: '#eab308',
						borderClass: 'neon-border-gold',
					},
					{
						color: 'accent-purple',
						stroke: '#a855f7',
						borderClass: 'neon-border-purple',
					},
				];
				const colorIndex = index % colors.length;
				const theme = colors[colorIndex]!;

				return {
					...g,
					active: activeCount,
					icon: categoryIcons[g.category || 'slots'] || 'casino',
					img: `https://images.cashflowcasino.com/${g.name}.webp`,
					color: theme.color,
					stroke: theme.stroke,
					borderClass: theme.borderClass,
					chartData:
						chartData.length > 0 ? chartData : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
					totalBet: `$${((g.totalBetAmount || 0) / 100).toLocaleString()}`,
					payout: `$${((g.totalWonAmount || 0) / 100).toLocaleString()}`,
					highlight: false,
				};
			})
		);
		if (gamesList[0]) gamesList[0].highlight = true;

		// --- 7. Live Players (Currently online users) ---
		const liveUsersCondition =
			opIds.length === 1
				? sql`${users.activeOperatorId} = ${opIds[0]}`
				: sql`${users.activeOperatorId} IN (${sql.join(
						opIds.map((id) => sql`${id}`),
						sql`, `
					)})`;
		const liveUsersResult = await db
			.select({
				count: sql<number>`count(*)::int`,
			})
			.from(users)
			.where(and(eq(users.status, 'ONLINE'), liveUsersCondition));
		const livePlayers = Number(liveUsersResult[0]?.count || 0);

		// --- 8. Player Directory ---
		const playerIdCondition =
			opIds.length === 1
				? sql`${wallets.operatorId} = ${opIds[0]}`
				: sql`${wallets.operatorId} IN (${sql.join(
						opIds.map((id) => sql`${id}`),
						sql`, `
					)})`;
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
			.where(and(playerIdCondition, sql`${users.lastActivity} IS NOT NULL`))
			.orderBy(desc(users.lastActivity));

		const playerDirectory = recentPlayers.map((p) => ({
			id: p.id,
			name: p.name || 'Unknown',
			credits: ((p.credits || 0) / 100).toLocaleString(),
			img: this.getAvatarUrl(p.avatar) || '',
			lastActivity: p.lastActivity,
			status: p.status,
			statusColor: 'bg-brand-cyan',
		}));
		playerDirectory.sort(
			(a, b) => Number(b.lastActivity) - Number(a.lastActivity)
		);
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

	async getWithdrawals(operatorId: string, includeBots = false, limit = 20) {
		const opIds = await this.resolveOperatorIds(operatorId, includeBots);
		const opIdIn = sql`${withdrawalLogs.operatorId} IN (${sql.join(
			opIds.map((id) => sql`${id}`),
			sql`, `
		)})`;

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
			.where(and(opIdIn, eq(withdrawalLogs.status, 'completed')))
			.orderBy(desc(withdrawalLogs.createdAt))
			.limit(limit);

		return withdrawals.map((w) => ({
			id: 0,
			user: w.user || 'Unknown',
			type: 'withdrawal' as const,
			desc: 'Withdrew',
			time: w.createdAt.toLocaleTimeString([], {
				hour: '2-digit',
				minute: '2-digit',
			}),
			amount: `- ${(Number(w.amount) / 100).toFixed(2)}`,
			img: this.getAvatarUrl(w.avatar),
			initials: w.user ? w.user.substring(0, 2).toUpperCase() : '??',
			status: w.status,
		}));
	}

	async getDeposits(operatorId: string, includeBots = false, limit = 20) {
		const opIds = await this.resolveOperatorIds(operatorId, includeBots);
		const opIdIn = sql`${depositLogs.operatorId} IN (${sql.join(
			opIds.map((id) => sql`${id}`),
			sql`, `
		)})`;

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
			.where(and(opIdIn, eq(depositLogs.status, 'completed')))
			.orderBy(desc(depositLogs.createdAt))
			.limit(limit);

		return deposits.map((d) => ({
			id: 0,
			user: d.user || 'Unknown',
			type: 'deposit' as const,
			desc: 'Deposited',
			time: d.createdAt.toLocaleTimeString([], {
				hour: '2-digit',
				minute: '2-digit',
			}),
			amount: `+ ${(Number(d.amount) / 100).toFixed(2)}`,
			img: this.getAvatarUrl(d.avatar),
			initials: d.user ? d.user.substring(0, 2).toUpperCase() : '??',
			status: d.status,
		}));
	}

	async getBiggestWins(operatorId: string, includeBots = false, limit = 20) {
		const opIds = await this.resolveOperatorIds(operatorId, includeBots);
		const opIdIn = sql`${betLogs.operatorId} IN (${sql.join(
			opIds.map((id) => sql`${id}`),
			sql`, `
		)})`;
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
					opIdIn
				)
			)
			.orderBy(desc(betLogs.creditsWon))
			.limit(limit);

		return wins.map((w) => ({
			id: 0,
			user: w.user || 'Unknown',
			game: w.game,
			wager: (Number(w.wager) / 100).toFixed(2),
			win: `$${(Number(w.win) / 100).toLocaleString()}`,
			time: w.createdAt.toLocaleTimeString([], {
				hour: '2-digit',
				minute: '2-digit',
			}),
			img: this.getAvatarUrl(w.avatar),
			initials: w.user ? w.user.substring(0, 2).toUpperCase() : '??',
			multiplier:
				Number(w.wager) > 0
					? (Number(w.win) / Number(w.wager)).toFixed(1)
					: '0',
		}));
	}

	async getLuckiestWins(operatorId: string, includeBots = false, limit = 20) {
		const opIds = await this.resolveOperatorIds(operatorId, includeBots);
		const opIdIn = sql`${betLogs.operatorId} IN (${sql.join(
			opIds.map((id) => sql`${id}`),
			sql`, `
		)})`;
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
					opIdIn
				)
			)
			.orderBy(
				desc(sql`${betLogs.creditsWon}::float / ${betLogs.creditsBet}::float`)
			)
			.limit(limit);

		return wins.map((w) => ({
			id: 0,
			user: w.user || 'Unknown',
			game: w.game,
			wager: (Number(w.wager) / 100).toFixed(2),
			win: `$${(Number(w.win) / 100).toLocaleString()}`,
			time: w.createdAt.toLocaleTimeString([], {
				hour: '2-digit',
				minute: '2-digit',
			}),
			img: this.getAvatarUrl(w.avatar),
			initials: w.user ? w.user.substring(0, 2).toUpperCase() : '??',
			multiplier:
				Number(w.wager) > 0
					? (Number(w.win) / Number(w.wager)).toFixed(1)
					: '0',
		}));
	}

	private getAvatarUrl(avatar: string | null): string | null {
		if (!avatar) return null;
		if (avatar.startsWith('http')) return avatar;
		if (avatar.startsWith('/images/')) return avatar;
		return `/images/avatars/${avatar}`;
	}
}

// Export singleton
export const operatorReportsService = OperatorReportsService.getInstance();

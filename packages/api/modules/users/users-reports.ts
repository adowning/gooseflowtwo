/**
 * Users Reports Service
 *
 * Financial queries, player listing, and game history.
 * Extracted from users.service.ts monolith.
 */

import {
	and,
	asc,
	type BetLog,
	betLogs,
	type DepositLog,
	db,
	depositLogs,
	desc,
	eq,
	sql,
	sum,
	users,
	wallets,
	withdrawalLogs,
} from '@cashflow/core';
import type { SQL } from '@cashflow/core/db';

export interface PaginationParams {
	page: number;
	perPage: number;
}

export interface PaginationResult {
	page: number;
	perPage: number;
	total: number;
	totalPages: number;
}

export interface DepositLogsResponse {
	data: DepositLog[];
	pagination: PaginationResult;
}

export interface PlayerWithStats {
	id: string;
	username: string;
	name: string | null;
	avatar: string | null;
	balance: number;
	deposits: number;
	withdrawals: number;
	status: string;
}

export interface RawGameHistoryRow {
	id: string;
	gameName: string | null;
	creditsBet: number | null;
	creditsWon: number | null;
	createdAt: Date | string | null;
}

class UsersReportsService {
	async getPlayerFinancials(
		userId: string
	): Promise<{ totalDeposits: number; totalWithdrawals: number }> {
		const [depositResult, withdrawalResult] = await Promise.all([
			db
				.select({ total: sum(depositLogs.amountPaidInCents) })
				.from(depositLogs)
				.where(
					and(
						eq(depositLogs.userId, userId),
						eq(depositLogs.status, 'completed')
					)
				),
			db
				.select({ total: sum(withdrawalLogs.amountCents) })
				.from(withdrawalLogs)
				.where(
					and(
						eq(withdrawalLogs.userId, userId),
						eq(withdrawalLogs.status, 'approved')
					)
				),
		]);

		return {
			totalDeposits: Number(depositResult[0]?.total ?? 0),
			totalWithdrawals: Number(withdrawalResult[0]?.total ?? 0),
		};
	}

	async listUsers(
		operatorId?: string,
		pagination: { page: number; perPage: number } = { page: 1, perPage: 20 },
		sorting?: { key: string; direction: 'asc' | 'desc' }
	) {
		const { page, perPage } = pagination;
		const offset = (page - 1) * perPage;

		const conditions = [];
		if (operatorId) {
			conditions.push(eq(users.activeOperatorId, operatorId));
		}

		let orderByClause: SQL = desc(users.createdAt);

		if (sorting?.key && sorting?.direction) {
			const direction = sorting.direction === 'asc' ? asc : desc;
			switch (sorting.key) {
				case 'vipLevel':
					orderByClause = direction(users.vipLevel);
					break;
				case 'createdAt':
					orderByClause = direction(users.createdAt);
					break;
				case 'wallet.creditBalance':
					orderByClause = direction(wallets.creditBalance);
					break;
				case 'wallet.totalFiatDeposited':
					orderByClause = direction(wallets.totalFiatDeposited);
					break;
				case 'wallet.totalCreditsBet':
					orderByClause = direction(wallets.totalCreditsBet);
					break;
				default:
					orderByClause = direction(users.id);
					break;
			}
		}

		const rows = await db
			.select({
				user: users,
				wallet: wallets,
			})
			.from(users)
			.leftJoin(wallets, eq(users.activeWalletId, wallets.id))
			.where(conditions.length > 0 ? and(...conditions) : undefined)
			.limit(perPage)
			.offset(offset)
			.orderBy(orderByClause);

		const data = rows.map((row) => ({
			...row.user,
			activeWallet: row.wallet,
		}));

		const total = await db
			.select({ count: sql`count(*)` })
			.from(users)
			.where(conditions.length > 0 ? and(...conditions) : undefined);

		const totalCount = Number(total[0]?.count ?? 0);

		return {
			data,
			pagination: {
				page,
				perPage,
				total: totalCount,
				totalPages: Math.ceil(totalCount / perPage),
			},
		};
	}

	async searchUsers(query: string, operatorId?: string) {
		const searchQuery = query.toLowerCase();

		const conditions = [
			sql`(
        LOWER(${users.username}) LIKE ${`%${searchQuery}%`} OR
        LOWER(${users.displayUsername}) LIKE ${`%${searchQuery}%`} OR
        ${users.id} LIKE ${`%${searchQuery}%`}
      )`,
		];

		if (operatorId) {
			conditions.push(eq(users.activeOperatorId, operatorId));
		}

		const rows = await db
			.select({
				user: users,
				wallet: wallets,
			})
			.from(users)
			.leftJoin(wallets, eq(users.activeWalletId, wallets.id))
			.where(and(...conditions))
			.limit(20);

		return rows.map((row) => ({
			...row.user,
			activeWallet: row.wallet,
		}));
	}

	async listPlayers(operatorId?: string): Promise<PlayerWithStats[]> {
		const conditions = [eq(users.type, 'player')];

		if (operatorId) {
			conditions.push(eq(users.activeOperatorId, operatorId));
		}

		const rows = await db
			.select({
				user: users,
				wallet: wallets,
			})
			.from(users)
			.leftJoin(wallets, eq(users.activeWalletId, wallets.id))
			.where(and(...conditions))
			.orderBy(desc(users.lastActivity));

		return this.enrichWithFinancials(rows);
	}

	async searchPlayers(
		query: string,
		operatorId?: string
	): Promise<PlayerWithStats[]> {
		const searchQuery = query.toLowerCase();

		const conditions = [
			eq(users.type, 'player'),
			sql`(
        LOWER(${users.username}) LIKE ${`%${searchQuery}%`} OR
        LOWER(${users.displayUsername}) LIKE ${`%${searchQuery}%`} OR
        ${users.id} LIKE ${`%${searchQuery}%`}
      )`,
		];

		if (operatorId) {
			conditions.push(eq(users.activeOperatorId, operatorId));
		}

		const rows = await db
			.select({
				user: users,
				wallet: wallets,
			})
			.from(users)
			.leftJoin(wallets, eq(users.activeWalletId, wallets.id))
			.where(and(...conditions))
			.limit(20);

		return this.enrichWithFinancials(rows);
	}

	private async enrichWithFinancials(
		rows: {
			user: typeof users.$inferSelect;
			wallet: typeof wallets.$inferSelect | null;
		}[]
	): Promise<PlayerWithStats[]> {
		return Promise.all(
			rows.map(async (row) => {
				const financials = await this.getPlayerFinancials(row.user.id);
				const balance = Number(row.wallet?.creditBalance ?? 0);

				return {
					id: row.user.id,
					username: row.user.displayUsername || row.user.username || '',
					name: row.user.name,
					avatar: row.user.avatar,
					balance: balance / 100,
					deposits: financials.totalDeposits / 100,
					withdrawals: financials.totalWithdrawals / 100,
					status: row.user.status || 'offline',
				};
			})
		);
	}

	async getDepositLogs(
		userId: string,
		pagination: PaginationParams
	): Promise<DepositLogsResponse> {
		const { page, perPage } = pagination;

		const logs = await db.query.depositLogs.findMany({
			where: { userId },
			limit: perPage,
			offset: (page - 1) * perPage,
			orderBy: (fields) => desc(fields.createdAt),
		});

		const total = await db
			.select({ count: sql`count(*)` })
			.from(depositLogs)
			.where(eq(depositLogs.userId, userId));

		const totalCount = Number(total[0]?.count ?? 0);

		return {
			data: logs,
			pagination: {
				page,
				perPage,
				total: totalCount,
				totalPages: Math.ceil(totalCount / perPage),
			},
		};
	}

	formatGameHistoryEntry(game: RawGameHistoryRow) {
		const date = new Date(game.createdAt || new Date());
		const isWin = (game.creditsWon || 0) > (game.creditsBet || 0);
		const payout = isWin
			? `$${(((game.creditsWon || 0) - (game.creditsBet || 0)) / 100).toFixed(2)}`
			: `$${((game.creditsBet || 0) / 100).toFixed(2)}`;

		return {
			id: game.id,
			gameName: game.gameName || 'Unknown',
			gameImage: `https://images.cashflowcasino.com/${game.gameName}.webp`,
			date: date.toLocaleDateString(),
			time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
			betAmount: `$${((game.creditsBet || 0) / 100).toFixed(2)}`,
			payout,
			status: isWin ? ('win' as const) : ('loss' as const),
			multiplier: isWin
				? `+${((((game.creditsWon || 0) - (game.creditsBet || 0)) / (game.creditsBet || 1)) * 100).toFixed(0)}%`
				: undefined,
		};
	}

	async getRecentGames(playerId: string, page: number, limit: number) {
		const offset = (page - 1) * limit;

		const gameHistoryData = await db
			.select({
				id: sql<string>`MAX(${betLogs.id})`,
				gameName: betLogs.gameName,
				creditsBet: sql<number>`SUM(${betLogs.creditsBet})::int`,
				creditsWon: sql<number>`SUM(${betLogs.creditsWon})::int`,
				createdAt: sql<Date>`MAX(${betLogs.createdAt})`,
			} satisfies Record<keyof RawGameHistoryRow, unknown>)
			.from(betLogs)
			.where(eq(betLogs.userId, playerId))
			.groupBy(betLogs.gameName)
			.orderBy(desc(sql`MAX(${betLogs.createdAt})`))
			.limit(limit)
			.offset(offset);

		const gameHistory = (gameHistoryData as RawGameHistoryRow[]).map(
			this.formatGameHistoryEntry
		);

		const totalCountResult = await db
			.select({ count: sql<number>`count(distinct ${betLogs.gameName})` })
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

	async getMyGameStats(userId: string): Promise<BetLog | null> {
		const stats = await db.query.betLogs.findFirst({
			where: { userId },
			orderBy: (fields) => desc(fields.createdAt),
		});

		return stats ?? null;
	}
}

export const usersReportsService = new UsersReportsService();

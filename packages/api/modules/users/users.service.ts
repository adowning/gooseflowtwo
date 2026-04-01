/**
 * Users Service
 *
 * Extracted from: routers/cashier.ts (getUsers, searchUsers)
 * Consolidates user listing, search, and financial stats queries
 * that were duplicated across multiple routers.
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
	emitValidated,
	eq,
	sql,
	sum,
	type UserWithRelations,
	users,
	wallets,
	withdrawalLogs,
} from '@cashflow/core';
import { repositories, type SQL, type User } from '@cashflow/core/db';
import { ORPCError } from '@orpc/server';
import { logger } from '../../utils/logger';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface RawGameHistoryRow {
	id: string;
	gameName: string | null;
	creditsBet: number | null;
	creditsWon: number | null;
	createdAt: Date | string | null;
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

interface PlayerFinancials {
	totalDeposits: number;
	totalWithdrawals: number;
}

// Pagination Types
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

// Deposit Logs Types
export interface DepositLogsResponse {
	data: DepositLog[];
	pagination: PaginationResult;
}

// User Types
export interface UserResponse {
	user: UserWithRelations;
}

// User Update Types
export interface UpdateUserData {
	username?: string;
	location?: string;
	gender?: 'male' | 'female' | 'unknown';
	age?: number;
	avatar?: string;
	cashtag?: string;
	cashtagName?: string;
}

export interface UpdateUserResponse {
	success: boolean;
	data: Partial<UpdateUserData>;
}

// Bot Update Types
export interface UpdateBotData {
	isBot?: boolean;
	image?: string;
	emailVerified?: boolean;
}

// Phone Verification Types
export interface SendPhoneVerificationData {
	phone: string;
}

export interface SendPhoneVerificationResponse {
	success: boolean;
	message: string;
}

export interface VerifyPhoneCodeData {
	code: string;
}

export interface VerifyPhoneCodeResponse {
	success: boolean;
	message: string;
	phoneVerified: boolean;
}

// User Names Types
export interface UserNameEntry {
	id: string;
	displayName: string | null;
	avatar: string | null;
}

export interface AllUserNamesResponse {
	data: UserNameEntry[];
}

export interface OnlineUserSnaphot {
	id: string;
	username: string;
	avatar: string | null;
	operatorId: string;
}


// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

class UsersService {
	// Maps userId -> Set of unique connection IDs
	private activeConnections = new Map<string, Set<string>>();
	// Caches the snapshot
	private onlineUsers = new Map<string, OnlineUserSnaphot>();
	/**
	 * Gets total completed deposits and approved withdrawals for a user.
	 * Amounts returned in cents.
	 */
	async getPlayerFinancials(userId: string): Promise<PlayerFinancials> {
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

	/**
	 * Lists all users with their active wallet, filtered by operator.
	 * Generic version used by admin and procedures.
	 */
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

	/**
	 * Searches all users by name/ID with active wallet.
	 */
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

	/**
	 * Lists all players with wallet stats, optionally scoped to an operator.
	 * Specialised for Cashier view with financials.
	 */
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

	/**
	 * Searches players by name/ID with wallet stats, optionally scoped to an operator.
	 * Specialised for Cashier search with financials.
	 */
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

	/**
	 * Takes user+wallet rows and enriches each with deposit/withdrawal totals.
	 * Converts all amounts from cents to dollars.
	 */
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

	/**
	 * Gets a user by ID with their active wallet.
	 * Throws ORPCError with code "NOT_FOUND" if user doesn't exist.
	 */
	async getUserById(userId: string): Promise<UserResponse> {
		const userWithWallet = await db.query.users.findFirst({
			where: { id: userId },
			with: {
				activeWallet: true,
			},
		});

		if (!userWithWallet) {
			throw new ORPCError('NOT_FOUND', { message: 'User not found' });
		}

		return { user: userWithWallet as UserWithRelations };
	}

	/**
	 * Gets paginated deposit logs for a user.
	 */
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

	/**
	 * Gets all user IDs, display names, and avatars.
	 */
	async getAllUserNames(): Promise<AllUserNamesResponse> {
		const allUsers = await db
			.select({
				id: users.id,
				displayName: users.displayUsername,
				avatar: users.avatar,
			})
			.from(users);

		return {
			data: allUsers,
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

		// Total count for pagination (count unique games)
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
	/**
	 * Gets the user's most recent game stats (latest bet log).
	 */
	async getMyGameStats(userId: string): Promise<BetLog | null> {
		const stats = await db.query.betLogs.findFirst({
			where: { userId },
			orderBy: (fields) => desc(fields.createdAt),
		});

		return stats ?? null;
	}

	/**
	 * Updates a user's profile fields.
	 * Filters out empty updates and sets updatedAt automatically.
	 * Uses UserRepository to ensure cache consistency.
	 */
	async updateUserProfile(
		userId: string,
		data: UpdateUserData
	): Promise<UpdateUserResponse> {
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		const { id, ...updateData } = data as UpdateUserData & { id?: string };

		if (Object.keys(updateData).length === 0) {
			return { success: true, data: {} };
		}

		const userRepository = repositories.user;
		const updatedUser = await userRepository.update(userId, (user) => ({
			...user,
			...updateData,
			updatedAt: new Date(),
		}));

		if (!updatedUser) {
			throw new ORPCError('NOT_FOUND', { message: 'User not found' });
		}

		return { success: true, data: updateData };
	}

	/**
	 * Updates bot-specific properties for a user.
	 * Only updates fields that are provided.
	 */
	async updateBotProperties(
		userId: string,
		data: UpdateBotData
	): Promise<{ success: boolean }> {
		await db
			.update(users)
			.set({
				...(data.isBot !== undefined && { isBot: data.isBot }),
				...(data.image !== undefined && { avatar: data.image }),
				...(data.emailVerified !== undefined && {
					emailVerified: data.emailVerified,
				}),
				updatedAt: sql`now()`,
			})
			.where(eq(users.id, userId));

		return { success: true };
	}

	// In-memory store for verification codes (in production, use Redis)
	private verificationCodes = new Map<
		string,
		{ code: string; expiresAt: number }
	>();

	/**
	 * Sends a phone verification code via SMS.
	 * Stores the code temporarily and sends via TextBee API.
	 */
	async sendPhoneVerificationCode(
		userId: string,
		data: SendPhoneVerificationData
	): Promise<SendPhoneVerificationResponse> {
		const { phone } = data;

		// Validate phone number (basic US format validation)
		const cleanedPhone = phone.replace(/\D/g, '');
		if (cleanedPhone.length !== 10) {
			throw new ORPCError('BAD_REQUEST', {
				message:
					'Invalid phone number. Please provide a 10-digit US phone number.',
			});
		}

		// Generate 4-digit verification code
		const code = Math.floor(1000 + Math.random() * 9000).toString();

		// Store code with 10-minute expiration
		this.verificationCodes.set(userId, {
			code,
			expiresAt: Date.now() + 10 * 60 * 1000,
		});

		const userRepository = repositories.user;
		await userRepository.update(userId, (user) => ({
			...user,
			phone: cleanedPhone,
		}));

		// Send SMS via TextBee API
		const deviceId = '69b9a96e8c7c0dc696c0d76c';
		const apiKey = '3fb29283-2df1-4d26-8bc8-55c3a317cecb';
		const formattedPhone = `+1${cleanedPhone}`;

		try {
			const response = await fetch(
				`https://api.textbee.dev/api/v1/gateway/devices/${deviceId}/send-sms`,
				{
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
						'x-api-key': apiKey,
					},
					body: JSON.stringify({
						recipients: [formattedPhone],
						message: `Your Cashflow verification code is: ${code}. This code will expire in 10 minutes.`,
					}),
				}
			);

			if (!response.ok) {
				logger.error('Failed to send SMS: ' + (await response.text()));
				throw new ORPCError('INTERNAL_SERVER_ERROR', {
					message: 'Failed to send verification SMS. Please try again.',
				});
			}

			return {
				success: true,
				message: 'Verification code sent successfully.',
			};
		} catch (error) {
			logger.error(
				'Error sending SMS: ' + (error instanceof Error ? error.message : error)
			);
			throw new ORPCError('INTERNAL_SERVER_ERROR', {
				message: 'Failed to send verification SMS. Please try again.',
			});
		}
	}

	/**
	 * Verifies a phone verification code.
	 * Marks phone as verified if code matches.
	 */
	async verifyPhoneCode(
		userId: string,
		data: VerifyPhoneCodeData
	): Promise<VerifyPhoneCodeResponse> {
		const { code } = data;
		const storedVerification = this.verificationCodes.get(userId);

		if (!storedVerification) {
			throw new ORPCError('BAD_REQUEST', {
				message: 'No verification code found. Please request a new code.',
			});
		}

		if (Date.now() > storedVerification.expiresAt) {
			this.verificationCodes.delete(userId);
			throw new ORPCError('BAD_REQUEST', {
				message: 'Verification code has expired. Please request a new code.',
			});
		}

		if (storedVerification.code !== code) {
			throw new ORPCError('BAD_REQUEST', {
				message: 'Invalid verification code. Please try again.',
			});
		}

		const userRepository = repositories.user;

		await userRepository.update(userId, (user) => ({
			...user,
			phoneVerified: true,
		}));

		// Clean up verification code
		this.verificationCodes.delete(userId);

		return {
			success: true,
			message: 'Phone number verified successfully.',
			phoneVerified: true,
		};
	}
	handleConnect(connectionId: string, user: User) {
		const userId = user.id;

		if (!this.activeConnections.has(userId)) {
			this.activeConnections.set(userId, new Set());
		}

		// biome-ignore lint/style/noNonNullAssertion: fixme
		const userConnections = this.activeConnections.get(userId)!;
		userConnections.add(connectionId);

		// Transition: 0 -> 1 (First tab opened)
		if (userConnections.size === 1) {
			const snapshot: OnlineUserSnaphot = {
				id: user.id,
				username: user.displayUsername || user.username || 'Unknown',
				avatar: user.avatar,
				operatorId: user.activeOperatorId,
			};

			this.onlineUsers.set(userId, snapshot);

			// Emitting to eventBus automatically pipes this down the SSE streams
			emitValidated('user.online', {
				userId: snapshot.id,
				operatorId: snapshot.operatorId,
				avatar: snapshot.avatar || '',
				username: snapshot.username,
				activeGameSessionId: '',
			});
		}
	}

	handleDisconnect(connectionId: string, user: User) {
		const userId = user.id;
		const userConnections = this.activeConnections.get(userId);

		if (userConnections) {
			userConnections.delete(connectionId);

			// Transition: 1 -> 0 (All tabs closed)
			if (userConnections.size === 0) {
				this.activeConnections.delete(userId);
				this.onlineUsers.delete(userId);

				emitValidated('user.offline', {
					userId: user.id,
					operatorId: user.activeOperatorId,
				});
			}
		}
	}

	getOnlineUsersSnapshot(): OnlineUserSnaphot[] {
		return Array.from(this.onlineUsers.values());
	}
}

export const usersService = new UsersService();
export const playersService = usersService;

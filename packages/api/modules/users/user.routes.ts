import type { UserContext, UserWithRelations } from '@cashflow/core';
import {
	and,
	db,
	desc,
	eq,
	gameSessions,
	games,
	sql,
	userFavorites,
} from '@cashflow/core';
import z from 'zod';
import { authed } from '../../libs/context';
import { logger } from '../../utils/logger';
import { usersService } from './users.service';

const UserIdSchema = z.object({
	id: z.string().min(1, 'User ID is required'),
});

const PaginationSchema = z.object({
	page: z.coerce.number().min(1).default(1),
	perPage: z.coerce.number().min(1).max(100).default(20),
});

const UserIdWithPaginationSchema = UserIdSchema.merge(PaginationSchema);

const getMe = authed.handler(async ({ context }): Promise<UserContext> => {
	return context.userContext;
});

const getOnline = authed.handler(async () => {
	return usersService.getOnlineUsersSnapshot();
});

const getDepositLogs = authed
	.input(UserIdWithPaginationSchema)
	.handler(async ({ input }) => {
		return usersService.getDepositLogs(input.id, {
			page: input.page,
			perPage: input.perPage,
		});
	});

const getUserById = authed
	.input(z.object({ id: z.string() }))
	.handler(async ({ input }) => {
		return usersService.getUserById(input.id);
	});

const PatchUserSchema = z.object({
	username: z.string().optional(),
	location: z.string().optional(),
	gender: z.enum(['male', 'female', 'unknown']).optional(),
	age: z.number().int().optional(),
	avatar: z.string().optional(),
	cashtag: z.string().optional(),
	cashtagName: z.string().optional(),
	id: z.string().optional(), // Ignored but included for frontend compatibility
});

const patch = authed
	.input(PatchUserSchema)
	.handler(async ({ context, input }) => {
		const userId = context.userContext.user.id;
		return usersService.updateUserProfile(userId, input);
	});

const get = authed.input(z.void()).handler(async () => {
	return { success: true, data: [] };
});

const streaming = authed.handler(async function* () {
	yield { message: { type: 'heartbeat' } };
});

const getMyGameStats = authed.handler(async ({ context }) => {
	const user = context.userContext.user;
	return usersService.getMyGameStats(user.id);
});

const getRecentGames = authed
	.input(z.object({ id: z.string(), page: z.number(), limit: z.number() }))
	.handler(async ({ input }) => {
		logger.debug('getrecnet games called');
		return usersService.getRecentGames(input.id, input.page, input.limit);
	});

const updateBot = authed
	.input(
		z.object({
			isBot: z.boolean().optional(),
			image: z.string().optional(),
			emailVerified: z.boolean().optional(),
		})
	)
	.handler(async ({ context, input }) => {
		const userId = context.userContext.user.id;
		return usersService.updateBotProperties(userId, input);
	});

const sendPhoneCode = authed
	.input(
		z.object({
			phone: z.string().min(10).max(15),
		})
	)
	.handler(async ({ context, input }) => {
		const userId = context.userContext.user.id;
		return usersService.sendPhoneVerificationCode(userId, {
			phone: input.phone,
		});
	});

const verifyPhoneCode = authed
	.input(
		z.object({
			code: z.string().length(4),
		})
	)
	.handler(async ({ context, input }) => {
		const userId = context.userContext.user.id;
		return usersService.verifyPhoneCode(userId, { code: input.code });
	});

const listUsers = authed
	.input(
		z.object({
			page: z.coerce.number().min(1).default(1),
			perPage: z.coerce.number().min(1).max(100).default(20),
			sortKey: z.string().optional(),
			sortDirection: z.enum(['asc', 'desc']).optional(),
			operatorId: z.string().optional(),
		})
	)
	.handler(async ({ input }) => {
		const { page, perPage, sortKey, sortDirection, operatorId } = input;

		const result = await usersService.listUsers(
			operatorId,
			{ page, perPage },
			sortKey && sortDirection
				? { key: sortKey, direction: sortDirection }
				: undefined
		);

		return {
			data: result.data as unknown as UserWithRelations[],
			pagination: result.pagination,
		};
	});

const allUserNames = authed.handler(async () => {
	return usersService.getAllUserNames();
});

/**
 * GET /rpc/users/search
 * Searches users by username for DM initiation
 * Returns minimal info: id, username, avatar
 */
const search = authed
	.input(z.object({ query: z.string().min(1).max(100) }))
	.handler(async ({ input, context }) => {
		const operatorId = context.userContext.user.activeOperatorId;
		const results = await usersService.searchUsers(input.query, operatorId);
		return results.map((u) => ({
			id: u.id,
			username: u.username,
			avatar: u.avatar || null,
		}));
	});

// ============================================================================
// Favorites Sub-Router
// ============================================================================

const AddFavoriteSchema = z.object({
	gameId: z.string().min(1, 'Game ID is required'),
});

const RemoveFavoriteSchema = z.object({
	gameId: z.string().min(1, 'Game ID is required'),
});

const addFavorite = authed
	.input(AddFavoriteSchema)
	.handler(async ({ context, input }) => {
		const userId = context.userContext.user.id;

		await db
			.insert(userFavorites)
			.values({
				userId,
				gameId: input.gameId,
			})
			.onConflictDoNothing();

		return { success: true };
	});

const removeFavorite = authed
	.input(RemoveFavoriteSchema)
	.handler(async ({ context, input }) => {
		const userId = context.userContext.user.id;

		await db
			.delete(userFavorites)
			.where(
				and(
					eq(userFavorites.userId, userId),
					eq(userFavorites.gameId, input.gameId)
				)
			);

		return { success: true };
	});

const listFavorites = authed
	.input(PaginationSchema)
	.handler(async ({ context, input }) => {
		const userId = context.userContext.user.id;
		const { page, perPage } = input;

		const favoritesSubquery = db
			.select({
				id: userFavorites.id,
				gameId: userFavorites.gameId,
				createdAt: userFavorites.createdAt,
			})
			.from(userFavorites)
			.where(eq(userFavorites.userId, userId))
			.orderBy(desc(userFavorites.createdAt))
			.as('favorites_subquery');

		const countResult = await db
			.select({ count: sql`count(*)`.as('count') })
			.from(favoritesSubquery);

		const total = Number(countResult[0]?.count ?? 0);

		const items = await db
			.select({
				id: favoritesSubquery.id,
				gameId: favoritesSubquery.gameId,
				createdAt: favoritesSubquery.createdAt,
				gameName: games.name,
				gameTitle: games.title,
				gameThumbnailUrl: games.thumbnailUrl,
				gameDeveloper: games.developer,
				gameCategory: games.category,
				gameIsActive: games.isActive,
			})
			.from(favoritesSubquery)
			.leftJoin(games, eq(favoritesSubquery.gameId, games.id))
			.orderBy(desc(favoritesSubquery.createdAt))
			.limit(perPage)
			.offset((page - 1) * perPage);

		return {
			items,
			total,
			page,
			perPage,
			totalPages: Math.ceil(total / perPage),
		};
	});

const getMostPlayed = authed.handler(async ({ context }) => {
	const userId = context.userContext.user.id;

	const mostPlayed = await db
		.select({
			gameId: gameSessions.gameId,
			gameName: games.name,
			gameTitle: games.title,
			gameThumbnailUrl: games.thumbnailUrl,
			gameDeveloper: games.developer,
			totalDuration: sql`SUM(${gameSessions.durationSeconds})`.as(
				'total_duration'
			),
		})
		.from(gameSessions)
		.leftJoin(games, eq(gameSessions.gameId, games.id))
		.where(eq(gameSessions.userId, userId))
		.groupBy(
			gameSessions.gameId,
			games.name,
			games.title,
			games.thumbnailUrl,
			games.developer
		)
		.orderBy(desc(sql`SUM(${gameSessions.durationSeconds})`))
		.limit(5);

	return mostPlayed;
});

// ============================================================================
// Bots Sub-Router
// ============================================================================

export const usersRouter = {
	getMe,
	getDepositLogs,
	getUserById,
	patch,
	get,
	streaming,
	getMyGameStats,
	updateBot,
	listUsers,
	allUserNames,
	search,
	getRecentGames,
	getOnline,
	addFavorite,
	removeFavorite,
	listFavorites,
	getMostPlayed,
	sendPhoneCode,
	verifyPhoneCode,
};

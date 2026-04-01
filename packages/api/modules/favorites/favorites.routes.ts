import { and, db, desc, eq, games, sql, userFavorites, gameSessions } from "@cashflow/core";
import z from "zod";
import { authed } from "../../libs/context";

const AddFavoriteSchema = z.object({
  gameId: z.string().min(1, "Game ID is required"),
});

const RemoveFavoriteSchema = z.object({
  gameId: z.string().min(1, "Game ID is required"),
});

const PaginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  perPage: z.coerce.number().min(1).max(100).default(20),
});

const addFavorite = authed.input(AddFavoriteSchema).handler(async ({ context, input }) => {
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

const removeFavorite = authed.input(RemoveFavoriteSchema).handler(async ({ context, input }) => {
  const userId = context.userContext.user.id;

  await db
    .delete(userFavorites)
    .where(and(eq(userFavorites.userId, userId), eq(userFavorites.gameId, input.gameId)));

  return { success: true };
});

const listFavorites = authed.input(PaginationSchema).handler(async ({ context, input }) => {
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
    .as("favorites_subquery");

  const countResult = await db
    .select({ count: sql`count(*)`.as("count") })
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
      totalDuration: sql`SUM(${gameSessions.durationSeconds})`.as("total_duration"),
    })
    .from(gameSessions)
    .leftJoin(games, eq(gameSessions.gameId, games.id))
    .where(eq(gameSessions.userId, userId))
    .groupBy(gameSessions.gameId, games.name, games.title, games.thumbnailUrl, games.developer)
    .orderBy(desc(sql`SUM(${gameSessions.durationSeconds})`))
    .limit(5);

  return mostPlayed;
});

export const favoritesRouter = {
  addFavorite,
  removeFavorite,
  listFavorites,
  getMostPlayed,
};

// import type { Game } from "@cashflow/core";
import {
  and,
  betLogs,
  db,
  desc,
  eq,
  games,
  ne,
  providerResponses,
  sql,
  users,
} from "@cashflow/core";
import { ORPCError } from "@orpc/server";
import z from "zod";
import { authed } from "../../libs/context";
import { logger } from "../../utils/logger";
import { gameSessionService } from "../gameSession/gameSession.service";
import {
  type GetGameDetailsResponse,
  PaginationSchema,
  SearchSchema,
} from "./schema";

/**
 * Sort order for developers as requested by user
 */
const DEVELOPER_ORDER = [
  "cq9",
  "netgame",
  "pragmatic",
  "kickass",
  "nolimit",
  "hacksaw",
  "redtiger",
] as const;

/**
 * GET /rpc/game/list
 * Returns a paginated list of all active games
 */
const list = authed.input(SearchSchema).handler(async ({ input }) => {
  const developerValues = [...DEVELOPER_ORDER];
  const where = and(
    eq(games.isActive, true),
    ne(games.name, "Lobby"),
    sql`${games.developer} IN (${sql.join(
      developerValues.map((s) => sql`${s}`),
      sql`, `,
    )})`,
    input.developer ? sql`${games.developer} = ${input.developer}` : undefined,
    input.isFeatured !== undefined
      ? eq(games.isFeatured, input.isFeatured)
      : undefined,
    input.query ? sql`${games.title} ILIKE ${`%${input.query}%`}` : undefined,
  );

  const subQuery = db

    .select({
      id: games.id,
      name: games.name,
      title: games.title,
      isPortrait: games.isPortrait,
      version: games.version,
      developer: sql<string>`${games.developer}::text`.as("developer"),
      totalBets: games.totalBets,
      totalWins: games.totalWins,
      isActive: games.isActive,
      isFeatured: games.isFeatured,
      // currentRtp: games.currentRtp,
      currentRtp: sql<number>`0`.as("current_rtp"),
      jackpotGroupType: games.jackpotGroupType,
      // thumbnailUrl: games.thumbnailUrl,
      thumbnailUrl: sql<string>`''`.as("thumbnail_url"),
      category: games.category,
      volatility: games.volatility,
      rowNumber:
        sql`ROW_NUMBER() OVER (PARTITION BY ${games.developer}::text ORDER BY ${games.isFeatured} DESC, ${games.createdAt} DESC)`.as(
          "rn",
        ),
    })
    .from(games)
    .where(where)
    .as("sq");

  const items = await db

    .select({
      id: subQuery.id,
      name: subQuery.name,
      version: subQuery.version,
      title: subQuery.title,
      developer: subQuery.developer,
      isPortrait: subQuery.isPortrait,

      totalBets: subQuery.totalBets,
      totalWins: subQuery.totalWins,
      isActive: subQuery.isActive,
      isFeatured: subQuery.isFeatured,
      currentRtp: subQuery.currentRtp,
      jackpotGroupType: subQuery.jackpotGroupType,
      thumbnailUrl: subQuery.thumbnailUrl,
      category: subQuery.category,
      volatility: subQuery.volatility,
    })
    .from(subQuery)
    .orderBy(
      subQuery.rowNumber,
      sql`CASE 
        WHEN ${subQuery.developer} = 'pragmatic' THEN 7
        WHEN ${subQuery.developer} = 'kickass' THEN 6
        WHEN ${subQuery.developer} = 'cq9' THEN 2
        WHEN ${subQuery.developer} = 'nolimit' THEN 3
        WHEN ${subQuery.developer} = 'hacksaw' THEN 4
        WHEN ${subQuery.developer} = 'redtiger' THEN 5
        WHEN ${subQuery.developer} = 'netgame' THEN 1
        ELSE 8
      END`,
      desc(subQuery.totalBets), // Secondary sort by popularity
    )
    .limit(input.perPage)
    .offset((input.page - 1) * input.perPage);

  const totalResult = await db.select({ count: sql`count(*)` }).from(subQuery);

  const total = Number(totalResult[0]?.count ?? 0);
  const results = items.map((item) => ({
    ...item,
    rtp:
      (item.totalBets || 0) === 0
        ? "0.00"
        : (((item.totalWins || 0) / (item.totalBets || 0)) * 100).toFixed(2),
  }));

  return {
    items: results,
    total,
    page: input.page,
    perPage: input.perPage,
    totalPages: Math.ceil(total / input.perPage),
  };
});

const BOT_USERNAMES = [
  "JackpotKing",
  "LuckyStrike",
  "HighRoller99",
  "SlotMaster",
  "BetBigWinBig",
  "CasinoRoyale",
  "SpinToWin",
  "PokerFace",
  "AllInAlex",
  "BlackjackPro",
  "RouletteQueen",
  "CryptoGambler",
  "VegasDreamer",
  "MoneyMaker",
  "WinningStreak",
  "ChanceTaker",
  "FortuneHunter",
  "RiskItAll",
  "GoldenChip",
  "AceHigh",
  "FullHouse",
  "RoyalFlush",
  "SnakeEyes",
  "LadyLuck",
  "WildCard",
  "HotHand",
  "BigBlind",
  "Limitless",
  "GameOn",
  "PlayToWin",
];

const topWins = authed
  .input(z.object({ limit: z.number().default(10) }))
  .handler(async ({ input }) => {
    const wins = await db.query.betLogs.findMany({
      where: { creditsWon: { gt: 0 } },
      limit: input.limit,
      orderBy: (fields) => desc(fields.creditsWon),
      // In a real app, we'd join with userTable to get display names
    });
    const cards = [];
    for await (const win of wins) {
      const user = await db.query.users.findFirst({
        where: { id: win.userId },
      });
      if (!user) {
        // throw new ORPCError("NOT_FOUND", { message: "User not found" })
        const card = {
          id: win.id,
          gameName: win.gameName,
          playerName:
            BOT_USERNAMES[Math.floor(Math.random() * BOT_USERNAMES.length)],
          creditsWon: win.creditsWon,
          createdAt: win.createdAt,
        };
        cards.push(card);
      } else {
        const card = {
          id: win.id,
          gameName: win.gameName,
          playerName: user.username,
          creditsWon: win.creditsWon,
          createdAt: win.createdAt,
        };
        cards.push(card);
      }
    }

    return cards;
  });

/**
 * POST /rpc/game/enter
 * Starts or restarts a game session
 */
// const enter = authed
//   .input(GameNameSchema)
//   .handler(async ({ context, input }) => {
//     // console.log(input);
//     const userResult = await db.query.users.findFirst({
//       where: eq(users.id, context.userContext.user.id),
//     });
//     if (!userResult) {
//       throw new ORPCError("NOT_FOUND", { message: "User not found" });
//     }
//     // console.log(
//     //   `[Router Games] enter handler: sessionId=${context.sessionId}, userId=${context.userContext?.user?.id}`,
//     // );
//     // const userSession: UserContext = (await sessionService.initSession({
//     //   userId: userResult.id,
//     //   gameId: input.name,
//     //   mode: "demo",
//     //   currency: "USD",
//     //   user: undefined,
//     //   gameName: input.name,
//     //   authSessionId: context.sessionId,
//     // })) as UserContext
//     const gameSession = await gameSessionService.createGameSession({
//       userId: context.userContext.user.id,
//       gameName: input.name,
//       walletId: context.userContext.activeWallet.id,
//       authSessionId: context.sessionId,
//       operatorId: context.userContext.user.activeOperatorId,
//       token: context.token,
//     });

//     // Set the game session ID header so the client can use it for subsequent requests
//     // context.resHeaders?.set("x-game-session-id", gameSession.gameSessionId);
//     if (!gameSession) {
//       throw new ORPCError("INTERNAL_SERVER_ERROR", {
//         message: "Failed to create game session",
//       });
//     }
//     let gameUrl = `${BASE_URL}/games/${input.name}/index.html`;
//     const developer = gameSession.developer;
//     const token = context.token;
//     const session = gameSession;
//     let gameId: string | null = session.gameId;
// console.log("==== Game Entered ====");

//     // Validate provider is supported

//     // Build URL using provider-specific builder
//     const buildUrl = getUrlBuilder(developer);
//     const urlParams: GameUrlParams = {
//       gameName: input.name,
//       gameId: session.gameId,
//       token,
//       sessionId: session.gameSessionId,
//       version: input.version,
//       session,
//     };

//     const result = await buildUrl(urlParams);

//     // Emit event for hacksaw provider
//     if (developer === "hacksaw") {
//       eventBus.emit("game.entered", {
//         gameId: session.gameId,
//         gameName: session.gameName,
//         gameVersion: session.gameVersion,
//         developer: session.developer,
//         token: session.token,
//         gameSessionId: session.gameSessionId,
//       });
//     }

//   return {
//     gameUrl: result.gameUrl,
//     session: result.session ?? session,
//     token: result.token,
//   };
// });

const leave = authed.handler(async ({ context }) => {
  logger.debug("Leaving game");
  const activeSession = gameSessionService.getActiveSessionByUserId(
    context.userId,
  );
  if (!activeSession) {
    throw new ORPCError("NOT_FOUND", { message: "Game session not found" });
  }
  await gameSessionService.close(activeSession.gameSessionId, "completed");
  return { success: true };
});

const history = authed
  .input(PaginationSchema)
  .handler(async ({ context, input }) => {
    const records = await db.query.gameSessions.findMany({
      where: { userId: context.userContext.user.id },
      limit: input.perPage,
      offset: (input.page - 1) * input.perPage,
      orderBy: (fields) => desc(fields.createdAt),
    });

    return { record: records };
  });

const categories = authed.handler(async () => {
  return await db
    .select({ category: games.category })
    .from(games)
    .groupBy(games.category);
});

const developers = authed.handler(async () => {
  const result = await db

    .select({ developer: games.developer })
    .from(games)
    .groupBy(games.developer);
  return result.map((r) => r.developer).filter(Boolean) as string[];
});

const getGameDetails = authed
  .input(z.object({ gameId: z.string() }))
  .handler(async ({ input }): Promise<GetGameDetailsResponse> => {
    // Fetch game details
    const game = await db.query.games.findFirst({
      where: { id: input.gameId },
    });
    if (!game) {
      throw new ORPCError("NOT_FOUND", { message: "Game not found" });
    }

    // Fetch last 5 bet logs with user info
    const betLogsWithUsers = await db

      .select({
        id: betLogs.id,
        userId: betLogs.userId,
        gameName: betLogs.gameName,
        creditsBet: betLogs.creditsBet,
        creditsWon: betLogs.creditsWon,
        createdAt: sql<string>`CAST(${betLogs.createdAt} AS TEXT)`,
        username: users.username,
        displayUsername: users.displayUsername,
        avatar: users.avatar,
      })
      .from(betLogs)
      .leftJoin(users, eq(betLogs.userId, users.id))
      .where(eq(betLogs.gameId, input.gameId))
      .orderBy(desc(betLogs.createdAt))
      .limit(5);

    // Fetch last 5 provider responses
    const providerResponsesData = await db
      .select({
        id: providerResponses.id,
        gameName: providerResponses.gameName,
        betAmount: providerResponses.betAmount,
        winAmount: providerResponses.winAmount,
        multiplier: sql<string>`CAST(${providerResponses.multiplier} AS TEXT)`,
        createdAt: sql<string>`CAST(${providerResponses.createdAt} AS TEXT)`,
      })
      .from(providerResponses)
      .where(
        and(eq(providerResponses.gameId, input.gameId), eq(providerResponses.action, "spin")),
      )
      .orderBy(desc(providerResponses.createdAt))
      .limit(5);

    return {
      game,
      betLogs: betLogsWithUsers!,
      providerResponses: providerResponsesData!,
    };
  });

export const gameRouter = {
  list,
  topWins,
  // enter,
  leave,
  history,
  categories,
  developers,
  getGameDetails,
};

import fs from "node:fs";
import path from "node:path";
import { loggingService, logger, vipService } from "@cashflow/api";
import {
  accounts,
  affiliateWithdrawals,
  arcadePlayers,
  arcadeSessions,
  authSessions,
  betLogs,
  blackjackBets,
  db,
  depositLogs,
  gameSessions,
  games as gamesTable,
  initRedis,
  initRepositories,
  operatorDailyStats,
  operators,
  products,
  shutdownManager,
  users,
  vipRewardLogs,
  wallets,
  withdrawalLogs,
} from "@cashflow/core";
import { env } from "@cashflow/core/config/server.env";
import { createId } from "@paralleldrive/cuid2";
import { eq, inArray, like, ne, or, sql } from "drizzle-orm";
import { Bot } from "./bot";
import { assert, panic, SimError } from "./error";
import {
  aggregateWeeklyData,
  displayWeeklyAggregates,
  saveWageAggregates,
  saveWageTrackingData,
} from "./reporting";
import { APPEND_MODE, CONFIG, MODE, productDefaults, TimeState, TRACKING_FILE } from "./shared";
import { validateSimulation } from "./validation";

// --- HELPERS ---
function loadPreviousBotIds(): string[] {
  if (fs.existsSync(TRACKING_FILE)) {
    try {
      const data = fs.readFileSync(TRACKING_FILE, "utf-8");
      return JSON.parse(data);
    } catch (e: unknown) {
      // If file exists but is corrupt, that's a fatal error in strict mode
      throw new SimError("Corrupt tracking file", {
        path: TRACKING_FILE,
        error: e instanceof Error ? e.message : String(e),
      });
    }
  }
  return [];
}

function saveBotIds(ids: string[]) {
  try {
    fs.writeFileSync(TRACKING_FILE, JSON.stringify(ids, null, 2));
  } catch (e: unknown) {
    throw new SimError("Failed to save bot IDs", {
      error: e instanceof Error ? e.message : String(e),
    });
  }
}

async function cleanupAllBotData() {
  logger.info("🧹 Cleaning up ALL bot user data...");

  const nonHouseOps = await db
    .select({ id: operators.id })
    .from(operators)
    .where(ne(operators.name, "HOUSE"));
  const nonHouseOpIds = nonHouseOps.map((o) => o.id);

  const botUsers = await db
    .select()
    .from(users)
    .where(
      or(
        eq(users.isBot, true),
        like(users.email, "%@example.com"),
        inArray(users.activeOperatorId, nonHouseOpIds),
      ),
    );
  logger.info(botUsers.length);

  const botIds = botUsers.map((u) => u.id);
  logger.info(botIds);
  if (botIds.length === 0) return;
  const botOps = await db
    .select({ id: operators.id })
    .from(operators)
    .where(eq(operators.name, "BOT_OP"));
  const botOpIdsOriginal = botOps.map((o) => o.id);
  const botOpIds = botOpIdsOriginal; // Already fetched

  // 1. Delete all transactional data for these bots
  logger.info(`  ...clearing transactional data for ${botIds.length} bots`);
  await db.delete(betLogs).where(inArray(betLogs.userId, botIds));
  await db.delete(gameSessions).where(inArray(gameSessions.userId, botIds));
  await db.delete(authSessions).where(inArray(authSessions.userId, botIds));
  await db.delete(depositLogs).where(inArray(depositLogs.userId, botIds));
  await db.delete(withdrawalLogs).where(inArray(withdrawalLogs.userId, botIds));
  await db.delete(accounts).where(inArray(accounts.userId, botIds));
  await db.delete(vipRewardLogs).where(inArray(vipRewardLogs.userId, botIds));
  await db.delete(affiliateWithdrawals).where(inArray(affiliateWithdrawals.agentId, botIds));
  // await db.delete(providerResponses).where(inArray(providerResponses.userId, botIds)); // providerResponses does not have userId
  await db.delete(blackjackBets).where(inArray(blackjackBets.userId, botIds));
  await db.delete(arcadePlayers).where(inArray(arcadePlayers.userId, botIds));
  await db.delete(arcadeSessions).where(inArray(arcadeSessions.userId, botIds));

  // 1.1 Delete operator daily stats
  if (botOpIds.length > 0) {
    logger.info(`  ...clearing operator stats for ${botOpIds.length} operators`);
    await db.delete(operatorDailyStats).where(inArray(operatorDailyStats.operatorId, botOpIds));
  }

  // 2. Delete users (which reference wallets)
  logger.info("  ...clearing users");
  await db.delete(users).where(inArray(users.id, botIds));

  // 3. Delete wallets
  logger.info("  ...clearing wallets");
  await db.delete(wallets).where(inArray(wallets.userId, botIds));

  // 4. Delete operator-related data
  if (nonHouseOpIds.length > 0) {
    logger.info(
      `  ...clearing products and operators for ${nonHouseOpIds.length} non-house operators`,
    );
    await db.delete(products).where(inArray(products.operatorId, nonHouseOpIds));
    await db.delete(operators).where(inArray(operators.id, nonHouseOpIds));
  }

  logger.info("✨ Cleaned up.");
}

// --- MAIN ---
async function main() {
  logger.info(`🚀 Starting Simulation Seeder [MODE: ${MODE}]`);

  // Initialize wallet configuration required for balance updating.
  initRedis(env.REDIS_URL);
  initRepositories({ redisUrl: env.REDIS_URL, debug: true });

  try {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - CONFIG.days);

    if (!APPEND_MODE) await cleanupAllBotData();
    const NEW_ID = createId();
    // 1. Fetch Operator

    const [operator] = await db
      .insert(operators)
      .values({
        id: NEW_ID,
        name: "BOT_OP",
        slug: "botop",
        currentBankCreditBalance: 1000000000,
      })
      .returning();
    // Check if products exist, if not, create them
    let availableProducts = await db.query.products.findMany({
      where: { operatorId: NEW_ID },
    });

    if (availableProducts.length === 0) {
      const pds = productDefaults.map((product) => ({
        ...product,
        createdAt: new Date(),
        updatedAt: new Date(),
        operatorId: NEW_ID,
        id: createId(),
      }));

      availableProducts = await db.insert(products).values(pds).returning();
      logger.info(`✅ Created ${availableProducts.length} products for operator ${NEW_ID}`);
    } else {
      logger.info(`✅ Found ${availableProducts.length} existing products for operator ${NEW_ID}`);
    }

    assert(operator, "Failed to initialize House Operator");

    // 2. Fetch Assets
    // const availableProducts = await db.query.products.findMany({
    //   where: eq(products.isActive, true),
    // })

    assert(availableProducts.length > 0, "Products found in database");
    if (!availableProducts) return;

    let games = await db.query.games.findMany();

    if (games.length === 0) {
      logger.info("📦 No games found. Seeding from infra/postgres/seed-data/games.json...");
      const seedDataPath = path.resolve(process.cwd(), "../../infra/postgres/seed-data/games.json");
      if (!fs.existsSync(seedDataPath)) {
        throw new SimError("Seed data not found", { path: seedDataPath });
      }
      const rawData = JSON.parse(fs.readFileSync(seedDataPath, "utf-8"));

      const mappedGames = rawData.map((g: any) => ({
        id: g.id,
        version: g.version,
        isActive: g.is_active,
        name: g.name,
        title: g.title ?? g.name, // Fallback if title is null
        category: g.category?.toLowerCase() || "slots",
        thumbnailUrl: g.thumbnail_url,
        url: g.url,
        volatility: g.volatility || 1,
        developer: g.developer,
        currentRtp: g.current_rtp || 0,
        targetRtp: g.target_rtp || 85,
        gameStatus: g.status || "ACTIVE", // Map 'status' to 'gameStatus'
        totalBetAmount: g.total_bet_amount || 0,
        totalWonAmount: g.total_won_amount || 0,
        totalBets: g.total_bets || 0,
        totalWins: g.total_wins || 0,
        hitPercentage: g.hit_percentage || 0,
        totalSecondsPlayed: g.total_seconds_played || 0,
        reelStrips:
          typeof g.reel_strips === "string"
            ? JSON.parse(g.reel_strips)
            : g.reel_strips || { base: {} },
        distinctPlayers: g.distinct_players || [],
        startedAt: g.started_at || new Date().toISOString(),
        minBet: g.min_bet || 100,
        maxBet: g.max_bet || 100000,
        isFeatured: g.is_featured || false,
        goldsvetData: g.goldsvet_data,
        relaxData: g.relax_data,
        hacksawData: g.hacksaw_data,
        paytable: g.paytable,
        linesPercentConfig: g.lines_percent_config,
        createdAt: g.created_at || new Date().toISOString(),
        updatedAt: g.updated_at || new Date().toISOString(),
      }));

      // Insert seeded games
      await db.insert(gamesTable).values(mappedGames);
      games = await db.query.games.findMany();
      logger.info(`✅ Seeded ${games.length} games.`);
    }

    assert(games.length > 0, "No games found in database. Cannot simulate.");

    // 3. Verify Initial State
    const [initialBetCountRes] = await db.select({ count: sql<number>`count(*)` }).from(betLogs);
    const initialBetCount = Number(initialBetCountRes?.count || 0);
    const initialOperatorBalance = operator.currentBankCreditBalance;

    // Capture game stats map
    const initialGameStats = new Map(
      games.map((g) => [
        g.id,
        {
          totalBets: g.totalBets || 0,
          totalBetAmount: g.totalBetAmount || 0,
          totalWonAmount: g.totalWonAmount || 0,
        },
      ]),
    );

    // 4. Create Bots
    const newBots: Bot[] = [];
    logger.info(`   Generating ${CONFIG.users} new bots...`);

    for (let i = 0; i < CONFIG.users; i++) {
      const bot = new Bot(operator.id, availableProducts, startDate, endDate);
      await bot.register(); // This now throws on failure
      newBots.push(bot);
    }

    const previousIds = APPEND_MODE ? loadPreviousBotIds() : [];
    const allBotIds = [...previousIds, ...newBots.map((b) => b.id)];
    saveBotIds(allBotIds);

    // 5. Execution Loop
    TimeState.set(startDate.getTime());
    const msPerDay = 24 * 60 * 60 * 1000;

    for (let day = 0; day < CONFIG.days; day++) {
      const dateStr = new Date(TimeState.now()).toISOString().split("T")[0];
      const activeBots = newBots.filter((b) => b.joinedAt.getTime() <= TimeState.now());
      process.stdout.write(
        `\r📅 Simulating ${dateStr} | Active Users: ${activeBots.length}/${CONFIG.users} `,
      );

      const todaysPlayers = activeBots.sort(() => 0.5 - Math.random());
      const sessionsPerDay = Math.min(
        Math.floor(Math.random() * CONFIG.maxSessionsPerDay) + 1,
        CONFIG.maxSessionsPerDay,
      );

      for (let sessionNum = 0; sessionNum < sessionsPerDay; sessionNum++) {
        for (const bot of todaysPlayers) {
          logger.debug(`[Main] Running playSession for bot ${bot.id}`);
          // playSession throws on any error (bet fail, session start fail)
          await bot.playSession(games);
        }
        TimeState.advance(4 * 60 * 60 * 1000 + Math.random() * (4 * 60 * 60 * 1000));
      }
      TimeState.set(startDate.getTime() + (day + 1) * msPerDay);
    }

    // 6. Flush pending logs before validation
    logger.info("\n📅 Flushing remaining async logs & cache...");
    await loggingService.shutdown();
    await vipService.shutdown();

    await shutdownManager.flushRepositories(10000);

    // 7. Validation
    await validateSimulation(initialOperatorBalance, initialGameStats, initialBetCount, newBots);

    // 8. Reporting
    logger.info("\n📅 Finalizing wage tracking data...");
    for (const bot of newBots) {
      if (bot.weekData) await bot.finalizeCurrentWeek(); // Now async and throws
    }

    const weeklyAggregates = aggregateWeeklyData(newBots);
    saveWageTrackingData(newBots);
    saveWageAggregates(weeklyAggregates);
    displayWeeklyAggregates(weeklyAggregates);

    logger.info("\n✅ Simulation Complete!");
    process.exit(0);
  } catch (error) {
    panic(error, {
      mode: MODE,
      config: CONFIG,
    });
  }
}

main();

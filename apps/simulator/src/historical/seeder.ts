/**
 * Historical data seeder — orchestrates full data generation pipeline.
 * Uses direct DB inserts for maximum throughput.
 *
 * Flow:
 * 1. Safety check
 * 2. Initialize DB + Redis + repositories
 * 3. Wipe all demo operator + user data
 * 4. Create demo operator + products
 * 5. Generate users + wallets
 * 6. For each day: generate deposits → game sessions → spins → withdrawals
 * 7. Flush all batched inserts
 * 8. Validate ledger integrity
 * 9. Output report
 */

import {
  accounts,
  affiliateWithdrawals,
  arcadePlayers,
  arcadeSessions,
  authSessions,
  betLogs,
  blackjackBets,
  chatMessages,
  db,
  depositLogs,
  eq,
  gameSessions,
  inArray,
  initRedis,
  operatorDailyStats,
  operators,
  products,
  providerResponses,
  users,
  vipRewardLogs,
  wallets,
  withdrawalLogs,
} from "@cashflow/core";
import { env } from "@cashflow/core/config/server.env";
import { logger } from "@cashflow/api";
import { createId } from "@paralleldrive/cuid2";
import { DEMO_OPERATOR, MODES, PERSONAS, PRODUCT_DEFAULTS } from "../constants";
import { printHistoricalReport } from "../shared/reporting";
import { randInt } from "../shared/utils";
import { BatchBuffer, batchInsert } from "./batch";
import { createSpin } from "./factories/bet.factory";
import { createDeposit } from "./factories/deposit.factory";
import { createGameSession } from "./factories/game.factory";
import { type GeneratedUser, generateUsers } from "./factories/user.factory";
import { generateWallets } from "./factories/wallet.factory";
import {
  createWithdrawal,
  getWithdrawalAmount,
  shouldWithdraw,
} from "./factories/withdrawal.factory";
import { UserLedger } from "./ledger";
import { getActivityMultiplier, getSessionTimes } from "./time-machine";

interface HistoricalOptions {
  fast: boolean;
  full: boolean;
  users?: number;
  days?: number;
}

interface RunConfig {
  users: number;
  days: number;
  maxSessionsPerDay: number;
  spinsPerSession: number;
}

// ============================================================================
// CLEANUP: Wipe all demo operator + bot data
// ============================================================================

async function cleanupDemoData(): Promise<void> {
  logger.info("🧹 Cleaning up BOT_OP operator and user data...");

  // Find the BOT_OP operator
  const botOp = await db
    .select({ id: operators.id, name: operators.name })
    .from(operators)
    .where(eq(operators.name, "BOT_OP"))
    .limit(1);

  if (botOp.length === 0) {
    logger.info("  No BOT_OP operator found, skipping cleanup.");
    return;
  }

  const botOpId = botOp[0]!.id;
  logger.info(`  Found operator: ${botOp[0]!.name} (${botOpId})`);

  // Delete operator daily stats FIRST (foreign key constraint)
  logger.info("   ...clearing operator stats");
  await db.delete(operatorDailyStats).where(eq(operatorDailyStats.operatorId, botOpId));

  // Find all bot users for this operator
  const botUsers = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.activeOperatorId, botOpId));

  const botIds = botUsers.map((u) => u.id);
  logger.info(`  Found ${botIds.length} bot user(s) to clean up`);

  if (botIds.length > 0) {
    // Delete all transactional data
    logger.info("   ...clearing transactional data");
    await db.delete(betLogs).where(inArray(betLogs.userId, botIds));
    await db.delete(gameSessions).where(inArray(gameSessions.userId, botIds));
    await db.delete(authSessions).where(inArray(authSessions.userId, botIds));
    await db.delete(depositLogs).where(inArray(depositLogs.userId, botIds));
    await db.delete(withdrawalLogs).where(inArray(withdrawalLogs.userId, botIds));
    await db.delete(accounts).where(inArray(accounts.userId, botIds));
    await db.delete(vipRewardLogs).where(inArray(vipRewardLogs.userId, botIds));
    await db.delete(affiliateWithdrawals).where(inArray(affiliateWithdrawals.agentId, botIds));
    await db.delete(blackjackBets).where(inArray(blackjackBets.userId, botIds));
    await db.delete(arcadePlayers).where(inArray(arcadePlayers.userId, botIds));
    await db.delete(arcadeSessions).where(inArray(arcadeSessions.userId, botIds));

    await db.delete(chatMessages).where(inArray(chatMessages.senderId, botIds));
    await db.delete(users).where(inArray(users.id, botIds));
    logger.info("   ...clearing users");
    await db.delete(users).where(inArray(users.id, botIds));

    // Delete wallets
    logger.info("   ...clearing wallets");
    await db.delete(wallets).where(inArray(wallets.userId, botIds));
  }

  // Delete products and operator
  logger.info("   ...clearing products and operator");
  await db.delete(products).where(eq(products.operatorId, botOpId));
  await db.delete(operators).where(eq(operators.id, botOpId));

  logger.info("✨ Cleanup complete. All BOT_OP data wiped.\n");
}

// ============================================================================
// CREATE DEMO OPERATOR + PRODUCTS
// ============================================================================

async function createDemoOperator() {
  logger.info("🏢 Creating demo operator...");

  const operatorId = createId();

  const [operator] = await db
    .insert(operators)
    .values({
      id: operatorId,
      name: DEMO_OPERATOR.name,
      slug: DEMO_OPERATOR.slug,
      currentBankCreditBalance: DEMO_OPERATOR.bankBalance,
    })
    .returning();

  if (!operator) throw new Error("Failed to create demo operator");

  // Create products (deposit packages)
  const productRows = PRODUCT_DEFAULTS.map((p) => ({
    ...p,
    id: createId(),
    operatorId,
    createdAt: new Date(),
    updatedAt: new Date(),
  }));

  const createdProducts = await db.insert(products).values(productRows).returning();
  logger.info(
    `  ✅ Created operator "${DEMO_OPERATOR.name}" (${operatorId}) with ${createdProducts.length} products`,
  );

  return { operator, products: createdProducts };
}

// ============================================================================
// USER + WALLET CREATION
// ============================================================================

async function createUsersAndWallets(
  operatorId: string,
  config: RunConfig,
  startDate: Date,
  endDate: Date,
): Promise<{
  generatedUsers: GeneratedUser[];
  walletMap: Map<string, string>;
}> {
  logger.info(`👥 Generating ${config.users} users...`);

  const generatedUsers = generateUsers(config.users, operatorId, startDate, endDate);
  const generatedWallets = generateWallets(generatedUsers, operatorId);

  // Build wallet lookup: userId → walletId
  const walletMap = new Map<string, string>();
  for (const w of generatedWallets) {
    walletMap.set(w.userId, w.id);
  }

  // FIX: Circular FK dependency analysis:
  // - users.active_wallet_id → wallets.id (FK, NOT NULL) - user NEEDS wallet to exist first
  // - wallets.user_id → users.id (NO FK constraint!) - wallet does NOT need user to exist first
  //
  // Solution: Insert wallets FIRST (userId has no FK constraint), then insert users with activeWalletId set
  
  logger.info("  Inserting wallets first (wallets.userId has no FK constraint)...");
  const walletRows = generatedWallets.map((w) => ({
    ...w,
    createdAt: w.createdAt,
    updatedAt: w.updatedAt,
  }));

  // Validate wallet rows have valid data before inserting
  for (const row of walletRows) {
    if (!row.id) throw new Error(`CRITICAL: Wallet row missing id`);
    if (!row.userId) throw new Error(`CRITICAL: Wallet ${row.id} missing userId`);
    if (!row.operatorId) throw new Error(`CRITICAL: Wallet ${row.id} missing operatorId`);
  }
  
  logger.info(`  Validated ${walletRows.length} wallet rows, FK refs: operatorId=${operatorId}`);
  await batchInsert(wallets, walletRows, "wallets");
  logger.info(`  ✅ Inserted ${walletRows.length} wallets`);

  logger.info("  Inserting users (with activeWalletId set to existing wallet)...");
  const userRows = generatedUsers.map((u) => ({
    id: u.id,
    username: u.username,
    displayUsername: u.displayUsername,
    email: u.email,
    gender: u.gender,
    age: u.age,
    location: u.location,
    avatar: u.avatar,
    cashtag: u.cashtag,
    xp: u.xp,
    vipLevel: u.vipLevel,
    activeOperatorId: operatorId,
    activeWalletId: walletMap.get(u.id)!, // NOW we have the walletId from the map
    isBot: true,
    roles: ["player"],
    createdAt: u.joinedAt,
    updatedAt: u.joinedAt,
  }));

  // Validate user rows have valid FK references before inserting
  for (const row of userRows) {
    if (!row.id) throw new Error(`CRITICAL: User row missing id`);
    if (!row.activeOperatorId) throw new Error(`CRITICAL: User ${row.id} missing activeOperatorId`);
    if (!row.activeWalletId) throw new Error(`CRITICAL: User ${row.id} missing activeWalletId`);
  }
  
  logger.info(`  Validated ${userRows.length} user rows, FK refs: operatorId=${operatorId}, activeWalletId=SET`);
  await batchInsert(users, userRows, "users");
  logger.info(`  ✅ Inserted ${userRows.length} users`);

  // Insert fake auth sessions
  logger.info("  Inserting auth sessions...");
  const sessionRows = generatedUsers.map((u) => ({
    id: `bot-session-${u.id}`,
    userId: u.id,
    token: `bot-token-${u.id}`,
    expiresAt: new Date(u.joinedAt.getTime() + 1000 * 60 * 60 * 24 * 30),
    createdAt: u.joinedAt,
    updatedAt: u.joinedAt,
  }));

  await batchInsert(authSessions, sessionRows, "auth_sessions");

  return { generatedUsers, walletMap };
}

// ============================================================================
// DAILY SIMULATION LOOP
// ============================================================================

async function simulateDays(
  operatorId: string,
  generatedUsers: GeneratedUser[],
  walletMap: Map<string, string>,
  config: RunConfig,
  startDate: Date,
  games: Array<{
    id: string;
    name: string;
    provider: string;
    minBet: number;
    maxBet: number;
  }>,
): Promise<{
  totalDeposits: number;
  totalWithdrawals: number;
  totalBets: number;
  totalWins: number;
  ledgers: Map<string, UserLedger>;
}> {
  const ledgers = new Map<string, UserLedger>();
  const personaDistribution: Record<string, number> = {};

  // Initialize ledgers
  for (const user of generatedUsers) {
    ledgers.set(user.id, new UserLedger(user.id));
    personaDistribution[user.persona] = (personaDistribution[user.persona] || 0) + 1;
  }

  // Batch buffers
  const depositBuffer = new BatchBuffer(depositLogs, "deposit_logs");
  const withdrawalBuffer = new BatchBuffer(withdrawalLogs, "withdrawal_logs");
  const betLogBuffer = new BatchBuffer(betLogs, "bet_logs");
  const providerResponseBuffer = new BatchBuffer(providerResponses, "provider_responses");
  const sessionBuffer = new BatchBuffer(gameSessions, "game_sessions");

  let totalDeposits = 0;
  let totalWithdrawals = 0;
  let totalBets = 0;
  let totalWins = 0;

  const msPerDay = 24 * 60 * 60 * 1000;

  for (let day = 0; day < config.days; day++) {
    const currentDay = new Date(startDate.getTime() + day * msPerDay);
    const dateStr = currentDay.toISOString().split("T")[0];
    const activityMult = getActivityMultiplier(currentDay);

    // Active users (haven't joined yet are filtered out)
    const activeUsers = generatedUsers.filter((u) => u.joinedAt.getTime() <= currentDay.getTime());
    const churnedUsers = generatedUsers.filter((u) => u.persona === "CHURNED" && day > 14);
    const playingUsers = activeUsers.filter((u) => !churnedUsers.includes(u));

    process.stdout.write(
      `\r📅 Day ${day + 1}/${config.days} (${dateStr}) | Active: ${playingUsers.length}/${config.users} | Activity: ${activityMult}x`,
    );

    const sessionsPerDay = Math.max(
      1,
      Math.min(
        Math.floor(Math.random() * config.maxSessionsPerDay * activityMult) + 1,
        config.maxSessionsPerDay * activityMult,
      ),
    );

    const sessionTimes = getSessionTimes(currentDay, sessionsPerDay);

    for (let sessIdx = 0; sessIdx < sessionTimes.length; sessIdx++) {
      const sessionTime = sessionTimes[sessIdx]!;

      // Shuffle playing users for this session
      const todaysPlayers = [...playingUsers].sort(() => Math.random() - 0.5);

      for (const user of todaysPlayers) {
        const persona = user.persona;
        const personaConfig = PERSONAS[persona];
        const ledger = ledgers.get(user.id)!;
        const walletId = walletMap.get(user.id)!;

        // Check play chance
        if (Math.random() > personaConfig.playChance) continue;

        // Deposit if low balance
        if (ledger.balance_ < 300) {
          const deposit = createDeposit(
            user.id,
            walletId,
            operatorId,
            persona,
            ledger.balance_,
            sessionTime,
          );
          // Credits received = real + bonus
          ledger.deposit(deposit.totalAmountReceivedInCents);
          await depositBuffer.addAndFlush(deposit);
          totalDeposits++;
        }

        // Pick a random game
        const game = games[Math.floor(Math.random() * games.length)]!;

        // CRITICAL: Validate FK references before creating game session
        // user.id must reference a valid users.id
        // walletId must reference a valid wallets.id
        // operatorId must reference a valid operators.id
        if (!user.id || user.id.length === 0) {
          throw new Error(`CRITICAL: Invalid user.id for game session: ${JSON.stringify(user)}`);
        }
        if (!walletId || walletId.length === 0) {
          throw new Error(`CRITICAL: Invalid walletId for user ${user.id}`);
        }
        if (!operatorId || operatorId.length === 0) {
          throw new Error(`CRITICAL: Invalid operatorId for user ${user.id}`);
        }

        // CRITICAL FIX: Verify user exists in DB RIGHT BEFORE creating game session
        // This catches cases where user was deleted or became invisible after initial checks
        const userExistsCheck = await db
          .select({ id: users.id, activeOperatorId: users.activeOperatorId })
          .from(users)
          .where(eq(users.id, user.id))
          .limit(1);
        
        if (userExistsCheck.length === 0) {
          // User doesn't exist - this is the root cause!
          logger.error(`[CRITICAL] User ${user.id} does NOT exist in DB!`);
          logger.error(`[CRITICAL] This user was supposedly created earlier but is now missing.`);
          logger.error(`[CRITICAL] Possible causes:`);
          logger.error(`  1. User was deleted by cleanup (operatorId mismatch?)`);
          logger.error(`  2. Transaction was rolled back`);
          logger.error(`  3. Database connection issue`);
          
          // Let's check if any users exist for this operator
          const usersForOperator = await db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.activeOperatorId, operatorId))
            .limit(5);
          logger.error(`[CRITICAL] Users for operator ${operatorId}: ${usersForOperator.length}`);
          for (const u of usersForOperator) {
            logger.error(`  [CRITICAL] Existing user: ${u.id}`);
          }
          
          throw new Error(`CRITICAL: User ${user.id} does not exist in DB - FK constraint will fail`);
        }
        
        if (userExistsCheck[0]!.activeOperatorId !== operatorId) {
          // User exists but has wrong operatorId - this would cause cleanup issues!
          logger.error(`[CRITICAL] User ${user.id} exists but has WRONG operatorId!`);
          logger.error(`[CRITICAL] Expected operatorId: ${operatorId}`);
          logger.error(`[CRITICAL] Actual operatorId: ${userExistsCheck[0]!.activeOperatorId}`);
          throw new Error(`CRITICAL: User ${user.id} has mismatched operatorId`);
        }
        
        // Create game session
        const session = createGameSession(
          user.id,
          walletId,
          operatorId,
          game.id,
          game.name,
          game.provider,
          sessionTime,
        );
        
        // Validate session has valid FK references
        if (!session.id || !session.userId || !session.walletId || !session.operatorId) {
          throw new Error(`CRITICAL: Game session created with invalid FKs: ${JSON.stringify(session)}`);
        }
        
        // DIAGNOSTIC: Log session creation
        logger.info(`[DIAGNOSTIC] Creating game_session: userId=${session.userId}, gameId=${session.gameId}, walletId=${session.walletId}`);
        
        try {
          await sessionBuffer.addAndFlush(session);
        } catch (sessionError) {
          logger.error(`[DIAGNOSTIC] FAILED to insert game_session for userId=${session.userId}: ${sessionError}`);
          throw sessionError;
        }

        // Generate spins
        let spins = config.spinsPerSession;
        spins = Math.floor(spins * personaConfig.spinsMultiplier);
        spins = Math.max(1, spins + randInt(-2, 2));

        let spinTime = new Date(sessionTime);

        for (let i = 0; i < spins; i++) {
          if (ledger.balance_ < 10) break; // Can't bet

          const spin = createSpin(
            session,
            persona,
            ledger.balance_,
            game.minBet,
            game.maxBet,
            spinTime,
          );

          ledger.bet(spin.bet);
          if (spin.win > 0) ledger.win(spin.win);

          await betLogBuffer.addAndFlush(spin.betLog);
          await providerResponseBuffer.addAndFlush(spin.providerResponse);

          totalBets += spin.bet;
          totalWins += spin.win;

          // Advance time between spins
          spinTime = new Date(spinTime.getTime() + 3000 + Math.random() * 3000);
        }

        // Withdrawal check (after session)
        if (shouldWithdraw(persona, ledger.balance_)) {
          const withdrawAmount = getWithdrawalAmount(persona, ledger.balance_);
          if (withdrawAmount >= 100) {
            const withdrawal = createWithdrawal(
              user.id,
              walletId,
              operatorId,
              withdrawAmount,
              new Date(spinTime.getTime() + 60000), // 1 min after last spin
            );
            ledger.withdraw(withdrawAmount);
            await withdrawalBuffer.addAndFlush(withdrawal);
            totalWithdrawals++;
          }
        }
      }
    }
  }

  logger.info("");

  // Final flush all buffers
  logger.info("📦 Flushing remaining batch buffers...");
  const rowsInserted: Record<string, number> = {};
  // CRITICAL: Flush order matters for FK constraints!
  // 1. game_sessions must be flushed BEFORE bet_logs (bet_logs.game_session_id FK)
  // 2. deposit_logs and withdrawal_logs are independent
  rowsInserted["deposit_logs"] = await depositBuffer.flushAll();
  rowsInserted["withdrawal_logs"] = await withdrawalBuffer.flushAll();
  rowsInserted["provider_responses"] = await providerResponseBuffer.flushAll();
  rowsInserted["game_sessions"] = await sessionBuffer.flushAll();
  rowsInserted["bet_logs"] = await betLogBuffer.flushAll();

  return { totalDeposits, totalWithdrawals, totalBets, totalWins, ledgers };
}

// ============================================================================
// LEDGER VALIDATION
// ============================================================================

function validateLedgers(ledgers: Map<string, UserLedger>): {
  valid: boolean;
  errors: string[];
} {
  logger.info("🔍 Validating ledgers...");
  const errors: string[] = [];
  let validCount = 0;

  for (const [userId, ledger] of ledgers) {
    const result = ledger.validate();
    if (result.valid) {
      validCount++;
    } else {
      errors.push(`User ${userId}: ${result.errors.join("; ")}`);
    }
  }

  logger.info(`  ${validCount}/${ledgers.size} ledgers valid`);
  if (errors.length > 0) {
    logger.error(`  ❌ ${errors.length} ledger errors`);
  }

  return { valid: errors.length === 0, errors };
}

// ============================================================================
// MAIN ENTRY
// ============================================================================

export async function runHistorical(options: HistoricalOptions): Promise<void> {
  const startTime = Date.now();

  // Determine config
  let config: RunConfig;
  if (options.full) {
    config = { ...MODES.FULL };
  } else if (options.users || options.days) {
    config = {
      users: options.users ?? MODES.FAST.users,
      days: options.days ?? MODES.FAST.days,
      maxSessionsPerDay: MODES.FAST.maxSessionsPerDay,
      spinsPerSession: MODES.FAST.spinsPerSession,
    };
  } else {
    config = { ...MODES.FAST };
  }

  const modeLabel = options.full
    ? "FULL"
    : options.fast || (!options.users && !options.days)
      ? "FAST"
      : "CUSTOM";
  logger.info(`🚀 Starting Historical Seeder [${modeLabel}]`);
  logger.info(
    `   Users: ${config.users}, Days: ${config.days}, Sessions/day: ${config.maxSessionsPerDay}, Spins/session: ${config.spinsPerSession}`,
  );

  // Initialize infrastructure
  // NOTE: We only init Redis, NOT repositories.
  // The seeder uses direct Drizzle batch inserts (via batchInsert), NOT the repository layer.
  // The repository layer has write-back caching which runs a write queue in the background.
  // This write queue can conflict with the seeder's cleanup operations.
  // Since the seeder doesn't use repositories, we don't need initRepositories().
  logger.info("🔧 Initializing infrastructure...");
  initRedis(env.REDIS_URL);
  logger.info("  ✅ Redis initialized");

  // Clear any stale write queue entries from previous failed runs
  // This prevents FK violation errors when stale entries retry with deleted IDs
  logger.info("🗑️  Clearing write-queue...");
  await Bun.redis.del("write-queue");
  logger.info("  ✅ Write-queue cleared");

  logger.info("▶️  Entering main try block...");
  try {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - config.days);

    // Step 1: Wipe all demo data
    await cleanupDemoData();

    // Step 2: Create demo operator + products
    const { operator, products: operatorProducts } = await createDemoOperator();
    
    // Validate operator was created successfully
    if (!operator?.id) {
      throw new Error("CRITICAL: createDemoOperator returned operator without id");
    }
    if (!operatorProducts || !Array.isArray(operatorProducts)) {
      throw new Error("CRITICAL: createDemoOperator returned invalid products array");
    }
    
    // Log operator details for debugging FK issues
    logger.info(`  Operator details:`);
    logger.info(`    - id: ${operator.id}`);
    logger.info(`    - name: ${operator.name}`);
    logger.info(`    - slug: ${operator.slug}`);
    logger.info(`    - products count: ${operatorProducts.length}`);
    
    // Verify operator exists in DB before proceeding
    const verifyOperator = await db
      .select({ id: operators.id })
      .from(operators)
      .where(eq(operators.id, operator.id))
      .limit(1);
    
    if (verifyOperator.length === 0) {
      throw new Error(`CRITICAL: Operator ${operator.id} not found in database after creation`);
    }
    logger.info(`  ✅ Operator verified in database`);
    
    logger.info(`  Created operator ${operator.id} with ${operatorProducts.length} products`);

    // Step 3: Fetch games from DB
    const allGames = await db.query.games.findMany();
    if (allGames.length === 0) {
      throw new Error("No games found in database. Run the main seed first to populate games.");
    }

    const games = allGames.map((g) => ({
      id: g.id,
      name: g.name,
      provider: g.developer,
      minBet: g.minBet || 20,
      maxBet: g.maxBet || 500,
    }));

    logger.info(`  Found ${games.length} games available\n`);

    // Step 4: Generate users + wallets
    const { generatedUsers, walletMap } = await createUsersAndWallets(
      operator.id,
      config,
      startDate,
      endDate,
    );

    // Verify users were created with valid operator_id
    logger.info("  Verifying users exist in database...");
    const verifyUsers = await db
      .select({ id: users.id, activeOperatorId: users.activeOperatorId })
      .from(users)
      .where(eq(users.activeOperatorId, operator.id))
      .limit(10); // Just check first 10
    
    if (verifyUsers.length === 0) {
      throw new Error(`CRITICAL: No users found with operator_id ${operator.id} after creation`);
    }
    
    // Verify user IDs match what we generated
    for (const user of verifyUsers) {
      if (!user.id) {
        throw new Error(`CRITICAL: User record has null/undefined id`);
      }
      if (!user.activeOperatorId) {
        throw new Error(`CRITICAL: User ${user.id} has null/undefined activeOperatorId`);
      }
      if (user.activeOperatorId !== operator.id) {
        throw new Error(`CRITICAL: User ${user.id} has wrong activeOperatorId: ${user.activeOperatorId} !== ${operator.id}`);
      }
    }
    logger.info(`  ✅ Verified ${verifyUsers.length} users exist with correct operator_id`);

    // Step 5: Run daily simulation
    // DIAGNOSTIC: Verify users exist in DB before starting simulation
    logger.info("🔍 [DIAGNOSTIC] Verifying users exist in DB before simulation...");
    const diagnosticUsers = await db
      .select({ id: users.id, activeOperatorId: users.activeOperatorId })
      .from(users)
      .where(eq(users.activeOperatorId, operator.id))
      .limit(5);
    
    logger.info(`  [DIAGNOSTIC] Found ${diagnosticUsers.length} users for operator ${operator.id}`);
    for (const u of diagnosticUsers) {
      logger.info(`    [DIAGNOSTIC] User: ${u.id} (operator: ${u.activeOperatorId})`);
    }
    
    if (diagnosticUsers.length === 0) {
      throw new Error(`CRITICAL: [DIAGNOSTIC] No users found in DB for operator ${operator.id} before simulation!`);
    }
    logger.info("  [DIAGNOSTIC] ✅ Users verified in DB");
    
    logger.info("");
    const simResults = await simulateDays(
      operator.id,
      generatedUsers,
      walletMap,
      config,
      startDate,
      games,
    );

    // Step 6: Validate
    const ledgerResult = validateLedgers(simResults.ledgers);

    // Step 7: Update wallet balances in DB
    logger.info("💰 Updating final wallet balances...");
    for (const user of generatedUsers) {
      const ledger = simResults.ledgers.get(user.id)!;
      const snapshot = ledger.getSnapshot();
      const walletId = walletMap.get(user.id)!;

      await db
        .update(wallets)
        .set({
          creditBalance: snapshot.balance,
          totalCreditsBet: snapshot.totalBet,
          totalCreditsWon: snapshot.totalWon,
          betCount: snapshot.betCount,
          totalFiatDeposited: snapshot.totalDeposited,
          totalFiatCashedOut: snapshot.totalWithdrawn,
          updatedAt: new Date(),
        })
        .where(eq(wallets.id, walletId));
    }

    // Step 8: The seeder uses direct Drizzle batch inserts, NOT the repository write-back cache.
    // The write queue is only relevant for repository operations, which the seeder doesn't use.
    // We simply clear the write queue to be safe, but don't call shutdownManager.flushRepositories().
    logger.info("🗑️  Clearing write-queue before exit...");
    await Bun.redis.del("write-queue");
    logger.info("  ✅ Write-queue cleared");

    // Step 9: Report
    const personaDistribution: Record<string, number> = {};
    for (const user of generatedUsers) {
      personaDistribution[user.persona] = (personaDistribution[user.persona] || 0) + 1;
    }

    const rowsInserted: Record<string, number> = {
      users: generatedUsers.length,
      wallets: generatedUsers.length,
      auth_sessions: generatedUsers.length,
      ...Object.fromEntries(
        Object.entries({
          deposit_logs: simResults.totalDeposits,
          withdrawal_logs: simResults.totalWithdrawals,
          bet_logs: simResults.totalBets > 0 ? "see batch" : 0,
          provider_responses: simResults.totalBets > 0 ? "see batch" : 0,
          game_sessions: simResults.totalBets > 0 ? "see batch" : 0,
        }).map(([k, v]) => [k, typeof v === "string" ? 0 : v]),
      ),
    };

    printHistoricalReport({
      mode: modeLabel,
      durationMs: Date.now() - startTime,
      operatorId: operator.id,
      operatorName: operator.name,
      totalUsers: generatedUsers.length,
      totalDeposits: simResults.totalDeposits,
      totalWithdrawals: simResults.totalWithdrawals,
      totalBets: simResults.totalBets,
      totalWins: simResults.totalWins,
      rowsInserted,
      personaDistribution,
      ledgerValid: ledgerResult.valid,
      ledgerErrors: ledgerResult.errors,
    });

    logger.info("\n✅ Historical simulation complete!");
  } catch (error) {
    logger.error(`❌ Historical seeder failed: ${error instanceof Error ? error.message : error}`);
    if (error instanceof Error && error.stack) {
      logger.error(error.stack);
    }
    // CRITICAL: Clear write queue to prevent stale entries from causing FK errors
    // We do NOT call shutdownManager.flushRepositories() because:
    // 1. The seeder uses direct batch inserts, not the write queue
    // 2. The write queue may contain stale entries from a running server
    // 3. Flushing it would cause FK errors on deleted users/wallets
    try {
      logger.info("🗑️  Clearing write-queue before exit...");
      await Bun.redis.del("write-queue");
      logger.info("  ✅ Write-queue cleared");
    } catch (clearError) {
      logger.error(`❌ Failed to clear write-queue: ${clearError instanceof Error ? clearError.message : clearError}`);
    }
    process.exit(1);
  }
}

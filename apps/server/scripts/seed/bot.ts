import { betProcessingService, gameSessionService, logger, walletService } from "@cashflow/api";
import { auth } from "@cashflow/core";
import type { DepositLog } from "@cashflow/core/db/tables/types";
import { faker } from "@faker-js/faker";
import {
  authSessions,
  betLogs,
  db,
  depositLogs,
  eq,
  gameSessions,
  users,
  wallets,
  withdrawalLogs,
} from "../db";
import { assert, SimError } from "./error";
import {
  CONFIG,
  generateWinMultiplier,
  getWeightedRandomDate,
  HIT_RATE,
  selectBetAmount,
  TimeState,
  type UserWeekData,
} from "./shared";

// import { inferAdditionalFields } from "@better-auth/client/plugins";
// import { createAuthClient } from "@better-auth/client"

// export const authClient = createAuthClient({
//   plugins: [inferAdditionalFields<typeof auth>()],
// });

// Initialize services

export class Bot {
  id = "";
  authSessionId = "";
  username: string;
  email: string;
  password = "password123";
  cashtag = faker.finance.ethereumAddress();
  operatorId: string;
  balance = 0;
  persona: "WHALE" | "GRINDER" | "CASUAL";
  availableProducts: any[];
  joinedAt: Date;
  status: "online" | "offline";
  betSizeMultiplier: number;
  currentWeekStart: Date | null = null;
  weekData: UserWeekData | null = null;
  weeklyStats: UserWeekData[] = [];

  constructor(operatorId: string, products: any[], simulationStart: Date, simulationEnd: Date) {
    this.operatorId = operatorId;
    this.availableProducts = products;
    this.username = faker.internet.username();
    this.email = faker.internet.email();
    this.status = "online";
    // Persona Assignment
    const rand = Math.random();
    if (rand > 0.9) {
      this.persona = "WHALE";
      this.betSizeMultiplier = 25.0;
    } else if (rand > 0.6) {
      this.persona = "GRINDER";
      this.betSizeMultiplier = 2.5;
    } else {
      this.persona = "CASUAL";
      this.betSizeMultiplier = 1.0;
    }

    this.joinedAt = getWeightedRandomDate(simulationStart, simulationEnd);
    this.initializeWeekTracking(simulationStart);
  }

  // --- INTERNAL HELPERS (No logic changes, just context) ---
  private initializeWeekTracking(startDate: Date) {
    const start = new Date(startDate);
    const dayOfWeek = start.getDay();
    const daysToMonday = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
    start.setDate(start.getDate() + daysToMonday);
    start.setHours(0, 0, 0, 0);
    this.currentWeekStart = new Date(start);
  }

  private getCurrentWeekEnd(): Date {
    if (!this.currentWeekStart) return new Date();
    const end = new Date(this.currentWeekStart);
    end.setDate(end.getDate() + 7);
    return end;
  }

  private ensureWeekDataInitialized(): void {
    // If weekData doesn't exist and we're in a valid week period, initialize it
    if (
      !this.weekData &&
      this.currentWeekStart &&
      TimeState.now() >= this.currentWeekStart.getTime()
    ) {
      this.startNewWeek();
    }
  }

  // private checkWeekBoundary(): void {
  //   if (!this.currentWeekStart) return;
  //   this.ensureWeekDataInitialized(); // Ensure weekData exists before proceeding

  //   const currentDate = new Date(TimeState.now());
  //   const weekEnd = this.getCurrentWeekEnd();

  //   if (currentDate >= weekEnd) {
  //     this.finalizeCurrentWeek();
  //     this.startNewWeek();
  //   }
  // }

  private startNewWeek() {
    if (!this.currentWeekStart) return;
    const newWeekStart = new Date(this.currentWeekStart);
    newWeekStart.setDate(newWeekStart.getDate() + 7);
    this.currentWeekStart = newWeekStart;

    this.weekData = {
      userId: this.id,
      username: this.username,
      persona: this.persona,
      weekStart: new Date(this.currentWeekStart),
      weekEnd: this.getCurrentWeekEnd(),
      startingDepositWR: 0,
      startingBonusWR: 0,
      depositWRAdded: 0,
      bonusWRAdded: 0,
      depositWRCompleted: 0,
      bonusWRCompleted: 0,
      endingDepositWR: 0,
      endingBonusWR: 0,
      totalBetsPlaced: 0,
      totalWins: 0,
      totalDepositAmount: 0,
      totalWithdrawalAmount: 0,
      activeDays: 0,
      sessionsPlayed: 0,
    };
  }

  // --- ACTIONS (STRICT ERROR HANDLING) ---

  async finalizeCurrentWeek() {
    if (!this.weekData) return;

    // If this fails, WE CRASH. No catch.
    const { depositWR, bonusWR } = await this.getCurrentWageRequirements();

    this.weekData.endingDepositWR = depositWR;
    this.weekData.endingBonusWR = bonusWR;
    this.weeklyStats.push({ ...this.weekData });

    logger.info(`📅 [Week Complete] ${this.username} | WR: ${(depositWR / 100).toFixed(2)}`);
    this.weekData = null;
  }

  async getCurrentWageRequirements(): Promise<{
    depositWR: number;
    bonusWR: number;
  }> {
    const userBalance = await db.query.wallets.findFirst({
      where: { userId: this.id },
    });

    // Strict assertion: Wallet must exist if we are querying WR
    assert(userBalance, "Wallet not found during WR check", {
      userId: this.id,
    });

    const activeBonuses = await db.query.depositLogs.findMany({
      where: { userId: this.id },
    });

    const depositWR = userBalance.wagerRemaining || 0;
    const bonusWR = activeBonuses
      .filter((b: DepositLog) => b.status === "active")
      .reduce((sum: number, b: DepositLog) => sum + (b.depositWageringRequiredAfter || 0), 0);

    return { depositWR, bonusWR };
  }

  async register() {
    this.email = this.email.replace(/@[^@]+/, "@example.com");

    // Time travel for creation
    const originalTime = TimeState.now();
    TimeState.set(this.joinedAt.getTime());

    try {
      const response = await auth.api.signUpEmail({
        body: {
          email: this.email,
          password: this.password,
          name: this.username,
          displayUsername: this.username,
          activeOperatorId: this.operatorId,
          isBot: true,
        },
      });

      if (!response?.user) throw new Error("Auth API returned no user object");
      this.id = response.user.id;
      this.authSessionId = `bot-session-${this.id}`;

      // Create fake auth session to satisfy FK constraints
      await db.insert(authSessions).values({
        id: this.authSessionId,
        userId: this.id,
        token: "bot-token",
        expiresAt: new Date(TimeState.now() + 1000 * 60 * 60 * 24 * 30), // 30 days
        updatedAt: new Date(TimeState.now()),
        createdAt: new Date(TimeState.now()),
      });

      await db

        .update(users)
        .set({
          createdAt: this.joinedAt,
          activeOperatorId: this.operatorId,
          roles: ["player"],
          isBot: true,
          displayUsername: this.username,
          avatar: `/images/avatars/avatar-${Math.floor(Math.random() * 20) + 1}.webp`,
          xp: 0,
          vipLevel: 0,
        })
        .where(eq(users.id, this.id));

      await db

        .update(wallets)
        .set({
          createdAt: this.joinedAt,
          updatedAt: this.joinedAt,
        })
        .where(eq(wallets.userId, this.id));

      this.status = "online";
      logger.info(`✅ [Register] ${this.username}`);
    } catch (e: any) {
      // Re-throw as SimError with context
      throw new SimError(`Registration Failed: ${e.message}`, {
        username: this.username,
        email: this.email,
        virtualTime: new Date(TimeState.now()).toISOString(),
      });
    } finally {
      TimeState.set(originalTime);
    }
  }

  async deposit() {
    this.ensureWeekDataInitialized(); // Consolidated week data management

    if (!this.weekData) {
      logger.info(`[Deposit] Week data not initialized for ${this.username}, skipping deposit`);
      return; // Silent return - weekData initialization failed
    }

    const sortedProducts = [...this.availableProducts].sort(
      (a, b) => a.priceInCents - b.priceInCents,
    );
    let product: any;

    if (this.persona === "WHALE") product = sortedProducts[sortedProducts.length - 1];
    else if (this.persona === "GRINDER")
      product = sortedProducts[Math.floor(sortedProducts.length / 2)];
    else product = sortedProducts[0];

    if (!product) return; // Silent return okay here if no products exist, but main.ts checks that.

    try {
      const method = faker.helpers.arrayElement([
        "deposit_cashapp",
        "deposit_instore_cash",
        "deposit_instore_card",
      ]);
      logger.info(product.id);
      const depositLog = await walletService.initiateDeposit(
        this.id,
        this.operatorId,
        product.id,
        method,
        this.cashtag,
        product.amountPaidInCents,
      );

      const success = await walletService.processDepositAndGrantBonus(depositLog.id);

      // STRICT CHECK
      assert(success, "processDepositAndGrantBonus returned false", {
        depositId: depositLog.id,
      });
      // Only add base credits (realAmountReceived), not total (which includes bonus)
      // Bonus goes to separate bonusBalance and has wagering requirements
      const baseCredits = product.amountToReceiveInCredits - (product.bonusTotalInCredits || 0);
      this.balance += baseCredits;
      if (this.weekData) this.weekData.totalDepositAmount += product.priceInCents;

      // Timestamp fix
      const virtualDate = new Date(TimeState.now()); //.toString();
      // const virtualDate = new Date(VIRTUAL_TIME).toString();
      logger.debug("start");
      // const [updatedDeposit] = await db.update(depositLogs).set({
      //   // createdAt: virtualDate,//.toString(),
      //   completedAt: virtualDate //new Date(TimeState.now()),
      // }).where(eq(depositLogs.id, depositLog.id)).returning()
      const [updatedDeposit] = await db
        .update(depositLogs)
        .set({
          completedAt: virtualDate,
        })
        .where(eq(depositLogs.id, depositLog.id))
        .returning();
      logger.debug("end");

      logger.debug(`amountPaidInCents ${updatedDeposit?.amountPaidInCents}`);
      logger.debug(`realAmountReceivedInCents ${updatedDeposit?.realAmountReceivedInCents}`);
      logger.debug(`bonusAmountReceivedInCents ${updatedDeposit?.bonusAmountReceivedInCents}`);
      logger.debug(`totalAmountReceivedInCents ${updatedDeposit?.totalAmountReceivedInCents}`);
      logger.debug(`depositWageringRequiredBefore ${updatedDeposit?.depositWageringRequiredBefore}`);
      logger.debug(`depositWageringRequiredAfter ${updatedDeposit?.depositWageringRequiredAfter}`);
      logger.debug(`totalAmountBefore ${updatedDeposit?.totalAmountBefore}`);
      logger.debug(`totalAmountAfter ${updatedDeposit?.totalAmountAfter}`);

      logger.info(`💳 [Deposit] ${this.username} +${product.priceInCents / 100}`);
    } catch (e: any) {
      throw new SimError(`Deposit Failed: ${e.message}`, {
        userId: this.id,
        product: product.id,
        price: product.priceInCents,
      });
    }
  }

  async playSession(games: any[]) {
    if (this.status !== "online") return;
    if (TimeState.now() < this.joinedAt.getTime()) return;

    this.ensureWeekDataInitialized(); // Consolidated week data management

    if (!this.weekData) {
      logger.info(`[PlaySession] Week data not initialized for ${this.username}, skipping session`);
      return; // Silent return - weekData initialization failed
    }

    // Play chance logic
    const playChance = this.persona === "GRINDER" ? 0.9 : this.persona === "WHALE" ? 0.7 : 0.4;
    if (Math.random() > playChance) return;

    // Balance check / Re-deposit logic
    if (this.balance < 300) {
      if (Math.random() < 0.9999) {
        await this.deposit(); // This throws if it fails
      } else {
        return;
      }
    }

    if (this.weekData) {
      this.weekData.sessionsPlayed += 1;
      const currentDate = new Date(TimeState.now()).toISOString().split("T")[0];
      const weekStartDate = this.weekData.weekStart.toISOString().split("T")[0];
      if (currentDate !== weekStartDate) this.weekData.activeDays += 1;
    } else {
      throw new Error(`Week data not initialized for ${this.username}`);
    }

    // Game Selection
    assert(games.length > 0, "No games provided to playSession");
    const game = games[Math.floor(Math.random() * games.length)];

    const sessionStartTime = new Date(TimeState.now());

    // Start Session - Strict Failure
    let session: any; // Explicit any type for session
    try {
      session = await gameSessionService.restartGameSession(
        this.id,
        this.authSessionId,
        "bot-token",
        game.name,
      );
    } catch (e: any) {
      throw new SimError(`Failed to start game session: ${e.message}`, {
        userId: this.id,
        game: game.name,
      });
    }
    const activeWallet = await db.query.wallets.findFirst({
      where: { userId: this.id },
    });
    assert(session?.gameSessionId, "Game session service returned null/invalid session", {
      userId: this.id,
    });

    // Fix timestamp
    await db

      .update(gameSessions)
      .set({
        createdAt: sessionStartTime,
        updatedAt: sessionStartTime,
      })
      .where(eq(gameSessions.id, session.gameSessionId));

    // Spin Logic
    let spins = CONFIG.spinsPerSession;
    if (this.persona === "GRINDER") spins *= 3;
    if (this.persona === "WHALE") spins = Math.floor(spins * 1.5);

    const gameMinBet = game.minBet || 20;
    const gameMaxBet = game.maxBet || 500;
    let targetBet = selectBetAmount(gameMinBet, gameMaxBet, this.betSizeMultiplier);
    targetBet = Math.max(gameMinBet, Math.min(gameMaxBet, targetBet));

    for (let i = 0; i < spins; i++) {
      let bet = targetBet;
      if (bet > this.balance) bet = Math.floor(this.balance / 10) * 10;
      if (bet < 10) break;

      const isWin = Math.random() < HIT_RATE;
      const winMult = isWin ? generateWinMultiplier() : 0;
      const win = Math.floor(bet * winMult);

      logger.debug(
        `[BOT] Spinning ${game.name} | user: ${this.username} | bet: ${bet} | win: ${win} | balance_before: ${this.balance}`,
      );

      // Process Bet - STRICT FAILURE
      try {
        session.activeWallet = activeWallet;
        const result = await betProcessingService.processBetOutcome(this.id, bet, win, session);
        logger.debug(`Bet result: ${JSON.stringify(result)}`);

        if (!result.success || result.error) {
          logger.error(`Bet error: ${result.error}`);
          throw new Error("Service returned success: false");
        }

        this.balance = result.balance;

        // Patch Log
        const spinTime = new Date(TimeState.now());
        const latestBet = await db.query.betLogs.findFirst({
          where: { userId: this.id },
          orderBy: (betLogs, { desc }) => [desc(betLogs.createdAt)],
        });

        if (latestBet) {
          await db

            .update(betLogs)
            .set({ createdAt: spinTime })
            .where(eq(betLogs.id, latestBet.id));
        }

        if (this.weekData) {
          this.weekData.totalBetsPlaced += bet;
          this.weekData.totalWins += win;
          this.weekData.depositWRAdded += bet;
        }
        logger.debug(
          `[Bot] ${this.username} spun ${game.name} with ${bet} and won ${win} with ${result.balance}`,
        );
      } catch (e: any) {
        throw new SimError(`Bet Processing Failed: ${e.message}`, {
          userId: this.id,
          bet,
          win,
          balance: this.balance,
        });
      }

      TimeState.advance(3000 + Math.random() * 3000);
    }

    // Withdrawal Logic - Strict Failure
    if (this.persona === "WHALE" && this.balance > 100000) await this.withdraw();
    else if (this.persona === "CASUAL" && this.balance > 5000) await this.withdraw();
  }

  async withdraw() {
    const amount = Math.floor(this.balance * 0.9);
    try {
      const method = faker.helpers.arrayElement(["bank_transfer", "crypto", "cashapp", "balance"]);
      const destination = faker.finance.iban();
      const withdrawalLog = await walletService.requestWithdrawal(
        this.id,
        this.operatorId,
        amount,
        method,
        destination,
      );

      assert(withdrawalLog, "Withdrawal service returned undefined");

      this.balance -= amount;
      logger.info(`🏧 [Withdraw] ${this.username} -${(amount / 100).toFixed(2)}`);

      if (this.weekData) this.weekData.totalWithdrawalAmount += amount;

      const virtualDate = new Date(TimeState.now());
      await db

        .update(withdrawalLogs)
        .set({ createdAt: virtualDate })
        .where(eq(withdrawalLogs.id, withdrawalLog.id));
    } catch (e: any) {
      throw new SimError(`Withdrawal Failed: ${e.message}`, {
        userId: this.id,
        amount,
        balance: this.balance,
      });
    }
  }
}

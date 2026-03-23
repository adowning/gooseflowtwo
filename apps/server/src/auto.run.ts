import {
  auth,
  betProcessingService,
  db,
  eq,
  gameSessionService,
  users,
  walletService,
} from "@cashflow/api";
import { env } from "@cashflow/core/config/server.env";

interface BotState {
  id: string;
  username: string;
  email: string;
  password: string;
  operatorId: string;
  isOnline: boolean;
  isLoggingIn: boolean;
  isPlaying: boolean;
  currentGameSessionId: string | null;
  lastActivity: number;
  sessionToken: string | null;
  authSessionId: string | null;
  persona: "WHALE" | "GRINDER" | "CASUAL";
  betSizeMultiplier: number;
}

const BOT_PASSWORD = "password123";
const MIN_ONLINE_BOTS = 0.4;
const MAX_ONLINE_BOTS = 0.6;
const LOGIN_INTERVAL_MIN = 30_000;
const LOGIN_INTERVAL_MAX = 300_000;
const SESSION_DURATION_MIN = 60_000;
const SESSION_DURATION_MAX = 300_000;
const SPINS_PER_SESSION_MIN = 5;
const SPINS_PER_SESSION_MAX = 30;
const SPIN_INTERVAL_MIN = 5_000;
const SPIN_INTERVAL_MAX = 10_000;
const BALANCE_THRESHOLD = 300;
const DEPOSIT_CHANCE = 0.9999;

const HIT_RATE = 0.35;
const TARGET_RTP = 85;
const AVG_WIN_MULTIPLIER = TARGET_RTP / (HIT_RATE * 100);

const WIN_DISTRIBUTION = {
  JACKPOT: { chance: 0.002, minMult: 40, maxMult: 80 },
  BIG: { chance: 0.008, minMult: 10, maxMult: 40 },
  MEDIUM: { chance: 0.15, minMult: 2, maxMult: 10 },
  SMALL: { chance: 0.84, minMult: 0.3, maxMult: 2 },
};

const ALLOWED_BET_AMOUNTS = [10, 20, 50, 80, 100, 120, 150, 200, 500, 1000, 1500, 2000];

function generateWinMultiplier(): number {
  const roll = Math.random();
  let cumulative = 0;

  for (const bucket of Object.values(WIN_DISTRIBUTION)) {
    cumulative += bucket.chance;
    if (roll < cumulative) {
      const rawMult = bucket.minMult + Math.random() * (bucket.maxMult - bucket.minMult);
      return rawMult * AVG_WIN_MULTIPLIER;
    }
  }
  return 1.0 * AVG_WIN_MULTIPLIER;
}

function selectBetAmount(
  gameMinBet: number,
  gameMaxBet: number,
  betSizeMultiplier: number,
): number {
  const validBets = ALLOWED_BET_AMOUNTS.filter(
    (amount) => amount >= gameMinBet && amount <= gameMaxBet,
  );

  if (validBets.length === 0) {
    const closest = ALLOWED_BET_AMOUNTS.reduce((prev, curr) =>
      Math.abs(curr - gameMinBet) < Math.abs(prev - gameMinBet) ? curr : prev,
    );
    return Math.max(gameMinBet, Math.min(gameMaxBet, closest));
  }

  let targetBets: number[] = [];

  if (betSizeMultiplier >= 20) {
    targetBets = validBets.filter((amount) => amount >= 80);
    if (targetBets.length === 0) targetBets = validBets.slice(-3);
    if (Math.random() < 0.2) {
      const highBets = validBets.filter((amount) => amount >= 1000);
      if (highBets.length > 0) targetBets = highBets;
    }
  } else if (betSizeMultiplier >= 2) {
    targetBets = validBets.filter((amount) => amount >= 50 && amount <= 500);
    if (targetBets.length === 0) {
      targetBets = validBets.filter((amount) => amount >= 20 && amount <= 1000);
      if (targetBets.length === 0) targetBets = validBets;
    }
  } else {
    targetBets = validBets.filter((amount) => amount <= 200);
    if (targetBets.length === 0) targetBets = validBets.slice(0, Math.min(5, validBets.length));
  }

  const scaledBets = targetBets.map((amount) => {
    const scaled = Math.floor(amount * Math.min(betSizeMultiplier, 3.0));
    return Math.max(gameMinBet, Math.min(gameMaxBet, scaled));
  });

  const uniqueScaledBets = Array.from(new Set(scaledBets)).sort((a, b) => a - b);

  return uniqueScaledBets[Math.floor(Math.random() * uniqueScaledBets.length)] || 0;
}

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

class BotRunner {
  private bots: Map<string, BotState> = new Map();
  private availableGames: Array<{
    id: string;
    name: string;
    minBet: number;
    maxBet: number;
  }> = [];
  private availableProducts: Array<{
    id: string;
    priceInCents: number;
    amountToReceiveInCredits: number;
    bonusTotalInCredits: number;
  }> = [];
  private operatorId: string | null = null;
  private isRunning = false;
  private timers: Map<string, Timer> = new Map();

  async initialize(): Promise<void> {
    console.log("[AutoRunner] Initializing bot simulation...");

    const botUsers = await db.select().from(users).where(eq(users.isBot, true));
    console.log(`[AutoRunner] Found ${botUsers.length} bot users`);

    if (botUsers.length === 0) {
      console.log("[AutoRunner] No bot users found. Create some with the seed script first.");
      return;
    }

    const firstBot = botUsers[0];
    if (!firstBot?.activeOperatorId) {
      throw new Error("[AutoRunner] No operator found for bots.");
    }
    if (!firstBot.activeOperatorId) {
      throw new Error("[AutoRunner] No operator found for bots.");
    }
    this.operatorId = firstBot.activeOperatorId;

    const gamesList = await db.query.games.findMany();
    this.availableGames = gamesList
      .filter((g) => g.isActive && g.name !== "Lobby")
      .map((g) => ({
        id: String(g.id),
        name: String(g.name),
        minBet: (g.minBet as number) || 20,
        maxBet: (g.maxBet as number) || 500,
      }));
    console.log(`[AutoRunner] Found ${this.availableGames.length} games`);

    const productsList = await db.query.products.findMany({
      where: { operatorId: this.operatorId },
    });
    this.availableProducts = productsList.map((p) => ({
      id: p.id,
      priceInCents: p.priceInCents,
      amountToReceiveInCredits: p.amountToReceiveInCredits,
      bonusTotalInCredits: p.bonusTotalInCredits || 0,
    }));
    console.log(`[AutoRunner] Found ${this.availableProducts.length} products`);

    for (const user of botUsers) {
      const rand = Math.random();
      let persona: "WHALE" | "GRINDER" | "CASUAL";
      let betSizeMultiplier: number;

      if (rand > 0.9) {
        persona = "WHALE";
        betSizeMultiplier = 25.0;
      } else if (rand > 0.6) {
        persona = "GRINDER";
        betSizeMultiplier = 2.5;
      } else {
        persona = "CASUAL";
        betSizeMultiplier = 1.0;
      }

      const botState: BotState = {
        id: user.id,
        username: user.username || `bot_${user.id.slice(0, 8)}`,
        email: user.email || `bot_${user.id.slice(0, 8)}@bot.local`,
        password: BOT_PASSWORD,
        operatorId: user.activeOperatorId || this.operatorId,
        isOnline: false,
        isLoggingIn: false,
        isPlaying: false,
        currentGameSessionId: null,
        lastActivity: Date.now(),
        sessionToken: null,
        authSessionId: null,
        persona,
        betSizeMultiplier,
      };
      this.bots.set(user.id, botState);
    }

    console.log(`[AutoRunner] Initialized ${this.bots.size} bots`);
  }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;

    console.log("[AutoRunner] Starting bot simulation...");

    const totalBots = this.bots.size;
    const targetOnline = Math.floor(
      totalBots * (MIN_ONLINE_BOTS + Math.random() * (MAX_ONLINE_BOTS - MIN_ONLINE_BOTS)),
    );

    const botArray = Array.from(this.bots.values());
    const shuffled = botArray.sort(() => Math.random() - 0.5);

    for (let i = 0; i < Math.min(targetOnline, shuffled.length); i++) {
      const bot = shuffled[i];
      if (bot) {
        const delay = randomBetween(0, 30_000);
        this.scheduleLogin(bot.id, delay);
      }
    }

    this.scheduleRebalancing();
  }

  async stop(): Promise<void> {
    this.isRunning = false;
    for (const timer of Array.from(this.timers.values())) {
      clearTimeout(timer);
    }
    this.timers.clear();

    // Close all active game sessions
    const botsWithSessions = Array.from(this.bots.values()).filter((b) => b.currentGameSessionId);
    for (const bot of botsWithSessions) {
      if (bot.currentGameSessionId) {
        try {
          await gameSessionService.close(bot.currentGameSessionId, "completed");
          bot.currentGameSessionId = null;
        } catch {
          // Ignore close errors
        }
      }
    }

    console.log("[AutoRunner] Stopped bot simulation");
  }

  private scheduleLogin(botId: string, delay: number): void {
    const existingTimer = this.timers.get(`login_${botId}`);
    if (existingTimer) clearTimeout(existingTimer);

    const timer = setTimeout(() => this.loginBot(botId), delay) as unknown as Timer;
    this.timers.set(`login_${botId}`, timer);
  }

  private scheduleLogout(botId: string, delay: number): void {
    const existingTimer = this.timers.get(`logout_${botId}`);
    if (existingTimer) clearTimeout(existingTimer);

    const timer = setTimeout(() => this.logoutBot(botId), delay) as unknown as Timer;
    this.timers.set(`logout_${botId}`, timer);
  }

  private schedulePlaySession(botId: string, delay: number): void {
    const existingTimer = this.timers.get(`play_${botId}`);
    if (existingTimer) clearTimeout(existingTimer);

    const timer = setTimeout(async () => {
      const bot = this.bots.get(botId);
      // Clean up any stale session before starting new one
      if (bot?.currentGameSessionId) {
        try {
          await gameSessionService.close(bot.currentGameSessionId, "completed");
          bot.currentGameSessionId = null;
        } catch {
          // Session might already be closed
          bot.currentGameSessionId = null;
        }
      }
      await this.runPlaySession(botId);
    }, delay) as unknown as Timer;
    this.timers.set(`play_${botId}`, timer);
  }

  private scheduleRebalancing(): void {
    const timer = setInterval(() => this.rebalanceOnlineBots(), 60_000) as unknown as Timer;
    this.timers.set("rebalance", timer);
  }

  private async loginBot(botId: string): Promise<void> {
    const bot = this.bots.get(botId);
    if (!bot || bot.isOnline || bot.isLoggingIn) return;

    bot.isLoggingIn = true;

    try {
      const result = await auth.api.signInEmail({
        body: {
          email: bot.email,
          password: bot.password,
        },
      });

      if (!result?.token || !result?.user) {
        console.log(`[AutoRunner] Failed to login bot ${bot.username}`);
        this.scheduleLogin(botId, randomBetween(LOGIN_INTERVAL_MIN, LOGIN_INTERVAL_MAX));
        return;
      }

      bot.isOnline = true;
      bot.sessionToken = result.token;
      bot.authSessionId = `auto-session-${bot.id}`;
      bot.lastActivity = Date.now();

      // console.log(`[AutoRunner] Bot ${bot.username} logged in (${bot.persona})`);

      this.schedulePlaySession(botId, randomBetween(5_000, 30_000));

      const sessionDuration = randomBetween(LOGIN_INTERVAL_MIN, LOGIN_INTERVAL_MAX);
      this.scheduleLogout(botId, sessionDuration);
    } catch (error) {
      console.log(`[AutoRunner] Login error for ${bot.username}: ${error}`);
      this.scheduleLogin(botId, randomBetween(LOGIN_INTERVAL_MIN, LOGIN_INTERVAL_MAX));
    } finally {
      bot.isLoggingIn = false;
    }
  }

  private async logoutBot(botId: string): Promise<void> {
    const bot = this.bots.get(botId);
    if (!bot || !bot.isOnline) return;

    // Cancel any pending play session timer
    const playTimer = this.timers.get(`play_${botId}`);
    if (playTimer) {
      clearTimeout(playTimer);
      this.timers.delete(`play_${botId}`);
    }

    try {
      if (bot.sessionToken) {
        await auth.api.signOut({
          headers: new Headers({ authorization: `Bearer ${bot.sessionToken}` }),
        });
      }

      if (bot.currentGameSessionId) {
        try {
          await gameSessionService.close(bot.currentGameSessionId, "completed");
        } catch {
          // Session might already be closed
        }
      }

      bot.isOnline = false;
      bot.isPlaying = false;
      bot.sessionToken = null;
      bot.authSessionId = null;
      bot.currentGameSessionId = null;

      // console.log(`[AutoRunner] Bot ${bot.username} logged out`);

      this.scheduleLogin(botId, randomBetween(LOGIN_INTERVAL_MIN, LOGIN_INTERVAL_MAX));
    } catch (error) {
      console.log(`[AutoRunner] Logout error for ${bot.username}: ${error}`);
    }
  }

  private async runPlaySession(botId: string): Promise<void> {
    const bot = this.bots.get(botId);
    if (!bot || !bot.isOnline || !bot.sessionToken || bot.isPlaying) return;

    // Guard: prevent duplicate sessions
    if (bot.currentGameSessionId) {
      console.log(
        `[AutoRunner] Bot ${bot.username} already has active session (${bot.currentGameSessionId}), skipping new session creation`,
      );
      return;
    }

    bot.isPlaying = true;

    try {
      const wallet = await db.query.wallets.findFirst({
        where: { userId: bot.id },
      });

      if (!wallet) {
        console.log(`[AutoRunner] No wallet for bot ${bot.username}`);
        return;
      }

      let balance = Number(wallet.creditBalance);

      if (balance < BALANCE_THRESHOLD) {
        if (Math.random() < DEPOSIT_CHANCE) {
          await this.makeDeposit(bot, balance);
          const updatedWallet = await db.query.wallets.findFirst({
            where: { userId: bot.id },
          });
          balance = updatedWallet ? Number(updatedWallet.creditBalance) : balance;
        } else {
          return;
        }
      }

      const game = this.availableGames[Math.floor(Math.random() * this.availableGames.length)];
      if (!game) {
        console.log(`[AutoRunner] No games available for bot ${bot.username}`);
        return;
      }

      const spinsCount = randomBetween(SPINS_PER_SESSION_MIN, SPINS_PER_SESSION_MAX);

      let session: any;
      if (!this.operatorId) {
        throw new Error("[AutoRunner] No operator found for bots.");
      }
      try {
        // userId: string;
        // gameName: string;
        // walletId: string;
        // token: string;
        // authSessionId: string;
        // operatorId: string;
        // player?: AbstractPlayer;
        session = await gameSessionService.createGameSession({
          userId: bot.id,
          walletId: wallet.id,
          authSessionId: bot.authSessionId || `auto-session-${bot.id}`,
          token: bot.sessionToken,
          gameName: game.name,
          operatorId: this.operatorId,
        });

        bot.currentGameSessionId = session.gameSessionId;
        session.activeWallet = wallet;

        // console.log(`[AutoRunner] Bot ${bot.username} started session on ${game.name}`);
      } catch (error) {
        console.log(`[AutoRunner] Failed to start session for ${bot.username}: ${error}`);
        return;
      }

      let spins = spinsCount;
      if (bot.persona === "GRINDER") spins *= 3;
      if (bot.persona === "WHALE") spins = Math.floor(spins * 1.5);

      const gameMinBet = game.minBet;
      const gameMaxBet = game.maxBet;
      let targetBet = selectBetAmount(gameMinBet, gameMaxBet, bot.betSizeMultiplier);
      targetBet = Math.max(gameMinBet, Math.min(gameMaxBet, targetBet));

      const spin = async (): Promise<void> => {
        if (!this.isRunning || !bot.isOnline || spins <= 0) return;

        let bet = targetBet;
        if (bet > balance) bet = Math.floor(balance / 10) * 10;
        if (bet < 10) {
          console.log(`[AutoRunner] Bot ${bot.username} ran out of balance`);
          return;
        }

        const isWin = Math.random() < HIT_RATE;
        const winMult = isWin ? generateWinMultiplier() : 0;
        const win = Math.floor(bet * winMult);

        try {
          const result = await betProcessingService.processBetOutcome(bot.id, bet, win, session);

          if (!result.success) {
            console.log(`[AutoRunner] Bet failed for ${bot.username}: ${result.error}`);
            return;
          }

          balance = result.balance;
          spins--;

          bot.lastActivity = Date.now();
        } catch (error) {
          console.log(`[AutoRunner] Spin error for ${bot.username}: ${error}`);
        }

        if (spins > 0 && this.isRunning && bot.isOnline) {
          const nextSpinDelay = randomBetween(SPIN_INTERVAL_MIN, SPIN_INTERVAL_MAX);
          setTimeout(spin, nextSpinDelay);
        } else {
          // Session ended (either completed or bot went offline)
          bot.isPlaying = false;

          if (spins <= 0 && bot.isOnline) {
            try {
              await gameSessionService.close(session.gameSessionId, "completed");
              bot.currentGameSessionId = null;
              // console.log(`[AutoRunner] Bot ${bot.username} finished session on ${game.name}`);
            } catch {
              // Ignore close errors
            }

            if (this.isRunning && bot.isOnline) {
              const nextSessionDelay = randomBetween(SESSION_DURATION_MIN, SESSION_DURATION_MAX);
              this.schedulePlaySession(botId, nextSessionDelay);
            }
          }
        }
      };

      spin();
    } finally {
      // Note: isPlaying is reset in the spin function when session ends
      // This handles early returns (no wallet, no balance, etc.)
      bot.isPlaying = false;
    }
  }

  private async makeDeposit(bot: BotState, _currentBalance: number): Promise<void> {
    if (this.availableProducts.length === 0) return;

    const sortedProducts = [...this.availableProducts].sort(
      (a, b) => a.priceInCents - b.priceInCents,
    );

    let product: (typeof this.availableProducts)[number] | undefined;
    if (bot.persona === "WHALE") {
      product = sortedProducts[sortedProducts.length - 1];
    } else if (bot.persona === "GRINDER") {
      product = sortedProducts[Math.floor(sortedProducts.length / 2)];
    } else {
      product = sortedProducts[0];
    }

    if (!product) return;

    try {
      const depositLog = await walletService.initiateDeposit(
        bot.id,
        bot.operatorId,
        product.id,
        "deposit_cashapp",
        `$${bot.username.slice(0, 8)}`,
        product.priceInCents,
      );

      const success = await walletService.processDepositAndGrantBonus(depositLog.id);

      if (success) {
        // console.log(`[AutoRunner] Bot ${bot.username} deposited +${product.priceInCents / 100}`);
      }
    } catch (error) {
      console.log(`[AutoRunner] Deposit failed for ${bot.username}: ${error}`);
    }
  }

  private rebalanceOnlineBots(): void {
    if (!this.isRunning) return;

    const onlineBots = Array.from(this.bots.values()).filter((b) => b.isOnline);
    const totalBots = this.bots.size;
    const onlineCount = onlineBots.length;

    const minOnline = Math.floor(totalBots * MIN_ONLINE_BOTS);
    const maxOnline = Math.floor(totalBots * MAX_ONLINE_BOTS);

    if (onlineCount < minOnline) {
      const offlineBots = Array.from(this.bots.values()).filter((b) => !b.isOnline);
      const toLogin = offlineBots.sort(() => Math.random() - 0.5).slice(0, minOnline - onlineCount);

      for (const bot of toLogin) {
        this.scheduleLogin(bot.id, randomBetween(0, 30_000));
      }
    } else if (onlineCount > maxOnline) {
      const toLogout = onlineBots.sort(() => Math.random() - 0.5).slice(0, onlineCount - maxOnline);

      for (const bot of toLogout) {
        this.scheduleLogout(bot.id, randomBetween(0, 10_000));
      }
    }
  }

  getStats(): { total: number; online: number; sessions: number } {
    const bots = Array.from(this.bots.values());
    return {
      total: bots.length,
      online: bots.filter((b) => b.isOnline).length,
      sessions: bots.filter((b) => b.currentGameSessionId).length,
    };
  }
}

export const autoRunner = new BotRunner();

export async function startAutoRunner(): Promise<void> {
  if (env.NODE_ENV !== "development") {
    console.log("[AutoRunner] Skipping auto-runner in non-development environment");
    return;
  }

  await autoRunner.initialize();
  autoRunner.start();
}

export async function stopAutoRunner(): Promise<void> {
  await autoRunner.stop();
}

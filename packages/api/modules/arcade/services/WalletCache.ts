/**
 * ai/packages/api/modules/arcade/services/WalletCache.ts
 */
import { db, eventBus } from "@cashflow/core";
import { betProcessingService } from "../../gameplay";
import type { ActiveSession } from "../../gameSession";

interface CachedWallet {
  userId: string;
  balance: number;
  sessionToken?: string;
  operatorId?: string;
  currency: string;
  activeSession?: ActiveSession;
}

interface CachedOperatorWallet {
  operatorId: string;
  balance: number;
}

// Differentiate bet/win outcomes from generic adjustments
interface Outcome {
  wagerAmount: number;
  creditsWon: number;
}

export class WalletCache {
  private static instance: WalletCache;

  private wallets: Map<string, CachedWallet> = new Map();
  private operatorWallets: Map<string, CachedOperatorWallet> = new Map();

  private pendingOutcomes: Map<string, Outcome[]> = new Map();
  private syncInterval: NodeJS.Timer | null = null;

  private readonly FLUSH_INTERVAL_MS = 2000;
  private readonly BATCH_SIZE = 10;
  private readonly WIN_THRESHOLD = 200; // $2 - flush immediately on wins >= $2
  private readonly WAGER_THRESHOLD = 500; // $5 - flush when accumulated wagers >= $5

  private constructor() {
    this.startSyncLoop();
  }

  public static getInstance(): WalletCache {
    if (!WalletCache.instance) {
      WalletCache.instance = new WalletCache();
    }
    return WalletCache.instance;
  }

  public async loadWallet(
    userId: string,
    sessionToken?: string,
    activeSession?: ActiveSession,
  ): Promise<number> {
    console.log(`[WalletCache] Loading Wallet for ${userId}`);
    if (this.wallets.has(userId)) {
      const wallet = this.wallets.get(userId)!;
      if (sessionToken) wallet.sessionToken = sessionToken;
      if (activeSession) wallet.activeSession = activeSession;
      if (wallet.operatorId) await this.loadOperatorWallet(wallet.operatorId);
      return wallet.balance;
    }

    try {
      const user = await db.query.users.findFirst({
        where: { id: userId },
      });

      if (!user) return 0;

      const walletRecord = await db.query.wallets.findFirst({
        where: { id: user.activeWalletId },
      });

      if (!walletRecord) return 0;

      const cachedWallet: CachedWallet = {
        userId,
        balance: Number(walletRecord.creditBalance),
        operatorId: walletRecord.operatorId,
        sessionToken,
        currency: "USD",
        activeSession,
      };

      this.wallets.set(userId, cachedWallet);
      console.log(`[WalletCache] Set Wallet for ${userId}: ${cachedWallet.operatorId}`);
      if (walletRecord.operatorId) {
        await this.loadOperatorWallet(walletRecord.operatorId);
      }
      console.log(`[WalletCache] Loaded Wallet for ${userId}: ${cachedWallet.balance}`);
      return cachedWallet.balance;
    } catch (e) {
      console.error(`[WalletCache] DB Fetch Error for ${userId}`, e);
      return 0;
    }
  }

  public async loadOperatorWallet(operatorId: string): Promise<void> {
    console.log(`[WalletCache] Loading Operator Wallet for ${operatorId}`);
    console.log(`[WalletCache] Operator Wallets: ${this.operatorWallets.has(operatorId)}`);
    // if (this.operatorWallets.has(operatorId)) return;
    try {
      const op = await db.query.operators.findFirst({
        where: { id: operatorId },
      });
      console.log(`[WalletCache] Operator: ${JSON.stringify(op)}`);
      this.operatorWallets.set(operatorId, {
        operatorId,
        balance: Number(op?.currentBankCreditBalance),
      });
      console.log(`[WalletCache] Operator Wallets: ${JSON.stringify(this.operatorWallets)}`);
      console.log(
        `[WalletCache] Loaded Operator Wallet for ${operatorId}: ${op?.currentBankCreditBalance}`,
      );
    } catch (e) {
      console.error(e);
    }
  }

  // --- SEMANTIC PUBLIC API ---

  /**
   * Process a Gameplay Wager.
   * Atomic Transfer: User -> Operator
   */
  public wager(userId: string, amount: number): boolean {
    const success = this.transfer(userId, "OPERATOR", amount, "BET");
    if (!success) {
      const wallet = this.wallets.get(userId);
      eventBus.emit("wallet.insufficient_funds", {
        userId,
        requiredAmount: amount,
        currentBalance: wallet?.balance || 0,
      });
    }
    return success;
  }

  /**
   * Process a Gameplay Win.
   * Atomic Transfer: Operator -> User
   */
  public payout(userId: string, amount: number): void {
    this.transfer("OPERATOR", userId, amount, "WIN");
  }

  public setOperatorBalance(operatorId: string, balance: number): void {
    const wallet = this.operatorWallets.get(operatorId);
    if (wallet) {
      wallet.balance = balance;
    } else {
      this.operatorWallets.set(operatorId, { operatorId, balance });
    }
  }

  /**
   * Admin/System Action: Inject funds into an Operator Bank.
   * (Does not affect any user wallet)
   */
  public topUpBank(operatorId: string, amount: number): void {
    const wallet = this.operatorWallets.get(operatorId);
    if (wallet) {
      wallet.balance += amount;
      // Note: We'd likely want to log this admin action to DB too
    }
  }

  public getBalance(userId: string): number {
    return this.wallets.get(userId)?.balance || 0;
  }

  public getBank(operatorId: string): number {
    return this.operatorWallets.get(operatorId)?.balance || 0;
  }
  /**
   * Safely retrieves the operator balance.
   * If the operator wallet is not currently in the cache, it fetches it from the database first.
   * * @param operatorId The ID of the operator.
   * @returns The operator's balance, or undefined if the operator does not exist.
   */
  public async getOperatorBalanceSafe(operatorId: string): Promise<number | undefined> {
    // 1. Check if we already have it in memory
    if (!this.operatorWallets.has(operatorId)) {
      // 2. If not, await the DB fetch to load it into the cache
      await this.loadOperatorWallet(operatorId);
    }

    // 3. Return the cached balance (will be undefined if loadOperatorWallet failed to find it)
    const wallet = this.operatorWallets.get(operatorId);
    return wallet?.balance;
  }
  // --- CORE LOGIC (CONSOLIDATED) ---

  /**
   * The single source of truth for moving money.
   * Handles:
   * 1. Balance Checks
   * 2. Atomic Updates (Double Entry)
   * 3. Logging Triggers
   */
  /**
   * Round to 2 decimal places to avoid floating-point precision errors
   */
  private roundToCents(value: number): number {
    return Math.round(value * 100) / 100;
  }

  private transfer(
    fromId: string | "OPERATOR",
    toId: string | "OPERATOR",
    amount: number,
    type: "BET" | "WIN",
  ): boolean {
    // 1. Identify Participants
    const userId = fromId === "OPERATOR" ? toId : fromId;
    const userWallet = this.wallets.get(userId);

    if (!userWallet || !userWallet.operatorId) {
      console.log(
        `[WalletCache:DEBUG] Transfer FAILED - no wallet or operatorId for userId=${userId}`,
      );
      return false;
    }

    // Resolve Operator Wallet
    const _opWallet = this.operatorWallets.get(userWallet.operatorId);

    // 2. Validate Funds (Only relevant if Source is User)
    if (type === "BET") {
      if (userWallet.balance < amount) return false; // Insufficient Funds
    }
    // If Source is Operator (WIN), we typically allow debt (negative balance)
    // or handle bankruptcy elsewhere, so we rarely block a payout here.

    // DEBUG: Log balance BEFORE transfer
    const balanceBefore = userWallet.balance;
    console.log(
      `[WalletCache:DEBUG] ${type} userId=${userId} amount=${amount} balanceBefore=${balanceBefore} opWalletExists=${!!_opWallet}`,
    );

    // 3. Execute Transfer
    if (type === "BET") {
      userWallet.balance = this.roundToCents(userWallet.balance - amount);
      if (_opWallet) _opWallet.balance = this.roundToCents(_opWallet.balance + amount);
    } else {
      userWallet.balance = this.roundToCents(userWallet.balance + amount);
      if (_opWallet) _opWallet.balance = this.roundToCents(_opWallet.balance - amount);
    }

    // DEBUG: Log balance AFTER transfer
    console.log(
      `[WalletCache:DEBUG] ${type} userId=${userId} balanceAfter=${userWallet.balance} netDelta=${type === "BET" ? -amount : amount}`,
    );

    // 4. Log Outcome (convert dollars to cents for database)
    this.addOutcome(userId, {
      wagerAmount: type === "BET" ? Math.round(amount * 100) : 0,
      creditsWon: type === "WIN" ? Math.round(amount * 100) : 0,
    });

    return true;
  }

  // --- PERSISTENCE ---

  private addOutcome(userId: string, outcome: Outcome) {
    let buffer = this.pendingOutcomes.get(userId);
    if (!buffer) {
      buffer = [];
      this.pendingOutcomes.set(userId, buffer);
    }
    buffer.push(outcome);

    // Calculate accumulated wager in this buffer
    const accumulatedWager = buffer.reduce((sum, o) => sum + o.wagerAmount, 0);

    console.log(
      `[WalletCache:DEBUG] Added outcome for ${userId}, buffer size: ${buffer.length} | win: ${outcome.creditsWon} | wager: ${outcome.wagerAmount} | accumulated: ${accumulatedWager}`,
    );

    // Flush if any threshold is exceeded:
    // - Batch size: 10 outcomes
    // - Win threshold: $2 (200 cents) - player protection
    // - Wager threshold: $5 (500 cents) - operator protection
    if (
      buffer.length >= this.BATCH_SIZE ||
      outcome.creditsWon >= this.WIN_THRESHOLD ||
      accumulatedWager >= this.WAGER_THRESHOLD
    ) {
      this.flush(userId);
    }
  }

  public async flush(userId: string) {
    const buffer = this.pendingOutcomes.get(userId);
    if (!buffer || buffer.length === 0) return;

    const wallet = this.wallets.get(userId);
    if (!wallet) {
      this.pendingOutcomes.delete(userId);
      return;
    }

    // Capture the authoritative balance from our in-memory cache
    // This is the SINGLE SOURCE OF TRUTH - not the DB or Redis
    const authoritativeBalance = wallet.balance;
    const activeSession = wallet.activeSession;
    console.log(
      `[WalletCache:DEBUG] Flushing ${buffer.length} outcomes for ${userId} with balance ${authoritativeBalance}`,
    );
    this.pendingOutcomes.set(userId, []);
    try {
      // Pass the authoritative balance and activeSession to ensure proper processing
      // ActiveSession is required for operator balance updates via loggingService
      await betProcessingService.processBatch(
        userId,
        [...buffer],
        Date.now(),
        authoritativeBalance,
        activeSession, // Pass session so dispatchAsyncUpdates is called
      );
    } catch (err) {
      console.error(`[WalletCache] Flush failed for ${userId}`, err);
      // Optional: Strategy to recover data?
      // Usually we log and alert. Re-adding to buffer can cause infinite loop blocks.
    }
  }

  private startSyncLoop() {
    this.syncInterval = setInterval(() => {
      for (const userId of this.pendingOutcomes.keys()) {
        this.flush(userId);
      }
    }, this.FLUSH_INTERVAL_MS);
  }
  /**
   * Graceful Shutdown
   * Flushes all pending buffers immediately.
   */
  public stop() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval as NodeJS.Timeout);
      this.syncInterval = null;
    }

    const userIds = Array.from(this.pendingOutcomes.keys());
    if (userIds.length > 0) {
      console.log(`[WalletCache] Flushing pending outcomes for ${userIds.length} users...`);
      for (const userId of userIds) {
        this.flush(userId);
      }
    }
  }
}

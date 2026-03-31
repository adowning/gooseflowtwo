/**
 * WalletService - Feature-rich wallet management
 * Handles deposits, withdrawals, balance updates, and operator settlements
 */

import { eventBus, env, emitValidated } from "@cashflow/core";
import {
  and,
  betLogs,
  type Database,
  type DepositMethod,
  db,
  depositLogs,
  desc,
  eq,
  operators,
  products,
  repositories,
  sql,
  users,
  type Wallet,
  type WithdrawalMethod,
  wallets,
  withdrawalLogs,
} from "@cashflow/core";
import { generateCashAppReceipt, sendEmail } from "@cashflow/core/email";
import { ErrorCodes, throwError } from "@cashflow/core/errors";
import { createId } from "@paralleldrive/cuid2";
import type { ServerWebSocket } from "bun";
import type { WsAppData } from "../..";
import { logger } from "../../utils/logger";
import { gameSessionService } from "../gameSession/gameSession.service";
import { luckyReelsService } from "../vip/lucky-reels.service";
import { vipService } from "../vip/vip.service";

// ==========================================
// TYPES
// ==========================================

export interface WithdrawalResult {
  id: string;
  userId: string;
  amountCents: number;
  status: string;
}

export interface DepositResult {
  id: string;
  userId: string;
  operatorId: string;
  amountPaidInCents: number;
  totalAmountReceivedInCents: number;
  bonusAmountReceivedInCents: number;
  status: "pending" | "completed" | "failed" | "cancelled" | "active";
}

// ==========================================
// WALLET SERVICE
// ==========================================

class WalletService {
  private ws: ServerWebSocket<WsAppData> | null = null;

  async open(ctx: ServerWebSocket<WsAppData>) {
    this.ws = ctx;
  }

  message(_ws: ServerWebSocket<WsAppData>, _message: string | Buffer) { }
  close(_ws: ServerWebSocket<WsAppData>, _reason: unknown) { }

  /**
   * Get or create wallet for a user
   * Handles race conditions where wallet may be created by auth hook
   * but not yet visible in cache
   */
  async getOrCreateWallet(userId: string, operatorId: string): Promise<Wallet> {
    const walletRepo = repositories.wallet;
    try {
      return await walletRepo.findByUserId(userId);
    } catch {
      // Wallet not in cache - check DB directly before creating
      // This handles the race condition where auth hook created the wallet
      // but the cache hasn't been populated yet
      const existingWallet = await db.query.wallets.findFirst({
        where: { userId },
      });

      if (existingWallet) {
        // Wallet exists in DB but not in cache - populate cache and return
        await walletRepo.save(existingWallet);
        return existingWallet;
      }

      // Wallet truly doesn't exist - create one
      const [created] = await db
        .insert(wallets)
        .values({
          userId,
          operatorId,
          creditBalance: 0,
        })
        .returning();

      if (!created) {
        throw new Error("Failed to create wallet");
      }

      // Populate cache for the newly created wallet
      await walletRepo.save(created);
      return created;
    }
  }

  /**
   * Get wallet by user ID
   */
  async getWalletByUserId(userId: string): Promise<Wallet | undefined> {
    const walletRepo = repositories.wallet;
    try {
      return await walletRepo.findByUserId(userId);
    } catch {
      return undefined;
    }
  }

  /**
   * Check if user has sufficient funds
   */
  async hasSufficientFunds(userId: string, requiredAmount: number): Promise<boolean> {
    const walletRepo = repositories.wallet;
    return await walletRepo.hasSufficientBalance(userId, requiredAmount);
  }

  /**
   * Check if user can withdraw
   */
  async canWithdraw(userId: string): Promise<{ allowed: boolean; reason?: string }> {
    const wallet = await this.getWalletByUserId(userId);
    if (!wallet) return { allowed: false, reason: "Wallet not found" };

    if (Number(wallet.creditBalance) <= 200) {
      return { allowed: false, reason: "Insufficient balance, 200 minimm" };
    }

    if (Number(wallet.wagerRemaining) > 0) {
      return { allowed: false, reason: "Wager requirement not met" };
    }
    return { allowed: true };
  }

  /**
   * Initiate a deposit request
   */
  async initiateDeposit(
    userId: string,
    operatorId: string,
    productId: string,
    method: DepositMethod,
    cashtag: string,
    paidAmount?: number,
  ): Promise<DepositResult> {
    return await db.transaction(async (tx: Database) => {
      // Lookup product
      const product = await tx.query.products.findFirst({
        where: { id: productId },
      });

      if (!product) throwError(ErrorCodes.DEPOSIT_PRODUCT_NOT_FOUND);
      if (!product.isActive) throwError(ErrorCodes.DEPOSIT_PRODUCT_NOT_AVAILABLE);

      const effectivePaidAmount = paidAmount ?? product.priceInCents;

      // Calculate amounts
      const totalCredits = product.amountToReceiveInCredits;
      const bonusCredits = product.bonusTotalInCredits;
      const baseCredits = totalCredits - bonusCredits;

      // Validate payment meets minimum price
      if (effectivePaidAmount < product.priceInCents) {
        throwError(
          ErrorCodes.DEPOSIT_INSUFFICIENT_PAYMENT,
          `Insufficient payment: received ${effectivePaidAmount} cents, required ${product.priceInCents} cents`,
        );
      }

      const wallet = await this.getWalletByUserId(userId);
      if (!wallet) {
        throwError(ErrorCodes.WALLET_NOT_FOUND);
      }

      const currentBalance = Number(wallet.creditBalance);

      // Create deposit log
      const [depositLog] = await tx
        .insert(depositLogs)
        .values({
          id: createId(),
          userId,
          operatorId,
          walletId: wallet.id,
          amountPaidInCents: effectivePaidAmount,
          totalAmountReceivedInCents: totalCredits,
          bonusAmountReceivedInCents: bonusCredits,
          realAmountReceivedInCents: baseCredits,
          method,
          status: "pending",
          cashtag,
          totalAmountBefore: currentBalance,
          totalAmountAfter: currentBalance + totalCredits,
          product,
        })
        .returning();

      if (!depositLog) {
        throwError(ErrorCodes.DEPOSIT_LOG_NOT_CREATED);
      }

      if (env.NODE_ENV === "development") {
        const user = await tx.query.users.findFirst({
          where: { id: userId },
        });
        const html = generateCashAppReceipt({
          amountCents: effectivePaidAmount,
          cashtag,
          depositId: depositLog.id,
          username: user?.username || userId,
          timestamp: new Date(),
        });
        sendEmail({
          to: "cashapp@cashflowcasino.com",
          subject: `CashApp Payment: $${(effectivePaidAmount / 100).toFixed(2)} from ${cashtag}`,
          html,
        }).catch((err) => logger.error("[Wallet] Dev email failed: " + (err instanceof Error ? err.message : err)));
      }

      return {
        id: depositLog.id,
        userId: depositLog.userId,
        operatorId: depositLog.operatorId,
        amountPaidInCents: depositLog.amountPaidInCents,
        totalAmountReceivedInCents: depositLog.totalAmountReceivedInCents,
        bonusAmountReceivedInCents: depositLog.bonusAmountReceivedInCents,
        status: depositLog.status,
      };
    });
  }

  /**
   * Process a pending deposit and grant credits to user
   */
  async processDepositAndGrantBonus(depositId: string): Promise<boolean> {
    try {
      const result = await db.transaction(async (tx: Database) => {
        // Lock deposit for update
        const [deposit] = await tx
          .select()
          .from(depositLogs)
          .where(
            and(
              eq(depositLogs.id, depositId),
              // eq(depositLogs.status, "pending"),
            ),
          )
          .for("update");

        if (!deposit) {
          logger.error(`Deposit log not found or already processed: ${depositId}`);
          return {
            success: false,
            message: "Deposit log not found or already processed",
          };
        }

        const baseCredits = deposit.realAmountReceivedInCents || 0;
        const staticBonus = deposit.bonusAmountReceivedInCents || 0;

        const vipBonus = 0;
        const totalBonus = staticBonus + vipBonus;
        const totalCreditsReceived = baseCredits + totalBonus;

        // Validate operator has sufficient bank balance
        const operator = await tx.query.operators.findFirst({
          where: { id: deposit.operatorId },
        });

        if (!operator) {
          logger.error(`Operator not found: ${deposit.operatorId}`);
          return {
            success: false,
            message: "Operator not found",
          };
        }

        const bankBalance = Number(operator.currentBankCreditBalance);
        if (bankBalance < totalCreditsReceived) {
          logger.error(
            `Operator has insufficient balance: available ${bankBalance} credits, required ${totalCreditsReceived} credits`,
          );
          return {
            success: false,
            message: "Operator has insufficient balance",
          };
        }

        if (deposit.amountPaidInCents > 0) {
          await this.updateBalance(deposit.userId, deposit.amountPaidInCents, "deposit");
        }

        // Deduct from operator bank (liability increases)
        await tx
          .update(operators)
          .set({
            currentBankCreditBalance: sql`${operators.currentBankCreditBalance} - ${totalCreditsReceived}`,
            currentPlayerLiabilityCredits: sql`${operators.currentPlayerLiabilityCredits} + ${totalCreditsReceived}`,
            totalCreditsIssuedFromBank: sql`${operators.totalCreditsIssuedFromBank} + ${totalCreditsReceived}`,
            lifetimeGrossCashInCents: sql`${operators.lifetimeGrossCashInCents} + ${deposit.amountPaidInCents}`,
            updatedAt: new Date(),
          })
          .where(eq(operators.id, deposit.operatorId));

        // Mark deposit as completed
        const updatedDeposit = await tx
          .update(depositLogs)
          .set({
            status: "completed",
            completedAt: new Date(),
            totalAmountReceivedInCents: totalCreditsReceived,
            totalAmountAfter: deposit.totalAmountBefore + totalCreditsReceived,
          })
          .where(eq(depositLogs.id, deposit.id))
          .returning();

        if (!updatedDeposit[0]) {
          throwError(ErrorCodes.DEPOSIT_LOG_NOT_FOUND);
        }

        return {
          success: true,
          userId: deposit.userId,
          operatorId: deposit.operatorId,
          totalCreditsReceived,
          amountPaidInCents: deposit.amountPaidInCents,
        };
      });

      if (result.success) {
        if (!result.userId) return false
        // Push SSE Update
        const [wallet, user] = await Promise.all([
          this.getWalletByUserId(result.userId),
          repositories.user.findById(result.userId),
        ]);
        if (wallet) {
          emitValidated("wallet.balance_updated", {
            userId: result.userId,
            operatorId: result.operatorId,
            oldBalance: Number(wallet.creditBalance) - result.totalCreditsReceived,
            newBalance: Number(wallet.creditBalance),
            delta: result.totalCreditsReceived,
            reason: "deposit",
          });
        }

        // Push SSE event for operator dashboard (using existing deposit.completed)
        emitValidated("deposit.completed", {
          userId: result.userId,
          operatorId: result.operatorId,
          amountCents: result.totalCreditsReceived,
          bonusCents: 0,
          depositId: depositId,
          username: user?.username || "User",
          avatar: user?.avatar || "",
        });

        // Push WS Update
        if (wallet && this.ws) {
          this.ws.send(
            JSON.stringify({
              type: "IncrementCredits",
              oldCreditBalance: wallet.creditBalance - result.totalCreditsReceived,
              newCreditBalance: wallet.creditBalance,
              incrementAmount: result.totalCreditsReceived,
            }),
          );
        }

        // Sync with active game sessions
        if (wallet) {
          gameSessionService.updateSessionWallet(result.userId, wallet);
        }

        // Award VIP points
        vipService
          .addVipPointsForDeposit(result.userId, result.amountPaidInCents)
          .catch((err) => logger.error("[Wallet] VIP points award failed: " + (err instanceof Error ? err.message : err)));

        // Check for Lucky Reels eligibility
        luckyReelsService
          .onDepositComplete(result.userId, wallet?.id || result.userId)
          .catch((err) => logger.error("[Wallet] Lucky Reels check failed: " + (err instanceof Error ? err.message : err)));

        return true;
      }
      return false;
    } catch (error) {
      logger.error(`[Wallet] CRITICAL: Failed to process deposit ${depositId}: ` + (error instanceof Error ? error.message : error));
      return false;
    }
  }

  /**
   * Confirm a CashApp deposit by matching cashtag and amount
   */
  async confirmCashAppDeposit(cashappName: string, amountCents: number): Promise<boolean> {
    const deposit = await db.query.depositLogs.findFirst({
      where: {
        AND: [{ cashtag: cashappName }, { amountPaidInCents: amountCents }, { status: "pending" }],
      },
      orderBy: (cols, { desc }) => [desc(cols.createdAt)],
    });

    if (!deposit) {
      logger.warn(
        `[WalletService] No pending CashApp deposit found for ${cashappName} with amount ${amountCents}`,
      );
      return false;
    }

    return await this.processDepositAndGrantBonus(deposit.id);
  }

  /**
   * Request a withdrawal
   * Creates a log but does NOT deduct funds (Play with Pending)
   */
  async requestWithdrawal(
    userId: string,
    _operatorId: string,
    amountInCents: number,
    method: WithdrawalMethod,
    destination: string,
  ): Promise<WithdrawalResult> {
    const wageringCheck = await this.canWithdraw(userId);
    if (!wageringCheck.allowed) {
      throwError(ErrorCodes.WITHDRAWAL_BLOCKED, wageringCheck.reason);
    }

    const wallet = await this.getWalletByUserId(userId);
    if (!wallet) {
      throwError(ErrorCodes.WALLET_NOT_FOUND);
    }
    if (Number(wallet.creditBalance) < amountInCents) {
      throwError(ErrorCodes.WITHDRAWAL_INSUFFICIENT_FUNDS);
    }

    // Insert Log ONLY - Funds remain playable
    const [log] = await db
      .insert(withdrawalLogs)
      .values({
        userId,
        amountCents: amountInCents,
        method,
        destination,
        status: "pending",
        walletId: wallet.id,
        operatorId: wallet.operatorId,
      })
      .returning();
    if (!log) throwError(ErrorCodes.WITHDRAWAL_LOG_NOT_CREATED);
    return {
      id: log.id,
      userId: log.userId,
      amountCents: log.amountCents,
      status: log.status,
    };
  }

  /**
   * Approve a withdrawal (ADMIN)
   * Checks balance -> Deducts Funds -> Updates Operator -> Approves
   */
  async approveWithdrawal(
    withdrawalId: string,
    adminUserId: string,
  ): Promise<{ success: boolean; reason?: string }> {
    return await db.transaction(async (tx: Database) => {
      // 1. Get Request
      const [request] = await tx
        .select()
        .from(withdrawalLogs)
        .where(and(eq(withdrawalLogs.id, withdrawalId), eq(withdrawalLogs.status, "pending")))
        .for("update");

      if (!request) return { success: false, reason: "Request not found or not pending" };

      // 2. Lock Wallet
      const [wallet] = await tx
        .select()
        .from(wallets)
        .where(eq(wallets.userId, request.userId))
        .for("update");

      if (!wallet) {
        await tx
          .update(withdrawalLogs)
          .set({
            status: "rejected",
            adminNote: "Wallet not found",
            processedBy: adminUserId,
            processedAt: new Date().toISOString(),
          })
          .where(eq(withdrawalLogs.id, withdrawalId));

        return {
          success: false,
          reason: "Wallet not found",
        };
      }
      // 3. Check Funds (Does user still have the money?)
      if (Number(wallet.creditBalance) < request.amountCents) {
        // Auto-Reject
        await tx
          .update(withdrawalLogs)
          .set({
            status: "rejected",
            adminNote: "Insufficient funds at time of approval (User played funds)",
            processedBy: adminUserId,
            processedAt: new Date().toISOString(),
          })
          .where(eq(withdrawalLogs.id, withdrawalId));

        return {
          success: false,
          reason: "Insufficient funds (User played balance)",
        };
      }

      // 4. Deduct Funds
      if (request.amountCents > 0) {
        await this.updateBalance(request.userId, request.amountCents, "withdrawal");
      }

      // 5. Update Operator Accounting
      if (wallet.operatorId) {
        await tx
          .update(operators)
          .set({
            currentBankCreditBalance: sql`${operators.currentBankCreditBalance} + ${request.amountCents}`, // Funds returned to house
            currentPlayerLiabilityCredits: sql`${operators.currentPlayerLiabilityCredits} - ${request.amountCents}`,
            updatedAt: new Date(),
          })
          .where(eq(operators.id, wallet.operatorId));
      }

      // 6. Approve Log
      await tx
        .update(withdrawalLogs)
        .set({
          status: "approved",
          processedBy: adminUserId,
          processedAt: new Date().toISOString(),
        })
        .where(eq(withdrawalLogs.id, withdrawalId));

      // Emit withdrawal completed event for operator dashboard
      const user = await repositories.user.findById(request.userId);
      emitValidated("withdrawal.completed", {
        userId: request.userId,
        operatorId: wallet.operatorId,
        amountCents: request.amountCents,
        withdrawalId: withdrawalId,
        username: user?.username || "User",
        avatar: user?.avatar || "",
      });

      return { success: true };
    });
  }

  /**
   * Credit balance to user wallet
   */
  async creditBalance(
    userId: string,
    amount: number,
    type: "deposit" | "withdrawal" | "bet" | "win" | "bonus",
  ): Promise<Wallet | undefined> {
    const walletRepo = repositories.wallet;

    try {
      await this.updateBalance(userId, amount, type);
      return await walletRepo.findByUserId(userId);
    } catch (error) {
      logger.error(`[WalletService] creditBalance failed for user ${userId}: ` + (error instanceof Error ? error.message : error));
      return undefined;
    }
  }

  /**
   * Debit balance from user wallet
   */
  async debitBalance(
    userId: string,
    amount: number,
    type: "withdrawal" | "bet" | "deposit" | "win",
  ): Promise<Wallet | undefined> {
    const walletRepo = repositories.wallet;
    const wallet = await this.getWalletByUserId(userId);
    if (!wallet) return undefined;

    const creditDebit = amount;

    const creditBalanceNum = Number(wallet.creditBalance);

    if (creditDebit > creditBalanceNum) {
      throwError(ErrorCodes.WALLET_INSUFFICIENT_FUNDS);
    }

    try {
      if (creditDebit > 0) {
        await this.updateBalance(userId, creditDebit, type);
      }
      // Get updated wallet
      return await walletRepo.findByUserId(userId);
    } catch (error) {
      logger.error("Failed to debit balance: " + (error instanceof Error ? error.message : error));
      return undefined;
    }
  }

  /**
   * Switch user to a different operator
   */
  async switchOperator(
    tx: Database,
    userId: string,
    oldOperatorId: string,
    newOperatorId: string,
    currentBalance: number,
  ): Promise<void> {
    const walletRepo = repositories.wallet;

    // Return balance to old operator (liability removed)
    if (currentBalance > 0) {
      await tx
        .update(operators)
        .set({
          currentBankCreditBalance: sql`${operators.currentBankCreditBalance
            } + ${Math.round(currentBalance)}`,
          currentPlayerLiabilityCredits: sql`${operators.currentPlayerLiabilityCredits
            } - ${Math.round(currentBalance)}`,
          updatedAt: new Date(),
        })
        .where(eq(operators.id, oldOperatorId));
    }

    // Update user's operator
    await tx.update(users).set({ activeOperatorId: newOperatorId }).where(eq(users.id, userId));

    // Reset wallet and operatorId via repository (handles cache consistency)
    const wallet = await walletRepo.findByUserId(userId);
    wallet.creditBalance = 0;
    wallet.operatorId = newOperatorId;
    wallet.updatedAt = new Date();
    await walletRepo.save(wallet);
  }

  /**
   * Credit jackpot win to user
   */
  async creditJackpotWin(userId: string, amount: number, operatorId: string): Promise<boolean> {
    try {
      await db.transaction(async (tx: Database) => {
        // Update operator (liability increases)
        await tx
          .update(operators)
          .set({
            currentBankCreditBalance: sql`${operators.currentBankCreditBalance} - ${Math.round(amount)}`,
            currentPlayerLiabilityCredits: sql`${operators.currentPlayerLiabilityCredits} + ${Math.round(amount)}`,
            updatedAt: new Date(),
          })
          .where(eq(operators.id, operatorId));
      });

      // Update player balance via repository (consistent with write-back cache)
      await this.updateBalance(userId, amount, "win");

      return true;
    } catch (error) {
      logger.error(`[WalletService] creditJackpotWin failed for user ${userId}: ` + (error instanceof Error ? error.message : error));
      return false;
    }
  }

  /**
   * Update balance for a user
   */
  async updateBalance(
    userId: string,
    amount: number,
    type: "win" | "bet" | "deposit" | "withdrawal" | "bonus",
  ): Promise<Wallet> {
    const roundedAmount = Math.round(amount);
    if (roundedAmount < 0) {
      throw new Error("Amount must be positive");
    }
    const walletRepo = repositories.wallet;
    const wallet = await walletRepo.findByUserId(userId);

    wallet.creditBalance = Math.round(
      Number(wallet.creditBalance) +
      (type === "bet" || type === "withdrawal" ? -1 : 1) * roundedAmount,
    );
    if (Number(wallet.creditBalance) < 0) {
      throw new Error("Number(wallet.creditBalance) must be positive");
    }
    switch (type) {
      case "win":
        wallet.totalCreditsWon = Math.round(Number(wallet.totalCreditsWon || 0) + roundedAmount);
        break;
      case "bet":
        wallet.totalCreditsBet = Math.round(Number(wallet.totalCreditsBet || 0) + roundedAmount);
        wallet.betCount = Math.round(Number(wallet.betCount || 0) + 1);
        wallet.wagerRemaining = Math.round(Number(wallet.wagerRemaining || 0) - roundedAmount);
        if (wallet.wagerRemaining <= 0) {
          await this.clearWagerAndUnlockBonus(userId, roundedAmount);
        }
        break;
      case "deposit":
        wallet.totalCreditsFromDeposits = Math.round(
          Number(wallet.totalCreditsFromDeposits || 0) + roundedAmount,
        );
        wallet.wagerRemaining = Math.round(Number(wallet.wagerRemaining || 0) + roundedAmount);
        break;
      case "withdrawal":
        wallet.totalFiatCashedOut = Math.round(
          Number(wallet.totalFiatCashedOut || 0) + roundedAmount,
        );
        break;
      case "bonus": {
        const operator = await repositories.operator.findById(wallet.operatorId);
        if (!operator) {
          throw new Error("Operator not found");
        }
        wallet.wagerRemaining = Math.round(
          Number(wallet.wagerRemaining || 0) + roundedAmount * (operator?.wagerMultiplier || 1),
        );
        break;
      }
    }

    wallet.updatedAt = new Date();
    return await walletRepo.save(wallet);
  }

  /**
   * Clear wager requirement and unlock bonus
   */
  private async clearWagerAndUnlockBonus(userId: string, bonusAmount: number): Promise<Wallet> {
    const roundedBonusAmount = Math.round(bonusAmount);
    const walletRepo = repositories.wallet;
    const wallet = await walletRepo.findByUserId(userId);

    wallet.creditBalance = Math.round(Number(wallet.creditBalance) + roundedBonusAmount);
    wallet.wagerRequirement = 0;
    wallet.wagerRemaining = 0;
    wallet.updatedAt = new Date();

    return await walletRepo.save(wallet);
  }

  /**
   * Process batch of game results
   */
  async processBatch(
    userId: string,
    totalWager: number,
    totalWin: number,
    count: number,
  ): Promise<Wallet> {
    const roundedTotalWager = Math.round(totalWager);
    const roundedTotalWin = Math.round(totalWin);
    const walletRepo = repositories.wallet;
    const wallet = await walletRepo.findByUserId(userId);

    const netDelta = roundedTotalWin - roundedTotalWager;
    const currentBalance = Math.round(Number(wallet.creditBalance));

    if (currentBalance + netDelta < 0) {
      logger.warn(`[WalletService] Batch process results in negative balance for ${userId}`);
    }

    wallet.creditBalance = Math.round(currentBalance + netDelta);
    wallet.totalCreditsBet = Math.round(Number(wallet.totalCreditsBet || 0) + totalWager);
    wallet.totalCreditsWon = Math.round(Number(wallet.totalCreditsWon || 0) + totalWin);
    wallet.betCount = Math.round(Number(wallet.betCount || 0) + count);
    wallet.updatedAt = new Date();

    return await walletRepo.save(wallet);
  }

  /**
   * Get wallet balance for a user
   */
  async getBalance(userId: string): Promise<number | null> {
    const wallet = await this.getWalletByUserId(userId);
    if (!wallet) return null;
    return wallet.creditBalance;
  }

  // ==========================================
  // READ PATH — Product & Transaction Queries
  // Extracted from: wallet.ts, cashier.ts, financial.ts
  // ==========================================

  /**
   * Get all active products ordered by price
   * Replaces duplicate queries in wallet.ts, cashier.ts, financial.ts
   */
  async getActiveProducts(operatorId: string) {
    return db
      .select()
      .from(products)
      .where(and(eq(products.operatorId, operatorId), eq(products.isActive, true)))
      .orderBy(products.priceInCents);
  }

  /**
   * Get recent transaction history for a user (last 10 each)
   * Extracted from: wallet.ts getMyHistory
   */
  async getTransactionHistory(userId: string) {
    const deposits = await db
      .select()
      .from(depositLogs)
      .where(eq(depositLogs.userId, userId))
      .orderBy(desc(depositLogs.createdAt))
      .limit(10);

    const withdrawals = await db
      .select()
      .from(withdrawalLogs)
      .where(eq(withdrawalLogs.userId, userId))
      .orderBy(desc(withdrawalLogs.createdAt))
      .limit(10);

    return { deposits, withdrawals };
  }

  /**
   * Paginated deposit listing with user join
   * Extracted from: financial.ts listDeposits
   */
  async listDeposits(page: number, perPage: number) {
    const offset = (page - 1) * perPage;

    const pagedDeposits = await db
      .select()
      .from(depositLogs)
      .leftJoin(users, eq(depositLogs.userId, users.id))
      .limit(perPage)
      .offset(offset)
      .orderBy(sql`${depositLogs.createdAt} DESC`);

    const totalResult = await db
      .select({ count: sql<number>`count(*)`.mapWith(Number) })
      .from(depositLogs);

    const total = totalResult[0]?.count ?? 0;
    const totalPages = Math.ceil(total / perPage);

    return {
      data: pagedDeposits.map((p) => ({ ...p.deposit_logs, user: p.users })),
      pagination: { page, perPage, total, totalPages },
    };
  }

  /**
   * Paginated withdrawal listing with user join
   * Extracted from: financial.ts listWithdrawals
   */
  async listWithdrawals(page: number, perPage: number) {
    const offset = (page - 1) * perPage;

    const pagedWithdrawals = await db
      .select()
      .from(withdrawalLogs)
      .leftJoin(users, eq(withdrawalLogs.userId, users.id))
      .limit(perPage)
      .offset(offset)
      .orderBy(sql`${withdrawalLogs.createdAt} DESC`);

    const totalResult = await db
      .select({ count: sql<number>`count(*)`.mapWith(Number) })
      .from(withdrawalLogs);

    const total = totalResult[0]?.count ?? 0;
    const totalPages = Math.ceil(total / perPage);

    return {
      data: pagedWithdrawals.map((p) => ({
        ...p.withdrawal_logs,
        user: p.users,
      })),
      pagination: { page, perPage, total, totalPages },
    };
  }

  /**
   * Cancel a pending deposit
   * Extracted from: financial.ts cancelPendingDeposit
   */
  async cancelPendingDeposit(depositId: string) {
    const result = await db
      .update(depositLogs)
      .set({ status: "cancelled" })
      .where(and(eq(depositLogs.id, depositId), eq(depositLogs.status, "pending")))
      .returning();

    return { success: true, cancelled: result.length > 0 };
  }

  /**
   * Cancel a pending withdrawal
   * Extracted from: financial.ts cancelPendingWithdrawal
   */
  async cancelPendingWithdrawal(withdrawalId: string) {
    const result = await db
      .update(withdrawalLogs)
      .set({ status: "cancelled" })
      .where(and(eq(withdrawalLogs.id, withdrawalId), eq(withdrawalLogs.status, "pending")))
      .returning();

    return { success: true, cancelled: result.length > 0 };
  }

  /**
   * Get operator statistics and liability
   * Extracted from: financial.ts getOperator
   */
  async getOperator(operatorId: string) {
    const operatorResult = await db.query.operators.findFirst({
      where: { id: operatorId },
      with: {
        products: true,
      },
    });
    if (!operatorResult) return null;
    const operator = operatorResult;

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const weeklyBetLogs = await db
      .select({
        totalCreditsBet: sql<number>`sum(${betLogs.creditsBet})`.mapWith(Number),
        totalCreditsWon: sql<number>`sum(${betLogs.creditsWon})`.mapWith(Number),
      })
      .from(betLogs)
      .where(sql`${betLogs.createdAt} >= ${sevenDaysAgo}`);

    const weeklyStats = weeklyBetLogs[0];
    const weeklyTurnoverCredits = weeklyStats?.totalCreditsBet ?? 0;
    const weeklyPayoutCredits = weeklyStats?.totalCreditsWon ?? 0;
    const weeklyNetGgrCredits = weeklyTurnoverCredits - weeklyPayoutCredits;

    const playerLiability = await db
      .select({
        totalCreditBalance: sql<number>`sum(${wallets.creditBalance})`.mapWith(Number),
      })
      .from(wallets);
    const liabilityStats = playerLiability[0];
    const currentPlayerLiabilityCredits = liabilityStats?.totalCreditBalance ?? 0;

    return {
      operator: {
        ...operator,
        weeklyTurnoverCredits,
        weeklyPayoutCredits,
        weeklyNetGgrCredits,
        currentPlayerLiabilityCredits,
      },
    };
  }

  /**
   * Get available deposit methods
   * Extracted from: financial.ts getDepositMethods
   */
  async getDepositMethods() {
    return [];
  }
}

export const walletService = new WalletService();

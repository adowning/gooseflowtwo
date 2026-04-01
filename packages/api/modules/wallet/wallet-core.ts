// =============================================================================
// WALLET CORE SERVICE
// =============================================================================
// Core wallet operations: wallet creation, retrieval, and balance checks

import {
	and,
	betLogs,
	db,
	depositLogs,
	desc,
	eq,
	products,
	repositories,
	sql,
	type Wallet,
	wallets,
	withdrawalLogs,
} from '@cashflow/core';
import { ErrorCodes, throwError } from '@cashflow/core/errors';
import type { DepositResult, WithdrawalResult } from './types';

// =============================================================================
// WALLET CORE SERVICE
// =============================================================================

class WalletCoreService {
	private static instance: WalletCoreService;

	private constructor() {}

	static getInstance(): WalletCoreService {
		if (!WalletCoreService.instance) {
			WalletCoreService.instance = new WalletCoreService();
		}
		return WalletCoreService.instance;
	}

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
				throwError(ErrorCodes.TRANSACTION_FAILED, 'Failed to create wallet');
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
	async hasSufficientFunds(
		userId: string,
		requiredAmount: number
	): Promise<boolean> {
		const walletRepo = repositories.wallet;
		return await walletRepo.hasSufficientBalance(userId, requiredAmount);
	}

	/**
	 * Check if user can withdraw
	 */
	async canWithdraw(
		userId: string
	): Promise<{ allowed: boolean; reason?: string }> {
		const wallet = await this.getWalletByUserId(userId);
		if (!wallet) return { allowed: false, reason: 'Wallet not found' };

		if (Number(wallet.creditBalance) <= 200) {
			return { allowed: false, reason: 'Insufficient balance, 200 minimm' };
		}

		if (Number(wallet.wagerRemaining) > 0) {
			return { allowed: false, reason: 'Wager requirement not met' };
		}
		return { allowed: true };
	}

	/**
	 * Get all active products ordered by price
	 */
	async getActiveProducts(operatorId: string) {
		return db
			.select()
			.from(products)
			.where(
				and(eq(products.operatorId, operatorId), eq(products.isActive, true))
			)
			.orderBy(products.priceInCents);
	}

	/**
	 * Get recent transaction history for a user (last 10 each)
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
	 * Get operator statistics and liability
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
				totalCreditsBet: sql<number>`sum(${betLogs.creditsBet})`.mapWith(
					Number
				),
				totalCreditsWon: sql<number>`sum(${betLogs.creditsWon})`.mapWith(
					Number
				),
			})
			.from(betLogs)
			.where(sql`${betLogs.createdAt} >= ${sevenDaysAgo}`);

		const weeklyStats = weeklyBetLogs[0];
		const weeklyTurnoverCredits = weeklyStats?.totalCreditsBet ?? 0;
		const weeklyPayoutCredits = weeklyStats?.totalCreditsWon ?? 0;
		const weeklyNetGgrCredits = weeklyTurnoverCredits - weeklyPayoutCredits;

		const playerLiability = await db
			.select({
				totalCreditBalance: sql<number>`sum(${wallets.creditBalance})`.mapWith(
					Number
				),
			})
			.from(wallets);
		const liabilityStats = playerLiability[0];
		const currentPlayerLiabilityCredits =
			liabilityStats?.totalCreditBalance ?? 0;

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
}

// Export singleton
export const walletCoreService = WalletCoreService.getInstance();

// Re-export types for convenience
export type { DepositResult, WithdrawalResult };

// =============================================================================
// BALANCE SERVICE
// =============================================================================
// Balance operations: credit, debit, update, batch processing, operator switches

import {
	type Database,
	db,
	eq,
	operators,
	repositories,
	sql,
	users,
	type Wallet,
} from '@cashflow/core';
import { ErrorCodes, throwError } from '@cashflow/core/errors';
import { logger } from '../../utils/logger';
import { walletCoreService } from './wallet-core';

// =============================================================================
// BALANCE SERVICE
// =============================================================================

class BalanceService {
	private static instance: BalanceService;

	private constructor() {}

	static getInstance(): BalanceService {
		if (!BalanceService.instance) {
			BalanceService.instance = new BalanceService();
		}
		return BalanceService.instance;
	}

	/**
	 * Credit balance to user wallet
	 */
	async creditBalance(
		userId: string,
		amount: number,
		type: 'deposit' | 'withdrawal' | 'bet' | 'win' | 'bonus'
	): Promise<Wallet | undefined> {
		const walletRepo = repositories.wallet;

		try {
			await this.updateBalance(userId, amount, type);
			return await walletRepo.findByUserId(userId);
		} catch (error) {
			logger.error(
				`[WalletService] creditBalance failed for user ${userId}: ` +
					(error instanceof Error ? error.message : error)
			);
			return undefined;
		}
	}

	/**
	 * Debit balance from user wallet
	 */
	async debitBalance(
		userId: string,
		amount: number,
		type: 'withdrawal' | 'bet' | 'deposit' | 'win'
	): Promise<Wallet | undefined> {
		const walletRepo = repositories.wallet;
		const wallet = await walletCoreService.getWalletByUserId(userId);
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
			logger.error(
				'Failed to debit balance: ' +
					(error instanceof Error ? error.message : error)
			);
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
		currentBalance: number
	): Promise<void> {
		const walletRepo = repositories.wallet;

		// Return balance to old operator (liability removed)
		if (currentBalance > 0) {
			await tx
				.update(operators)
				.set({
					currentBankCreditBalance: sql`${
						operators.currentBankCreditBalance
					} + ${Math.round(currentBalance)}`,
					currentPlayerLiabilityCredits: sql`${
						operators.currentPlayerLiabilityCredits
					} - ${Math.round(currentBalance)}`,
					updatedAt: new Date(),
				})
				.where(eq(operators.id, oldOperatorId));
		}

		// Update user's operator
		await tx
			.update(users)
			.set({ activeOperatorId: newOperatorId })
			.where(eq(users.id, userId));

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
	async creditJackpotWin(
		userId: string,
		amount: number,
		operatorId: string
	): Promise<boolean> {
		try {
			await db.transaction(async (tx: Database) => {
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
			await this.updateBalance(userId, amount, 'win');

			return true;
		} catch (error) {
			logger.error(
				`[WalletService] creditJackpotWin failed for user ${userId}: ` +
					(error instanceof Error ? error.message : error)
			);
			return false;
		}
	}

	/**
	 * Update balance for a user
	 */
	async updateBalance(
		userId: string,
		amount: number,
		type: 'win' | 'bet' | 'deposit' | 'withdrawal' | 'bonus'
	): Promise<Wallet> {
		const roundedAmount = Math.round(amount);
		if (roundedAmount < 0) {
			throwError(ErrorCodes.INVALID_INPUT, 'Amount must be positive');
		}
		const walletRepo = repositories.wallet;
		const wallet = await walletRepo.findByUserId(userId);

		wallet.creditBalance = Math.round(
			Number(wallet.creditBalance) +
				(type === 'bet' || type === 'withdrawal' ? -1 : 1) * roundedAmount
		);
		if (Number(wallet.creditBalance) < 0) {
			throwError(
				ErrorCodes.WALLET_INSUFFICIENT_FUNDS,
				'Wallet balance cannot be negative'
			);
		}
		switch (type) {
			case 'win':
				wallet.totalCreditsWon = Math.round(
					Number(wallet.totalCreditsWon || 0) + roundedAmount
				);
				break;
			case 'bet':
				wallet.totalCreditsBet = Math.round(
					Number(wallet.totalCreditsBet || 0) + roundedAmount
				);
				wallet.betCount = Math.round(Number(wallet.betCount || 0) + 1);
				wallet.wagerRemaining = Math.round(
					Number(wallet.wagerRemaining || 0) - roundedAmount
				);
				if (wallet.wagerRemaining <= 0) {
					await this.clearWagerAndUnlockBonus(userId, roundedAmount);
				}
				break;
			case 'deposit':
				wallet.totalCreditsFromDeposits = Math.round(
					Number(wallet.totalCreditsFromDeposits || 0) + roundedAmount
				);
				wallet.wagerRemaining = Math.round(
					Number(wallet.wagerRemaining || 0) + roundedAmount
				);
				break;
			case 'withdrawal':
				wallet.totalFiatCashedOut = Math.round(
					Number(wallet.totalFiatCashedOut || 0) + roundedAmount
				);
				break;
			case 'bonus': {
				const operator = await repositories.operator.findById(
					wallet.operatorId
				);
				if (!operator) {
					throwError(ErrorCodes.OPERATOR_NOT_FOUND, 'Operator not found');
				}
				wallet.wagerRemaining = Math.round(
					Number(wallet.wagerRemaining || 0) +
						roundedAmount * (operator?.wagerMultiplier || 1)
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
	private async clearWagerAndUnlockBonus(
		userId: string,
		bonusAmount: number
	): Promise<Wallet> {
		const roundedBonusAmount = Math.round(bonusAmount);
		const walletRepo = repositories.wallet;
		const wallet = await walletRepo.findByUserId(userId);

		wallet.creditBalance = Math.round(
			Number(wallet.creditBalance) + roundedBonusAmount
		);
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
		count: number
	): Promise<Wallet> {
		const roundedTotalWager = Math.round(totalWager);
		const roundedTotalWin = Math.round(totalWin);
		const walletRepo = repositories.wallet;
		const wallet = await walletRepo.findByUserId(userId);

		const netDelta = roundedTotalWin - roundedTotalWager;
		const currentBalance = Math.round(Number(wallet.creditBalance));

		if (currentBalance + netDelta < 0) {
			logger.warn(
				`[WalletService] Batch process results in negative balance for ${userId}`
			);
		}

		wallet.creditBalance = Math.round(currentBalance + netDelta);
		wallet.totalCreditsBet = Math.round(
			Number(wallet.totalCreditsBet || 0) + totalWager
		);
		wallet.totalCreditsWon = Math.round(
			Number(wallet.totalCreditsWon || 0) + totalWin
		);
		wallet.betCount = Math.round(Number(wallet.betCount || 0) + count);
		wallet.updatedAt = new Date();

		return await walletRepo.save(wallet);
	}

	/**
	 * Get wallet balance for a user
	 */
	async getBalance(userId: string): Promise<number | null> {
		const wallet = await walletCoreService.getWalletByUserId(userId);
		if (!wallet) return null;
		return wallet.creditBalance;
	}
}

// Export singleton
export const balanceService = BalanceService.getInstance();

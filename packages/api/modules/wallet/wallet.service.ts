/**
 * WalletService - Facade for wallet operations
 * Delegates to specialized services: wallet-core, balance, wallet-deposits, wallet-withdrawals
 */

import type { Database, DepositMethod, WithdrawalMethod } from '@cashflow/core';
import type { DepositResult, WithdrawalResult } from './types';
import { balanceService } from './wallet-balance';
import { walletCoreService } from './wallet-core';
import { walletDepositsService } from './wallet-deposits';
import { walletWithdrawalsService } from './wallet-withdrawals';

class WalletService {
	// Core wallet operations -> walletCoreService
	async getOrCreateWallet(userId: string, operatorId: string) {
		return walletCoreService.getOrCreateWallet(userId, operatorId);
	}

	async getWalletByUserId(userId: string) {
		return walletCoreService.getWalletByUserId(userId);
	}

	async hasSufficientFunds(userId: string, requiredAmount: number) {
		return walletCoreService.hasSufficientFunds(userId, requiredAmount);
	}

	async canWithdraw(userId: string) {
		return walletCoreService.canWithdraw(userId);
	}

	async getActiveProducts(operatorId: string) {
		return walletCoreService.getActiveProducts(operatorId);
	}

	async getTransactionHistory(userId: string) {
		return walletCoreService.getTransactionHistory(userId);
	}

	async getOperator(operatorId: string) {
		return walletCoreService.getOperator(operatorId);
	}

	// Balance operations -> balanceService
	async creditBalance(
		userId: string,
		amount: number,
		type: 'deposit' | 'withdrawal' | 'bet' | 'win' | 'bonus'
	) {
		return balanceService.creditBalance(userId, amount, type);
	}

	async debitBalance(
		userId: string,
		amount: number,
		type: 'withdrawal' | 'bet' | 'deposit' | 'win'
	) {
		return balanceService.debitBalance(userId, amount, type);
	}

	async updateBalance(
		userId: string,
		amount: number,
		type: 'win' | 'bet' | 'deposit' | 'withdrawal' | 'bonus'
	) {
		return balanceService.updateBalance(userId, amount, type);
	}

	async switchOperator(
		tx: Database,
		userId: string,
		oldOperatorId: string,
		newOperatorId: string,
		currentBalance: number
	) {
		return balanceService.switchOperator(
			tx,
			userId,
			oldOperatorId,
			newOperatorId,
			currentBalance
		);
	}

	async creditJackpotWin(userId: string, amount: number, operatorId: string) {
		return balanceService.creditJackpotWin(userId, amount, operatorId);
	}

	async processBatch(
		userId: string,
		totalWager: number,
		totalWin: number,
		count: number
	) {
		return balanceService.processBatch(userId, totalWager, totalWin, count);
	}

	async getBalance(userId: string) {
		return balanceService.getBalance(userId);
	}

	// Deposit operations -> walletDepositsService
	async initiateDeposit(
		userId: string,
		operatorId: string,
		productId: string,
		method: DepositMethod,
		cashtag: string,
		paidAmount?: number
	): Promise<DepositResult> {
		return walletDepositsService.initiateDeposit(
			userId,
			operatorId,
			productId,
			method,
			cashtag,
			paidAmount
		);
	}

	async processDepositAndGrantBonus(depositId: string): Promise<boolean> {
		return walletDepositsService.processDepositAndGrantBonus(depositId);
	}

	async confirmCashAppDeposit(
		cashappName: string,
		amountCents: number
	): Promise<boolean> {
		return walletDepositsService.confirmCashAppDeposit(
			cashappName,
			amountCents
		);
	}

	async listDeposits(page: number, perPage: number) {
		return walletDepositsService.listDeposits(page, perPage);
	}

	async cancelPendingDeposit(depositId: string) {
		return walletDepositsService.cancelPendingDeposit(depositId);
	}

	async getDepositMethods() {
		return walletDepositsService.getDepositMethods();
	}

	// Withdrawal operations -> walletWithdrawalsService
	async requestWithdrawal(
		userId: string,
		_operatorId: string,
		amountInCents: number,
		method: WithdrawalMethod,
		destination: string
	): Promise<WithdrawalResult> {
		return walletWithdrawalsService.requestWithdrawal(
			userId,
			_operatorId,
			amountInCents,
			method,
			destination
		);
	}

	async approveWithdrawal(withdrawalId: string, adminUserId: string) {
		return walletWithdrawalsService.approveWithdrawal(
			withdrawalId,
			adminUserId
		);
	}

	async listWithdrawals(page: number, perPage: number) {
		return walletWithdrawalsService.listWithdrawals(page, perPage);
	}

	async cancelPendingWithdrawal(withdrawalId: string) {
		return walletWithdrawalsService.cancelPendingWithdrawal(withdrawalId);
	}
}

export const walletService = new WalletService();

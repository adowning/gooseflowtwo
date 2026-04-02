import { HOUSE_ID, type WithdrawalMethod } from '@cashflow/core/db';
import { ORPCError } from '@orpc/server';
import z from 'zod';
import { authed, publicProcedure } from '../../libs/context';
import { logger } from '../../utils/logger';
import { luckyReelsService } from '../vip/lucky-reels.service';
import { walletService } from './wallet.service';
import { walletCoreService } from './wallet-core';
import { walletDepositsService } from './wallet-deposits';
import { walletWithdrawalsService } from './wallet-withdrawals';

const PaginationSchema = z.object({
	page: z.number().min(1),
	perPage: z.number().min(1).max(100),
});

const InitiateDepositSchema = z.object({
	productId: z.string().min(1, 'Product ID is required'),
	paidAmount: z.number().optional(),
	cashtag: z.string().optional(),
	method: z
		.enum(['deposit_cashapp', 'deposit_instore_cash', 'deposit_instore_card'])
		.default('deposit_cashapp'),
});

const RequestWithdrawalSchema = z.object({
	amountCents: z.number().min(100, 'Minimum withdrawal is $1.00'),
	method: z.enum([
		'bank_transfer',
		'crypto',
		'cashapp',
		'balance',
	]) as z.ZodType<WithdrawalMethod>,
	destination: z.string().min(1, 'Destination is required'),
});

const ProcessDepositSchema = z.object({
	depositId: z.string().min(1, 'Deposit ID is required'),
});

const CashAppWebhookSchema = z.object({
	raw: z.object({
		raw: z.object({
			text: z.string(),
		}),
	}),
});

const processDeposit = authed
	.input(ProcessDepositSchema)
	.handler(async ({ input }) => {
		try {
			logger.debug('processDepositAndGrantBonus');
			const success = await walletService.processDepositAndGrantBonus(
				input.depositId
			);

			if (!success) {
				throw new ORPCError('BAD_REQUEST', {
					message:
						'Deposit not found, already processed, or operator has insufficient balance',
				});
			}

			return {
				success: true,
				depositId: input.depositId,
				status: 'COMPLETED' as const,
			};
		} catch (error) {
			if (error instanceof ORPCError) throw error;
			throw new ORPCError('INTERNAL_SERVER_ERROR', {
				message:
					error instanceof Error ? error.message : 'Failed to process deposit',
			});
		}
	});

const initiateDeposit = authed
	.input(InitiateDepositSchema)
	.handler(async ({ context, input }) => {
		const userId = context.userContext.user.id;
		const wallet = await walletCoreService.getWalletByUserId(userId);
		if (!wallet)
			throw new ORPCError('NOT_FOUND', { message: 'Wallet not found' });

		const depositCheck = await luckyReelsService.canMakeDeposit(userId);
		if (!depositCheck.allowed) {
			throw new ORPCError('BAD_REQUEST', {
				message: depositCheck.reason || 'Cannot make deposit at this time',
			});
		}

		const operatorId = wallet.operatorId || HOUSE_ID;

		try {
			const depositResult = await walletService.initiateDeposit(
				userId,
				operatorId,
				input.productId,
				input.method,
				input.cashtag || '',
				input.paidAmount
			);

			return {
				success: true,
				depositId: depositResult.id,
				status: 'pending',
			};
		} catch (error) {
			if (error instanceof ORPCError) throw error;
			throw new ORPCError('INTERNAL_SERVER_ERROR', {
				message: error instanceof Error ? error.message : 'Deposit failed',
			});
		}
	});

const requestWithdrawal = authed
	.input(RequestWithdrawalSchema)
	.handler(async ({ context, input }) => {
		const userId = context.userContext.user.id;
		const wallet = await walletCoreService.getWalletByUserId(userId);
		if (!wallet)
			throw new ORPCError('NOT_FOUND', { message: 'Wallet not found' });

		try {
			const result = await walletService.requestWithdrawal(
				userId,
				wallet.operatorId || HOUSE_ID,
				input.amountCents,
				input.method,
				input.destination
			);

			return {
				success: true,
				withdrawalId: result.id,
				status: result.status,
				message: 'Withdrawal requested. Funds remain playable until approval.',
			};
		} catch (error) {
			if (error instanceof ORPCError) throw error;
			throw new ORPCError('BAD_REQUEST', {
				message: error instanceof Error ? error.message : 'Withdrawal failed',
			});
		}
	});

const getMyHistory = authed.handler(async ({ context }) => {
	const userId = context.userContext.user.id;
	return walletCoreService.getTransactionHistory(userId);
});

const getBalance = authed.handler(async ({ context }) => {
	logger.debug(context.userContext.user.id);
	if (!context.userContext.user.id)
		throw new ORPCError('NO_USER_CONTEXT', {
			message: 'User Context not found',
		});

	const balance = await walletService.getBalance(context.userContext.user.id);
	if (balance === 0) return 0;
	if (!balance)
		throw new ORPCError('NOT_FOUND', { message: 'Wallet not found' });
	return balance;
});

const listDeposits = authed
	.input(PaginationSchema)
	.handler(async ({ input }) => {
		return walletDepositsService.listDeposits(input.page, input.perPage);
	});

const listWithdrawals = authed
	.input(PaginationSchema)
	.handler(async ({ input }) => {
		return walletWithdrawalsService.listWithdrawals(input.page, input.perPage);
	});

const cancelPendingDeposit = authed
	.input(z.object({ depositId: z.string() }))
	.handler(async ({ input }) => {
		return walletDepositsService.cancelPendingDeposit(input.depositId);
	});

const cancelPendingWithdrawal = authed
	.input(z.object({ withdrawalId: z.string() }))
	.handler(async ({ input }) => {
		return walletWithdrawalsService.cancelPendingWithdrawal(input.withdrawalId);
	});

const getDepositMethods = authed.handler(async () => {
	return walletDepositsService.getDepositMethods();
});

const cashAppWebhook = publicProcedure
	.input(CashAppWebhookSchema)
	.handler(async ({ input }) => {
		const text = input.raw.raw.text;
		const textLines = text.split('\n');

		let nextLineFrom = false;
		let nextLineAmount = false;
		let cashtagName: string | undefined;
		let amountCents: number | undefined;

		textLines.forEach((line: string) => {
			if (nextLineFrom) {
				cashtagName = line;
				nextLineFrom = false;
			}
			if (line.includes('From')) {
				nextLineFrom = true;
			}
			if (nextLineAmount) {
				const amount = line.replace(/[^0-9.]/g, '');
				amountCents = Number.parseFloat(amount) * 100;
				nextLineAmount = false;
			}
			if (line.includes('You received')) {
				nextLineAmount = true;
			}
		});

		if (!cashtagName || !amountCents) {
			throw new ORPCError('BAD_REQUEST', {
				message: 'Missing cashtag or amountCents',
			});
		}

		const success = await walletService.confirmCashAppDeposit(
			cashtagName,
			amountCents
		);
		if (!success) {
			throw new ORPCError('NOT_FOUND', {
				message: 'Deposit not found or already processed',
			});
		}

		return { success: true };
	});

export const walletRouter = {
	processDeposit,
	initiateDeposit,
	requestWithdrawal,
	getMyHistory,
	getBalance,
	listDeposits,
	listWithdrawals,
	cancelPendingDeposit,
	cancelPendingWithdrawal,
	getDepositMethods,
	cashAppWebhook,
};

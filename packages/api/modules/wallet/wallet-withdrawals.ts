// =============================================================================
// WALLET WITHDRAWALS SERVICE
// =============================================================================
// Withdrawal query and management methods

import {
	and,
	type Database,
	db,
	emitValidated,
	eq,
	operators,
	repositories,
	sql,
	users,
	type WithdrawalMethod,
	wallets,
	withdrawalLogs,
} from '@cashflow/core';
import { ErrorCodes, throwError } from '@cashflow/core/errors';
import type { WithdrawalResult } from './types';
import { balanceService } from './wallet-balance';
import { walletCoreService } from './wallet-core';

// =============================================================================

export class WalletWithdrawalsService {
	private static instance: WalletWithdrawalsService;

	private constructor() {}

	static getInstance(): WalletWithdrawalsService {
		if (!WalletWithdrawalsService.instance) {
			WalletWithdrawalsService.instance = new WalletWithdrawalsService();
		}
		return WalletWithdrawalsService.instance;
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
	 * Cancel a pending withdrawal
	 * Extracted from: financial.ts cancelPendingWithdrawal
	 */
	async cancelPendingWithdrawal(withdrawalId: string) {
		const result = await db
			.update(withdrawalLogs)
			.set({ status: 'cancelled' })
			.where(
				and(
					eq(withdrawalLogs.id, withdrawalId),
					eq(withdrawalLogs.status, 'pending')
				)
			)
			.returning();

		return { success: true, cancelled: result.length > 0 };
	}

	/**
	 * Request a withdrawal
	 * Creates a log but does NOT deduct funds (Play with Pending)
	 * Extracted from: wallet.service.ts requestWithdrawal
	 */
	async requestWithdrawal(
		userId: string,
		_operatorId: string,
		amountInCents: number,
		method: WithdrawalMethod,
		destination: string
	): Promise<WithdrawalResult> {
		const wageringCheck = await walletCoreService.canWithdraw(userId);
		if (!wageringCheck.allowed) {
			throwError(ErrorCodes.WITHDRAWAL_BLOCKED, wageringCheck.reason);
		}

		const wallet = await walletCoreService.getWalletByUserId(userId);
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
				status: 'pending',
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
	 * Extracted from: wallet.service.ts approveWithdrawal
	 */
	async approveWithdrawal(
		withdrawalId: string,
		adminUserId: string
	): Promise<{ success: boolean; reason?: string }> {
		return await db.transaction(async (tx: Database) => {
			// 1. Get Request
			const [request] = await tx
				.select()
				.from(withdrawalLogs)
				.where(
					and(
						eq(withdrawalLogs.id, withdrawalId),
						eq(withdrawalLogs.status, 'pending')
					)
				)
				.for('update');

			if (!request)
				return { success: false, reason: 'Request not found or not pending' };

			// 2. Lock Wallet
			const [wallet] = await tx
				.select()
				.from(wallets)
				.where(eq(wallets.userId, request.userId))
				.for('update');

			if (!wallet) {
				await tx
					.update(withdrawalLogs)
					.set({
						status: 'rejected',
						adminNote: 'Wallet not found',
						processedBy: adminUserId,
						processedAt: new Date().toISOString(),
					})
					.where(eq(withdrawalLogs.id, withdrawalId));

				return {
					success: false,
					reason: 'Wallet not found',
				};
			}
			// 3. Check Funds (Does user still have the money?)
			if (Number(wallet.creditBalance) < request.amountCents) {
				// Auto-Reject
				await tx
					.update(withdrawalLogs)
					.set({
						status: 'rejected',
						adminNote:
							'Insufficient funds at time of approval (User played funds)',
						processedBy: adminUserId,
						processedAt: new Date().toISOString(),
					})
					.where(eq(withdrawalLogs.id, withdrawalId));

				return {
					success: false,
					reason: 'Insufficient funds (User played balance)',
				};
			}

			// 4. Deduct Funds
			if (request.amountCents > 0) {
				await balanceService.updateBalance(
					request.userId,
					request.amountCents,
					'withdrawal'
				);
			}

			// 5. Update Operator Accounting
			if (wallet.operatorId) {
				await tx
					.update(operators)
					.set({
						currentBankCreditBalance: sql`${operators.currentBankCreditBalance} + ${request.amountCents}`,
						currentPlayerLiabilityCredits: sql`${operators.currentPlayerLiabilityCredits} - ${request.amountCents}`,
						updatedAt: new Date(),
					})
					.where(eq(operators.id, wallet.operatorId));
			}

			// 6. Approve Log
			await tx
				.update(withdrawalLogs)
				.set({
					status: 'approved',
					processedBy: adminUserId,
					processedAt: new Date().toISOString(),
				})
				.where(eq(withdrawalLogs.id, withdrawalId));

			// Emit withdrawal completed event for operator dashboard
			const user = await repositories.user.findById(request.userId);
			emitValidated('withdrawal.completed', {
				userId: request.userId,
				operatorId: wallet.operatorId,
				amountCents: request.amountCents,
				withdrawalId: withdrawalId,
				username: user?.username || 'User',
				avatar: user?.avatar || '',
			});

			return { success: true };
		});
	}
}

// =============================================================================

export const walletWithdrawalsService = WalletWithdrawalsService.getInstance();

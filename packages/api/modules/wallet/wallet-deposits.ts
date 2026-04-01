// =============================================================================
// WALLET DEPOSITS SERVICE
// =============================================================================
// Deposit action and query methods for wallet operations

import {
	and,
	type Database,
	type DepositMethod,
	db,
	depositLogs,
	emitValidated,
	env,
	eq,
	operators,
	sql,
	users,
} from '@cashflow/core';
import { generateCashAppReceipt, sendEmail } from '@cashflow/core/email';
import { ErrorCodes, throwError } from '@cashflow/core/errors';
import { createId } from '@paralleldrive/cuid2';
import { logger } from '../../utils/logger';
import { gameSessionService } from '../gameSession/gameSession.service';
import { luckyReelsService } from '../vip/lucky-reels.service';
import { vipService } from '../vip/vip.service';
import type { DepositResult } from './types';
import { balanceService } from './wallet-balance';
import { walletCoreService } from './wallet-core';

// =============================================================================

class WalletDepositsService {
	private static instance: WalletDepositsService;

	private constructor() {}

	static getInstance(): WalletDepositsService {
		if (!WalletDepositsService.instance) {
			WalletDepositsService.instance = new WalletDepositsService();
		}
		return WalletDepositsService.instance;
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
	 * Cancel a pending deposit
	 * Extracted from: financial.ts cancelPendingDeposit
	 */
	async cancelPendingDeposit(depositId: string) {
		const result = await db
			.update(depositLogs)
			.set({ status: 'cancelled' })
			.where(
				and(eq(depositLogs.id, depositId), eq(depositLogs.status, 'pending'))
			)
			.returning();

		return { success: true, cancelled: result.length > 0 };
	}

	/**
	 * Get available deposit methods
	 * Extracted from: financial.ts getDepositMethods
	 */
	async getDepositMethods() {
		return [];
	}

	async initiateDeposit(
		userId: string,
		operatorId: string,
		productId: string,
		method: DepositMethod,
		cashtag: string,
		paidAmount?: number
	): Promise<DepositResult> {
		return await db.transaction(async (tx: Database) => {
			const product = await tx.query.products.findFirst({
				where: { id: productId },
			});

			if (!product) throwError(ErrorCodes.DEPOSIT_PRODUCT_NOT_FOUND);
			if (!product.isActive)
				throwError(ErrorCodes.DEPOSIT_PRODUCT_NOT_AVAILABLE);

			const effectivePaidAmount = paidAmount ?? product.priceInCents;

			const totalCredits = product.amountToReceiveInCredits;
			const bonusCredits = product.bonusTotalInCredits;
			const baseCredits = totalCredits - bonusCredits;

			if (effectivePaidAmount < product.priceInCents) {
				throwError(
					ErrorCodes.DEPOSIT_INSUFFICIENT_PAYMENT,
					`Insufficient payment: received ${effectivePaidAmount} cents, required ${product.priceInCents} cents`
				);
			}

			const wallet = await walletCoreService.getWalletByUserId(userId);
			if (!wallet) {
				throwError(ErrorCodes.WALLET_NOT_FOUND);
			}

			const currentBalance = Number(wallet.creditBalance);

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
					status: 'pending',
					cashtag,
					totalAmountBefore: currentBalance,
					totalAmountAfter: currentBalance + totalCredits,
					product,
				})
				.returning();

			if (!depositLog) {
				throwError(ErrorCodes.DEPOSIT_LOG_NOT_CREATED);
			}

			if (env.NODE_ENV === 'development') {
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
					to: 'cashapp@cashflowcasino.com',
					subject: `CashApp Payment: $${(effectivePaidAmount / 100).toFixed(2)} from ${cashtag}`,
					html,
				}).catch((err) =>
					logger.error(
						'[Wallet] Dev email failed: ' +
							(err instanceof Error ? err.message : err)
					)
				);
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

	async processDepositAndGrantBonus(depositId: string): Promise<boolean> {
		try {
			const result = await db.transaction(async (tx: Database) => {
				const [deposit] = await tx
					.select()
					.from(depositLogs)
					.where(and(eq(depositLogs.id, depositId)))
					.for('update');

				if (!deposit) {
					logger.error(
						`Deposit log not found or already processed: ${depositId}`
					);
					return {
						success: false,
						message: 'Deposit log not found or already processed',
					};
				}

				const baseCredits = deposit.realAmountReceivedInCents || 0;
				const staticBonus = deposit.bonusAmountReceivedInCents || 0;

				const vipBonus = 0;
				const totalBonus = staticBonus + vipBonus;
				const totalCreditsReceived = baseCredits + totalBonus;

				const operator = await tx.query.operators.findFirst({
					where: { id: deposit.operatorId },
				});

				if (!operator) {
					logger.error(`Operator not found: ${deposit.operatorId}`);
					return {
						success: false,
						message: 'Operator not found',
					};
				}

				const bankBalance = Number(operator.currentBankCreditBalance);
				if (bankBalance < totalCreditsReceived) {
					logger.error(
						`Operator has insufficient balance: available ${bankBalance} credits, required ${totalCreditsReceived} credits`
					);
					return {
						success: false,
						message: 'Operator has insufficient balance',
					};
				}

				if (deposit.amountPaidInCents > 0) {
					await balanceService.updateBalance(
						deposit.userId,
						deposit.amountPaidInCents,
						'deposit'
					);
				}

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

				const updatedDeposit = await tx
					.update(depositLogs)
					.set({
						status: 'completed',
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
				if (!result.userId) return false;
				const [wallet, user] = await Promise.all([
					walletCoreService.getWalletByUserId(result.userId),
					db.query.users.findFirst({ where: { id: result.userId } }),
				]);
				if (wallet) {
					emitValidated('wallet.balance_updated', {
						userId: result.userId,
						operatorId: result.operatorId,
						oldBalance:
							Number(wallet.creditBalance) - result.totalCreditsReceived,
						newBalance: Number(wallet.creditBalance),
						delta: result.totalCreditsReceived,
						reason: 'deposit',
					});
				}

				emitValidated('deposit.completed', {
					userId: result.userId,
					operatorId: result.operatorId,
					amountCents: result.totalCreditsReceived,
					bonusCents: 0,
					depositId: depositId,
					username: user?.username || 'User',
					avatar: user?.avatar || '',
				});

				if (wallet) {
					gameSessionService.updateSessionWallet(result.userId, wallet);
				}

				vipService
					.addVipPointsForDeposit(result.userId, result.amountPaidInCents)
					.catch((err) =>
						logger.error(
							'[Wallet] VIP points award failed: ' +
								(err instanceof Error ? err.message : err)
						)
					);

				luckyReelsService
					.onDepositComplete(result.userId, wallet?.id || result.userId)
					.catch((err) =>
						logger.error(
							'[Wallet] Lucky Reels check failed: ' +
								(err instanceof Error ? err.message : err)
						)
					);

				return true;
			}
			return false;
		} catch (error) {
			logger.error(
				`[Wallet] CRITICAL: Failed to process deposit ${depositId}: ` +
					(error instanceof Error ? error.message : error)
			);
			return false;
		}
	}

	async confirmCashAppDeposit(
		cashappName: string,
		amountCents: number
	): Promise<boolean> {
		const deposit = await db.query.depositLogs.findFirst({
			where: {
				AND: [
					{ cashtag: cashappName },
					{ amountPaidInCents: amountCents },
					{ status: 'pending' },
				],
			},
			orderBy: (cols, { desc }) => [desc(cols.createdAt)],
		});

		if (!deposit) {
			logger.warn(
				`[WalletService] No pending CashApp deposit found for ${cashappName} with amount ${amountCents}`
			);
			return false;
		}

		return await this.processDepositAndGrantBonus(deposit.id);
	}
}

export const walletDepositsService = WalletDepositsService.getInstance();

// =============================================================================
// OPERATOR CORE SERVICE
// =============================================================================
// Core operator operations: entity lookups, products, batch processing

import {
	betLogs,
	type Database,
	db,
	games,
	type OperatorWithProducts,
	operatorDailyStats,
	operators,
	products,
	repositories,
	users,
	wallets,
} from '@cashflow/core';
import { and, desc, eq, gte, lt, sql, sum } from 'drizzle-orm';
import { logger } from '../../utils/logger';
import type { LogEntry } from '../../utils/logging';

// =============================================================================
// OPERATOR CORE SERVICE
// =============================================================================

class OperatorCoreService {
	private static instance: OperatorCoreService;

	private constructor() {}

	static getInstance(): OperatorCoreService {
		if (!OperatorCoreService.instance) {
			OperatorCoreService.instance = new OperatorCoreService();
		}
		return OperatorCoreService.instance;
	}

	/**
	 * Process batch of spin outcomes for operator stats
	 * Updates operator balances and daily statistics
	 */
	async processBatchOutcome(
		entries: LogEntry[],
		txOrDb?: Database
	): Promise<void> {
		if (entries.length === 0) return;

		logger.info(`Processing batch outcome for ${entries.length} entries`);

		// Sort entries chronologically to ensure accurate daily balance progression
		const sortedEntries = [...entries].sort(
			(a, b) => a.timestamp - b.timestamp
		);

		// Group entries by operator AND date
		const opsByDate = new Map<
			string,
			Map<
				string,
				{
					wager: number;
					win: number;
					realWager: number;
					bonusWager: number;
					count: number;
					netChange: number;
				}
			>
		>();

		for (const entry of sortedEntries) {
			const entryDate = new Date(entry.timestamp)
				.toISOString()
				.substring(0, 10);

			if (!opsByDate.has(entry.operatorId)) {
				opsByDate.set(entry.operatorId, new Map());
			}
			const dateMap = opsByDate.get(entry.operatorId);
			if (!dateMap) throw new Error('Unreachable');

			const current = dateMap.get(entryDate) || {
				wager: 0,
				win: 0,
				realWager: 0,
				bonusWager: 0,
				count: 0,
				netChange: 0,
			};
			current.wager += entry.wagerAmount;
			current.win += entry.creditsWon;
			current.realWager += entry.paidReal;
			current.bonusWager += entry.paidBonus;
			current.count += 1;
			current.netChange += entry.wagerAmount - entry.creditsWon;
			dateMap.set(entryDate, current);
		}

		try {
			const executeUpdate = async (tx: Database) => {
				for (const [opId, dateMap] of opsByDate.entries()) {
					// Aggregate totals for the entire operator update
					let totalWagerAllDates = 0;
					let totalWinAllDates = 0;
					let totalRealWagerAllDates = 0;
					let _totalBonusWagerAllDates = 0;
					let totalNetChangeAllDates = 0;

					for (const stats of dateMap.values()) {
						totalWagerAllDates += stats.wager;
						totalWinAllDates += stats.win;
						totalRealWagerAllDates += stats.realWager;
						_totalBonusWagerAllDates += stats.bonusWager;
						totalNetChangeAllDates += stats.netChange;
					}

					// Consistency: Round all values before DB update to prevent floating point drift
					const roundedWager = Math.round(totalWagerAllDates);
					const roundedWin = Math.round(totalWinAllDates);
					const roundedNet = Math.round(totalNetChangeAllDates);

					const ratioReal =
						roundedWager > 0 ? totalRealWagerAllDates / totalWagerAllDates : 0;
					const roundedGgrReal = Math.round(roundedNet * ratioReal);
					const roundedGgrBonus = roundedNet - roundedGgrReal;

					// 1. Atomic update of operator balance and performance metrics
					const [updatedOp] = (await tx
						.update(operators)
						.set({
							currentBankCreditBalance: sql`${operators.currentBankCreditBalance} + ${roundedNet}`,
							currentPlayerLiabilityCredits: sql`${operators.currentPlayerLiabilityCredits} - ${roundedNet}`,
							weeklyTurnoverCredits: sql`${operators.weeklyTurnoverCredits} + ${roundedWager}`,
							weeklyPayoutCredits: sql`${operators.weeklyPayoutCredits} + ${roundedWin}`,
							weeklyNetGgrCredits: sql`${operators.weeklyNetGgrCredits} + ${roundedNet}`,
							weeklyGgrRealCredits: sql`${operators.weeklyGgrRealCredits} + ${roundedGgrReal}`,
							weeklyGgrBonusCredits: sql`${operators.weeklyGgrBonusCredits} + ${roundedGgrBonus}`,
							updatedAt: sql`now()`,
						})
						.where(eq(operators.id, opId))
						.returning({
							currentBankCreditBalance: operators.currentBankCreditBalance,
						})) as {
						currentBankCreditBalance: number;
					}[];

					if (!updatedOp) continue;

					// Invalidate cache
					await repositories.operator.getCacheClient().invalidate([opId]);

					// 2. Upsert Daily Stats - Handling multi-day balance progression
					// We work forward from the starting balance of the entire batch
					let currentRunningBalance =
						updatedOp.currentBankCreditBalance - roundedNet;

					for (const [dateStr, stats] of dateMap.entries()) {
						const dayWager = Math.round(stats.wager);
						const dayWin = Math.round(stats.win);
						const dayNet = dayWager - dayWin;

						const dayRatioReal = dayWager > 0 ? stats.realWager / dayWager : 0;
						const dayGgrReal = Math.round(dayNet * dayRatioReal);
						const dayGgrBonus = dayNet - dayGgrReal;

						const beginningForThisDay = currentRunningBalance;
						currentRunningBalance += dayNet;
						const endingForThisDay = currentRunningBalance;

						await tx
							.insert(operatorDailyStats)
							.values({
								operatorId: opId,
								date: dateStr,
								totalTurnoverCredits: dayWager,
								totalPayoutCredits: dayWin,
								ggrGrossCredits: dayNet,
								ggrRealCredits: dayGgrReal,
								ggrBonusCredits: dayGgrBonus,
								totalBets: stats.count,
								beginningBankBalance: beginningForThisDay,
								endingBankBalance: endingForThisDay,
								updatedAt: new Date(),
							})
							.onConflictDoUpdate({
								target: [
									operatorDailyStats.operatorId,
									operatorDailyStats.date,
								],
								set: {
									totalTurnoverCredits: sql`${operatorDailyStats.totalTurnoverCredits} + ${dayWager}`,
									totalPayoutCredits: sql`${operatorDailyStats.totalPayoutCredits} + ${dayWin}`,
									ggrGrossCredits: sql`${operatorDailyStats.ggrGrossCredits} + ${dayNet}`,
									ggrRealCredits: sql`${operatorDailyStats.ggrRealCredits} + ${dayGgrReal}`,
									ggrBonusCredits: sql`${operatorDailyStats.ggrBonusCredits} + ${dayGgrBonus}`,
									totalBets: sql`${operatorDailyStats.totalBets} + ${stats.count}`,
									// Atomic update to avoid race conditions between parallel batches
									endingBankBalance: sql`${operatorDailyStats.endingBankBalance} + ${dayNet}`,
									updatedAt: sql`now()`,
									// Only set beginning balance if this is truly the first activity for the day
									beginningBankBalance: sql`
                      CASE 
                          WHEN ${operatorDailyStats.totalBets} = 0 THEN ${beginningForThisDay}
                          ELSE ${operatorDailyStats.beginningBankBalance}
                      END
                    `,
								},
							});
					}
				}
			};

			if (txOrDb) {
				await executeUpdate(txOrDb);
			} else {
				await db.transaction(async (tx) => {
					await executeUpdate(tx);
				});
			}
		} catch (err) {
			logger.error(
				'[Operator] Batch update failed: ' +
					(err instanceof Error ? err.message : err)
			);
			// Re-throw so the caller (LoggingService) knows it failed!
			throw err;
		}
	}

	/**
	 * Get operator by ID
	 */
	async getOperator(operatorId: string): Promise<OperatorWithProducts | null> {
		return repositories.operator.findById(operatorId);
	}

	/**
	 * Get operator info for cashier display (name, bank balance, liability)
	 * Extracted from: cashier.ts getOperatorInfo
	 */
	async getOperatorInfo(operatorId: string) {
		const operator = await db.query.operators.findFirst({
			where: { id: operatorId },
			with: {
				products: true,
			},
		});

		if (!operator) return null;

		return {
			id: operator.id,
			name: operator.name,
			currentBankCreditBalance: Number(operator.currentBankCreditBalance) / 100,
			currentPlayerLiabilityCredits:
				Number(operator.currentPlayerLiabilityCredits) / 100,
			products: operator.products,
		};
	}

	/**
	 * Upsert a product (create or update)
	 */
	async upsertProduct(
		operatorId: string,
		productData: {
			id?: string;
			title: string;
			priceInCents: number;
			amountToReceiveInCredits: number;
			bonusTotalInCredits?: number;
			bonusSpins?: number;
			image?: string;
			targeting?: string;
			minDeposits?: number;
			availability?: string;
			themeColor?: string;
			isActive?: boolean;
			isFeatured?: boolean;
		}
	) {
		const now = new Date();

		if (productData.id) {
			// Update existing product
			const [updated] = await db
				.update(products)
				.set({
					title: productData.title,
					priceInCents: productData.priceInCents,
					amountToReceiveInCredits: productData.amountToReceiveInCredits,
					bonusTotalInCredits: productData.bonusTotalInCredits ?? 0,
					bonusSpins: productData.bonusSpins ?? 0,
					image: productData.image,
					targeting: productData.targeting ?? 'all',
					minDeposits: productData.minDeposits ?? 0,
					availability: productData.availability ?? 'both',
					themeColor: productData.themeColor ?? 'purple',
					isActive: productData.isActive ?? true,
					isFeatured: productData.isFeatured ?? false,
					updatedAt: now,
				})
				.where(eq(products.id, productData.id))
				.returning();

			return updated;
		} else {
			// Create new product
			const [created] = await db
				.insert(products)
				.values({
					title: productData.title,
					operatorId,
					priceInCents: productData.priceInCents,
					amountToReceiveInCredits: productData.amountToReceiveInCredits,
					bonusTotalInCredits: productData.bonusTotalInCredits ?? 0,
					bonusSpins: productData.bonusSpins ?? 0,
					image: productData.image,
					targeting: productData.targeting ?? 'all',
					minDeposits: productData.minDeposits ?? 0,
					availability: productData.availability ?? 'both',
					themeColor: productData.themeColor ?? 'purple',
					isActive: productData.isActive ?? true,
					isFeatured: productData.isFeatured ?? false,
				})
				.returning();

			return created;
		}
	}
}

// Export singleton
export const operatorCoreService = OperatorCoreService.getInstance();

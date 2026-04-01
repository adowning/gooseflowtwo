/**
 * Wallet operation result types
 */

/**
 * Result of a withdrawal operation
 */
export interface WithdrawalResult {
	id: string;
	userId: string;
	amountCents: number;
	status: string;
}

/**
 * Result of a deposit operation
 */
export interface DepositResult {
	id: string;
	userId: string;
	operatorId: string;
	amountPaidInCents: number;
	totalAmountReceivedInCents: number;
	bonusAmountReceivedInCents: number;
	status: 'pending' | 'completed' | 'failed' | 'cancelled' | 'active';
}

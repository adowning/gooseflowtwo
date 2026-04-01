// =============================================================================
// OPERATOR SERVICE — FACADE
// Delegates to specialized domain services (core + reports)
// =============================================================================

import { operatorCoreService } from './operator-core';
import { operatorReportsService } from './operator-reports';

// =============================================================================
// OPERATOR SERVICE — FACADE
// =============================================================================

/**
 * Thin facade that delegates to specialized domain services.
 * - Core operations: processBatchOutcome, getOperator, getOperatorInfo, upsertProduct
 * - Report operations: getFinancialSummary, getOverview, getWithdrawals, getDeposits, getBiggestWins, getLuckiestWins
 */
export class OperatorService {
	// Core operations (delegate to operator-core)
	processBatchOutcome =
		operatorCoreService.processBatchOutcome.bind(operatorCoreService);
	getOperator = operatorCoreService.getOperator.bind(operatorCoreService);
	getOperatorInfo =
		operatorCoreService.getOperatorInfo.bind(operatorCoreService);
	upsertProduct = operatorCoreService.upsertProduct.bind(operatorCoreService);

	// Report operations (delegate to operator-reports)
	getFinancialSummary = operatorReportsService.getFinancialSummary.bind(
		operatorReportsService
	);
	getOverview = operatorReportsService.getOverview.bind(operatorReportsService);
	getWithdrawals = operatorReportsService.getWithdrawals.bind(
		operatorReportsService
	);
	getDeposits = operatorReportsService.getDeposits.bind(operatorReportsService);
	getBiggestWins = operatorReportsService.getBiggestWins.bind(
		operatorReportsService
	);
	getLuckiestWins = operatorReportsService.getLuckiestWins.bind(
		operatorReportsService
	);
}

export const operatorService = new OperatorService();

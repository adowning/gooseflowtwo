import type { Database } from '@cashflow/core';
import type { LogEntry } from '../../utils/logging';
import { operatorCoreService } from './operator-core.service';
import { operatorDashboardService } from './operator-dashboard.service';

class OperatorService {
	// =========================================================================
	// CORE OPERATIONS (Writes, Ledgers, & Entity Management)
	// =========================================================================
	
	async processBatchOutcome(entries: LogEntry[], txOrDb?: Database): Promise<void> {
		return operatorCoreService.processBatchOutcome(entries, txOrDb);
	}

	async getOperator(operatorId: string) {
		return operatorCoreService.getOperator(operatorId);
	}

	async getOperatorInfo(operatorId: string) {
		return operatorCoreService.getOperatorInfo(operatorId);
	}

	async upsertProduct(
		operatorId: string,
		productData: Parameters<typeof operatorCoreService.upsertProduct>[1]
	) {
		return operatorCoreService.upsertProduct(operatorId, productData);
	}

	// =========================================================================
	// DASHBOARD OPERATIONS (Read-Heavy Analytics & Feeds)
	// =========================================================================
	
	async getOverview(operatorId: string, includeBots = false) {
		return operatorDashboardService.getOverview(operatorId, includeBots);
	}

	async getFinancialSummary(operatorId: string, includeBots = false) {
		return operatorDashboardService.getFinancialSummary(operatorId, includeBots);
	}

	async getWithdrawals(operatorId: string, includeBots = false, limit = 20) {
		return operatorDashboardService.getWithdrawals(operatorId, includeBots, limit);
	}

	async getDeposits(operatorId: string, includeBots = false, limit = 20) {
		return operatorDashboardService.getDeposits(operatorId, includeBots, limit);
	}

	async getBiggestWins(operatorId: string, includeBots = false, limit = 20) {
		return operatorDashboardService.getBiggestWins(operatorId, includeBots, limit);
	}

	async getLuckiestWins(operatorId: string, includeBots = false, limit = 20) {
		return operatorDashboardService.getLuckiestWins(operatorId, includeBots, limit);
	}
}

export const operatorService = new OperatorService();

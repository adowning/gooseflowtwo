import type { OperatorDailyBonusConfig, PrizeDayConfig } from '@cashflow/core';

type PlatformDailyBonusConfig = {
	isEnabled: boolean;
	day1Config: PrizeDayConfig;
	day2Config: PrizeDayConfig;
	day3Config: PrizeDayConfig;
	day4Config: PrizeDayConfig;
	day5Config: PrizeDayConfig;
};

const DAY_1_CONFIG: PrizeDayConfig = [
	{
		segmentId: '1',
		label: '$0.20 Cash',
		rewardType: 'cash',
		rewardAmount: 20,
		probability: 1.0,
	},
];

const DAY_2_CONFIG: PrizeDayConfig = [
	{
		segmentId: '1',
		label: '$0.20 Cash',
		rewardType: 'cash',
		rewardAmount: 20,
		probability: 1.0,
	},
];

const DAY_3_CONFIG: PrizeDayConfig = [
	{
		segmentId: '1',
		label: '$0.20 Cash',
		rewardType: 'cash',
		rewardAmount: 20,
		probability: 1.0,
	},
];

const DAY_4_CONFIG: PrizeDayConfig = [
	{
		segmentId: '1',
		label: '$0.20 Cash',
		rewardType: 'cash',
		rewardAmount: 20,
		probability: 1.0,
	},
];

const DAY_5_CONFIG: PrizeDayConfig = [
	{
		segmentId: '1',
		label: '$0.20 Cash',
		rewardType: 'cash',
		rewardAmount: 20,
		probability: 1.0,
	},
];

const DAILY_BONUS_CONFIG: PlatformDailyBonusConfig = {
	isEnabled: true,
	day1Config: DAY_1_CONFIG,
	day2Config: DAY_2_CONFIG,
	day3Config: DAY_3_CONFIG,
	day4Config: DAY_4_CONFIG,
	day5Config: DAY_5_CONFIG,
};

export type { PlatformDailyBonusConfig };
export default DAILY_BONUS_CONFIG;

/**
 * Daily Login Bonus Config Service
 * Provides per-operator configuration with in-memory caching.
 */
class DailyLoginBonusConfigService {
	private cache = new Map<string, OperatorDailyBonusConfig>();

	async getOperatorConfig(
		operatorId: string
	): Promise<OperatorDailyBonusConfig> {
		if (this.cache.has(operatorId)) {
			return this.cache.get(operatorId)!;
		}

		const now = new Date();
		const config: OperatorDailyBonusConfig = {
			id: `platform-default-${operatorId}`,
			operatorId,
			isEnabled: DAILY_BONUS_CONFIG.isEnabled,
			day1Config: DAILY_BONUS_CONFIG.day1Config,
			day2Config: DAILY_BONUS_CONFIG.day2Config,
			day3Config: DAILY_BONUS_CONFIG.day3Config,
			day4Config: DAILY_BONUS_CONFIG.day4Config,
			day5Config: DAILY_BONUS_CONFIG.day5Config,
			lastValidatedAt: now,
			validationErrors: null,
			createdAt: now,
			updatedAt: now,
		};

		this.cache.set(operatorId, config);
		return config;
	}

	invalidateCache(operatorId: string): void {
		this.cache.delete(operatorId);
	}

	async getOperatorConfigForAdmin(operatorId: string): Promise<{
		isEnabled: boolean;
		day1Config: PrizeDayConfig;
		day2Config: PrizeDayConfig;
		day3Config: PrizeDayConfig;
		day4Config: PrizeDayConfig;
		day5Config: PrizeDayConfig;
		lastValidatedAt: Date | null;
		validationErrors: string[] | null;
	} | null> {
		if (!this.cache.has(operatorId)) {
			await this.getOperatorConfig(operatorId);
		}
		const config = this.cache.get(operatorId)!;
		return {
			isEnabled: config.isEnabled,
			day1Config: config.day1Config,
			day2Config: config.day2Config,
			day3Config: config.day3Config,
			day4Config: config.day4Config,
			day5Config: config.day5Config,
			lastValidatedAt: config.lastValidatedAt,
			validationErrors: config.validationErrors,
		};
	}

	async updateOperatorConfig(
		operatorId: string,
		input: {
			isEnabled?: boolean;
			day1Config?: PrizeDayConfig;
			day2Config?: PrizeDayConfig;
			day3Config?: PrizeDayConfig;
			day4Config?: PrizeDayConfig;
			day5Config?: PrizeDayConfig;
		}
	): Promise<OperatorDailyBonusConfig> {
		const existing = await this.getOperatorConfig(operatorId);
		const now = new Date();

		const updated: OperatorDailyBonusConfig = {
			...existing,
			...input,
			id: existing.id,
			operatorId: existing.operatorId,
			createdAt: existing.createdAt,
			updatedAt: now,
		};

		this.cache.set(operatorId, updated);
		return updated;
	}
}

export const dailyLoginBonusConfigService = new DailyLoginBonusConfigService();

/**
 * Get prize config for a specific day number (1-5)
 */
export function getDayConfig(
	config: OperatorDailyBonusConfig,
	day: number
): PrizeDayConfig {
	switch (day) {
		case 1:
			return config.day1Config;
		case 2:
			return config.day2Config;
		case 3:
			return config.day3Config;
		case 4:
			return config.day4Config;
		case 5:
			return config.day5Config;
		default:
			return config.day1Config;
	}
}

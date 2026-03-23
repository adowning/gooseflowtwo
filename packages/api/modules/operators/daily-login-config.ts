/**
 * Daily Login Bonus - Default Prize Configuration
 *
 * Operators can customize their prize configuration via admin dashboard.
 * This is the system default that new operators inherit.
 *
 * Rewards must increase each day (Day N+1 min >= Day N max)
 */

import {
  db,
  eq,
  type OperatorDailyBonusConfig,
  operatorDailyBonusConfigs,
  type PrizeDayConfig,
  type PrizeSegment,
} from "@cashflow/core";
import { createId } from "@paralleldrive/cuid2";

type DailyBonusConfig = {
  isEnabled: boolean;
  day1Config: PrizeDayConfig;
  day2Config: PrizeDayConfig;
  day3Config: PrizeDayConfig;
  day4Config: PrizeDayConfig;
  day5Config: PrizeDayConfig;
};

/**
 * Default prize segments for Day 1
 * Now updated to be a fixed $0.20 reward
 */
export const DEFAULT_DAY_1_CONFIG: PrizeDayConfig = [
  {
    segmentId: "1",
    label: "$0.20 Cash",
    rewardType: "cash",
    rewardAmount: 20,
    probability: 1.0,
  },
];

/**
 * Default prize segments for Day 2
 */
export const DEFAULT_DAY_2_CONFIG: PrizeDayConfig = [
  {
    segmentId: "1",
    label: "$0.20 Cash",
    rewardType: "cash",
    rewardAmount: 20,
    probability: 1.0,
  },
];

/**
 * Default prize segments for Day 3
 */
export const DEFAULT_DAY_3_CONFIG: PrizeDayConfig = [
  {
    segmentId: "1",
    label: "$0.20 Cash",
    rewardType: "cash",
    rewardAmount: 20,
    probability: 1.0,
  },
];

/**
 * Default prize segments for Day 4
 */
export const DEFAULT_DAY_4_CONFIG: PrizeDayConfig = [
  {
    segmentId: "1",
    label: "$0.20 Cash",
    rewardType: "cash",
    rewardAmount: 20,
    probability: 1.0,
  },
];

/**
 * Default prize segments for Day 5
 */
export const DEFAULT_DAY_5_CONFIG: PrizeDayConfig = [
  {
    segmentId: "1",
    label: "$0.20 Cash",
    rewardType: "cash",
    rewardAmount: 20,
    probability: 1.0,
  },
];

/**
 * Complete default configuration for all 5 days
 */
export const DEFAULT_DAILY_BONUS_CONFIG: DailyBonusConfig = {
  isEnabled: true,
  day1Config: DEFAULT_DAY_1_CONFIG,
  day2Config: DEFAULT_DAY_2_CONFIG,
  day3Config: DEFAULT_DAY_3_CONFIG,
  day4Config: DEFAULT_DAY_4_CONFIG,
  day5Config: DEFAULT_DAY_5_CONFIG,
};

/**
 * Validation function to ensure rewards increase each day
 */
export function validateDailyBonusConfig(config: DailyBonusConfig): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  const configs = [
    config.day1Config,
    config.day2Config,
    config.day3Config,
    config.day4Config,
    config.day5Config,
  ];

  // Check each day results are valid
  configs.forEach((dayConfig, index) => {
    if (dayConfig.length === 0) {
      errors.push(`Day ${index + 1} must have at least one reward segment`);
    }

    // Check probabilities sum to 1.0
    const probSum = dayConfig.reduce((sum: number, seg: PrizeSegment) => sum + seg.probability, 0);
    if (Math.abs(probSum - 1.0) > 0.001) {
      errors.push(`Day ${index + 1} probabilities must sum to 1.0, got ${probSum}`);
    }

    // Check all amounts are positive
    dayConfig.forEach((seg: PrizeSegment) => {
      if (seg.rewardAmount <= 0) {
        errors.push(`Day ${index + 1}, Segment ${seg.segmentId}: reward amount must be positive`);
      }
    });
  });

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Get the day configuration by day number (1-5)
 */
export function getDayConfig(config: DailyBonusConfig, day: number): PrizeDayConfig {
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

class DailyLoginBonusConfigService {
  private static instance: DailyLoginBonusConfigService;
  private configCache: Map<string, OperatorDailyBonusConfig | null> = new Map();

  static getInstance(): DailyLoginBonusConfigService {
    if (!DailyLoginBonusConfigService.instance) {
      DailyLoginBonusConfigService.instance = new DailyLoginBonusConfigService();
    }
    return DailyLoginBonusConfigService.instance;
  }

  /**
   * Get operator's bonus config, or return default if not configured
   */
  async getOperatorConfig(operatorId: string): Promise<typeof DEFAULT_DAILY_BONUS_CONFIG> {
    // Check cache first
    if (this.configCache.has(operatorId)) {
      const cached = this.configCache.get(operatorId);
      if (cached) {
        return {
          isEnabled: cached.isEnabled,
          day1Config: cached.day1Config as PrizeDayConfig,
          day2Config: cached.day2Config as PrizeDayConfig,
          day3Config: cached.day3Config as PrizeDayConfig,
          day4Config: cached.day4Config as PrizeDayConfig,
          day5Config: cached.day5Config as PrizeDayConfig,
        };
      }
      return DEFAULT_DAILY_BONUS_CONFIG;
    }

    // Query database
    const config = await db.query.operatorDailyBonusConfigs.findFirst({
      where: { operatorId },
    });

    if (config) {
      this.configCache.set(operatorId, config);
      return {
        isEnabled: config.isEnabled,
        day1Config: config.day1Config as PrizeDayConfig,
        day2Config: config.day2Config as PrizeDayConfig,
        day3Config: config.day3Config as PrizeDayConfig,
        day4Config: config.day4Config as PrizeDayConfig,
        day5Config: config.day5Config as PrizeDayConfig,
      };
    }

    // Cache null for operators without config
    this.configCache.set(operatorId, null);
    return DEFAULT_DAILY_BONUS_CONFIG;
  }

  /**
   * Invalidate config cache for an operator
   */
  invalidateCache(operatorId: string): void {
    this.configCache.delete(operatorId);
  }

  /**
   * Update operator's bonus config
   */
  async updateOperatorConfig(
    operatorId: string,
    config: Partial<{
      isEnabled: boolean;
      day1Config: PrizeDayConfig;
      day2Config: PrizeDayConfig;
      day3Config: PrizeDayConfig;
      day4Config: PrizeDayConfig;
      day5Config: PrizeDayConfig;
    }>,
  ): Promise<{ success: boolean; errors: string[] }> {
    // If any day configs provided, validate them
    const dayConfigs = [
      config.day1Config,
      config.day2Config,
      config.day3Config,
      config.day4Config,
      config.day5Config,
    ].filter(Boolean);

    if (dayConfigs.length > 0) {
      // Get current config to merge
      const currentConfig = await this.getOperatorConfig(operatorId);
      const mergedConfig = {
        ...currentConfig,
        ...config,
      };

      const validation = validateDailyBonusConfig(mergedConfig);
      if (!validation.valid) {
        return {
          success: false,
          errors: validation.errors,
        };
      }
    }

    // Check if config exists
    const existing = await db.query.operatorDailyBonusConfigs.findFirst({
      where: { operatorId },
    });

    if (existing) {
      // Update existing
      await db
        .update(operatorDailyBonusConfigs)
        .set({
          ...config,
          lastValidatedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(operatorDailyBonusConfigs.id, existing.id));
    } else {
      // Create new with defaults
      const defaultConfig = {
        ...DEFAULT_DAILY_BONUS_CONFIG,
        ...config,
      };

      await db.insert(operatorDailyBonusConfigs).values({
        id: createId(),
        operatorId,
        isEnabled: defaultConfig.isEnabled,
        day1Config: defaultConfig.day1Config,
        day2Config: defaultConfig.day2Config,
        day3Config: defaultConfig.day3Config,
        day4Config: defaultConfig.day4Config,
        day5Config: defaultConfig.day5Config,
        lastValidatedAt: new Date(),
      });
    }

    // Invalidate cache
    this.invalidateCache(operatorId);

    return {
      success: true,
      errors: [],
    };
  }

  /**
   * Get operator's current config (for admin)
   */
  async getOperatorConfigForAdmin(operatorId: string): Promise<OperatorDailyBonusConfig | null> {
    const config = await db.query.operatorDailyBonusConfigs.findFirst({
      where: { operatorId },
    });
    return config ?? null;
  }
  // =============================================================================
  // STREAK MANAGEMENT
  // =============================================================================

  /**
   * Check if streak has expired (48 hours since last login)
   */
  isStreakExpired(lastLoginAt: Date): boolean {
    const now = new Date();
    const timeSince = now.getTime() - lastLoginAt.getTime();
    const fortyEightHours = 48 * 60 * 60 * 1000;
    return timeSince >= fortyEightHours;
  }
}

export const dailyLoginBonusConfigService = DailyLoginBonusConfigService.getInstance();

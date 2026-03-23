/**
 * Daily Login Bonus Service
 *
 * Handles streak management, prize selection, and reward claiming
 */

import type {
  DailyLoginReward,
  DailyLoginStreak,
  OperatorDailyBonusConfig,
  PrizeDayConfig,
  PrizeSegment,
} from "@cashflow/core";
import { dailyLoginRewards, dailyLoginStreaks, db, eq, vipRewardLogs } from "@cashflow/core";
import { createId } from "@paralleldrive/cuid2";
import { dailyLoginBonusConfigService, getDayConfig } from "../operators/daily-login-config";

// =============================================================================
// TYPES
// =============================================================================

export interface StreakStatus {
  currentDay: number;
  canSpin: boolean;
  timeUntilReset: number | null;
  streakActive: boolean;
  nextRewardTier: {
    day: number;
    minReward: string;
    maxReward: string;
  };
}

export interface PrizeResponse {
  day: number;
  segments: PrizeSegment[];
}

export interface SpinResult {
  success: boolean;
  result: {
    segmentId: string;
    label: string;
    rewardType: "cash" | "free_spins";
    rewardAmount: number;
    rewardId: string;
  };
  newDay: number | null;
  streakContinues: boolean;
}

export interface ClaimResult {
  success: boolean;
  claimed: {
    rewardType: "cash" | "free_spins";
    rewardAmount: number;
    appliedTo: "wallet" | "free_spins_balance";
  };
}

// =============================================================================
// SERVICE
// =============================================================================

class DailyLoginBonusService {
  private static instance: DailyLoginBonusService;
  private configCache: Map<string, OperatorDailyBonusConfig | null> = new Map();

  private constructor() {}

  static getInstance(): DailyLoginBonusService {
    if (!DailyLoginBonusService.instance) {
      DailyLoginBonusService.instance = new DailyLoginBonusService();
    }
    return DailyLoginBonusService.instance;
  }

  // =============================================================================
  // CONFIG MANAGEMENT
  // =============================================================================

  /**
   * Calculate time until next claim is available (ms)
   */
  async getTimeUntilReset(userId: string, _lastLoginAt: Date): Promise<number | null> {
    const lastReward = await db.query.dailyLoginRewards.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    const now = new Date();
    const twentyFourHours = 24 * 60 * 60 * 1000;

    if (!lastReward) {
      return null; // Ready to claim
    }

    const timeSinceLastReward = now.getTime() - lastReward.createdAt.getTime();

    if (timeSinceLastReward >= twentyFourHours) {
      return null; // Ready to claim
    }

    return twentyFourHours - timeSinceLastReward;
  }

  /**
   * Get or create user's streak record
   */
  async getOrCreateStreak(userId: string, operatorId: string): Promise<DailyLoginStreak> {
    let streak = await db.query.dailyLoginStreaks.findFirst({
      where: {
        AND: [{ userId }, { operatorId }],
      },
    });

    const now = new Date();

    if (!streak) {
      // Create new streak
      const [newStreak] = await db
        .insert(dailyLoginStreaks)
        .values({
          id: createId(),
          userId,
          operatorId,
          currentDay: 1,
          lastLoginAt: now,
          streakStartAt: now,
          canClaimToday: true,
          totalClaims: 0,
        })
        .returning();

      streak = newStreak;
    } else {
      // Check if streak broken (> 48h since last activity)
      if (this.isStreakExpired(streak.lastLoginAt)) {
        // Reset streak to day 1
        const [updated] = await db
          .update(dailyLoginStreaks)
          .set({
            currentDay: 1,
            lastLoginAt: now,
            streakStartAt: now,
            canClaimToday: true,
          })
          .where(eq(dailyLoginStreaks.id, streak.id))
          .returning();

        streak = updated;
      } else {
        // Streak is still active. Check if we should reset canClaimToday.
        // It's a new claim period if > 24h since last login OR if canClaimToday is already false
        // we check the actual last reward time for better accuracy.
        const lastReward = await db.query.dailyLoginRewards.findFirst({
          where: { userId },
          orderBy: { createdAt: "desc" },
        });

        const twentyFourHours = 24 * 60 * 60 * 1000;
        const isNewPeriod =
          !lastReward || now.getTime() - lastReward.createdAt.getTime() >= twentyFourHours;

        const updateData: { lastLoginAt: Date; canClaimToday?: boolean } = { lastLoginAt: now };
        if (isNewPeriod) {
          updateData.canClaimToday = true;
        }

        const [updated] = await db
          .update(dailyLoginStreaks)
          .set(updateData)
          .where(eq(dailyLoginStreaks.id, streak.id))
          .returning();

        streak = updated!;
      }
    }

    return streak!;
  }

  /**
   * Is the streak broken? (48 hours since last login)
   * Users have until 48 hours after their last claim to make the next one.
   */
  isStreakExpired(lastLoginAt: Date): boolean {
    const now = new Date();
    const timeSince = now.getTime() - lastLoginAt.getTime();
    const fortyEightHours = 48 * 60 * 60 * 1000;
    return timeSince >= fortyEightHours;
  }
  /**
   * Get current streak status for user
   */
  async getStreakStatus(userId: string, operatorId: string): Promise<StreakStatus> {
    const streak = await this.getOrCreateStreak(userId, operatorId);
    const config = await dailyLoginBonusConfigService.getOperatorConfig(operatorId);

    const timeUntilReset = await this.getTimeUntilReset(userId, streak.lastLoginAt);
    const dayConfig = getDayConfig(config, streak.currentDay);

    // Calculate min/max rewards for display
    const amounts = dayConfig.map((seg: PrizeSegment) => seg.rewardAmount);
    const minReward = Math.min(...amounts);
    const maxReward = Math.max(...amounts);

    const formatReward = (amount: number, type: string) => {
      if (type === "cash") {
        return `$${(amount / 100).toFixed(2)}`;
      }
      return `${amount} Free Spins`;
    };

    const minLabel = formatReward(minReward, dayConfig[0]?.rewardType || "cash");
    const maxLabel = formatReward(maxReward, dayConfig[0]?.rewardType || "cash");

    return {
      currentDay: streak.currentDay,
      canSpin: streak.canClaimToday && config.isEnabled,
      timeUntilReset,
      streakActive: !this.isStreakExpired(streak.lastLoginAt),
      nextRewardTier: {
        day: streak.currentDay,
        minReward: minLabel,
        maxReward: maxLabel,
      },
    };
  }

  // =============================================================================
  // PRIZE OPERATIONS
  // =============================================================================

  /**
   * Get prize configuration for current day
   */
  async getPrizeConfig(userId: string, operatorId: string): Promise<PrizeResponse | null> {
    const streak = await this.getOrCreateStreak(userId, operatorId);
    const config = await dailyLoginBonusConfigService.getOperatorConfig(operatorId);

    if (!config.isEnabled) {
      return null;
    }

    const dayConfig = getDayConfig(config, streak.currentDay);

    return {
      day: streak.currentDay,
      segments: dayConfig,
    };
  }

  /**
   * Select a prize and determine outcome
   */
  async spinPrize(userId: string, operatorId: string): Promise<SpinResult> {
    const streak = await this.getOrCreateStreak(userId, operatorId);
    const config = await dailyLoginBonusConfigService.getOperatorConfig(operatorId);

    if (!config.isEnabled) {
      return {
        success: false,
        result: {
          segmentId: "0",
          label: "Bonus not available",
          rewardType: "cash",
          rewardAmount: 0,
          rewardId: "",
        },
        newDay: null,
        streakContinues: false,
      };
    }

    if (!streak.canClaimToday) {
      return {
        success: false,
        result: {
          segmentId: "0",
          label: "Already claimed today",
          rewardType: "cash",
          rewardAmount: 0,
          rewardId: "",
        },
        newDay: streak.currentDay,
        streakContinues: true,
      };
    }

    // Get prize segments for current day
    const dayConfig = getDayConfig(config, streak.currentDay);

    // Determine prize based on probabilities
    const prize = this.determinePrize(dayConfig);

    // Create reward record
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days to claim

    const [reward] = await db
      .insert(dailyLoginRewards)
      .values({
        id: createId(),
        userId,
        streakId: streak.id,
        dayNumber: streak.currentDay,
        rewardType: prize.rewardType,
        rewardAmount: prize.rewardAmount,
        claimed: false,
        expiresAt,
        metadata: {
          segmentId: prize.segmentId,
          label: prize.label,
        },
      })
      .returning();

    // Update streak - if day 5, reset to day 1
    let newDay: number | null;
    let streakContinues: boolean;

    if (streak.currentDay >= 5) {
      // Completed day 5 - reset to day 1
      await db
        .update(dailyLoginStreaks)
        .set({
          currentDay: 1,
          canClaimToday: false,
          totalClaims: streak.totalClaims + 1,
        })
        .where(eq(dailyLoginStreaks.id, streak.id));

      newDay = null;
      streakContinues = false;
    } else {
      // Advance to next day
      await db
        .update(dailyLoginStreaks)
        .set({
          currentDay: streak.currentDay + 1,
          canClaimToday: false,
          totalClaims: streak.totalClaims + 1,
        })
        .where(eq(dailyLoginStreaks.id, streak.id));

      newDay = streak.currentDay + 1;
      streakContinues = true;
    }

    return {
      success: true,
      result: {
        segmentId: prize.segmentId,
        label: prize.label,
        rewardType: prize.rewardType,
        rewardAmount: prize.rewardAmount,
        rewardId: reward!.id,
      },
      newDay,
      streakContinues,
    };
  }

  /**
   * Determine prize based on segment probabilities
   */
  private determinePrize(segments: PrizeDayConfig): PrizeSegment {
    const totalProbability = segments.reduce(
      (sum: number, seg: PrizeSegment) => sum + seg.probability,
      0,
    );
    let random = Math.random() * totalProbability;

    for (const segment of segments) {
      random -= segment.probability;
      if (random <= 0) {
        return segment;
      }
    }

    // Fallback to first segment
    return segments[0]!;
  }

  // =============================================================================
  // REWARD CLAIMING
  // =============================================================================

  /**
   * Get pending rewards for user
   */
  async getPendingRewards(userId: string): Promise<DailyLoginReward[]> {
    return await db.query.dailyLoginRewards.findMany({
      where: {
        AND: [{ userId }, { claimed: false }, { expiresAt: { gt: new Date() } }],
      },
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Universal method to claim today's bonus in one step
   */
  async processDailyClaim(
    userId: string,
    operatorId: string,
    creditWallet: (
      userId: string,
      amount: number,
      type: "cash" | "bonus",
      note: string,
    ) => Promise<void>,
  ): Promise<{ success: boolean; message: string; rewardAmount?: number }> {
    const streak = await this.getOrCreateStreak(userId, operatorId);
    const config = await dailyLoginBonusConfigService.getOperatorConfig(operatorId);

    if (!config.isEnabled) {
      return { success: false, message: "Daily bonus is currently disabled" };
    }

    if (!streak.canClaimToday) {
      const timeRemaining = await this.getTimeUntilReset(userId, streak.lastLoginAt);
      const hours = Math.ceil((timeRemaining || 0) / (1000 * 60 * 60));
      return {
        success: false,
        message: `Already claimed today. Come back in ${hours} hour${hours !== 1 ? "s" : ""}.`,
      };
    }

    // Fixed reward amount ($0.20)
    const FIXED_AMOUNT = 20;

    // Create the reward record (marked as claimed immediately)
    const rewardId = createId();
    await db.insert(dailyLoginRewards).values({
      id: rewardId,
      userId,
      streakId: streak.id,
      dayNumber: streak.currentDay,
      rewardType: "cash",
      rewardAmount: FIXED_AMOUNT,
      claimed: true,
      claimedAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      metadata: { label: "$0.20 Daily Bonus" },
    });

    // Update streak - progress to next day (1-5 cycle)
    const nextDay = streak.currentDay >= 5 ? 1 : streak.currentDay + 1;
    await db
      .update(dailyLoginStreaks)
      .set({
        currentDay: nextDay,
        canClaimToday: false,
        totalClaims: streak.totalClaims + 1,
        lastLoginAt: new Date(),
      })
      .where(eq(dailyLoginStreaks.id, streak.id));

    // Also record in central reward logs
    await db.insert(vipRewardLogs).values({
      id: createId(),
      userId,
      type: "daily_bonus",
      amount: FIXED_AMOUNT,
      currency: "USD",
      claimed: true,
      metadata: {
        day: streak.currentDay,
        label: `$0.20 Daily Bonus (Day ${streak.currentDay})`,
      },
    });

    // Credit the wallet
    await creditWallet(
      userId,
      FIXED_AMOUNT,
      "cash",
      `Daily Login Reward (Day ${streak.currentDay})`,
    );

    return {
      success: true,
      message: "Reward claimed successfully!",
      rewardAmount: FIXED_AMOUNT,
    };
  }

  /**
   * Claim a specific pending reward (deprecated for new flow, kept for cleanup)
   */
  async claimReward(
    userId: string,
    rewardId: string,
    creditWallet: (
      userId: string,
      amount: number,
      type: "cash" | "bonus",
      note: string,
    ) => Promise<void>,
    _addFreeSpins: (userId: string, amount: number, note: string) => Promise<void>,
  ): Promise<ClaimResult | null> {
    // Find the reward
    const reward = await db.query.dailyLoginRewards.findFirst({
      where: {
        AND: [{ id: rewardId }, { userId }, { claimed: false }, { expiresAt: { gt: new Date() } }],
      },
    });

    if (!reward) {
      return null;
    }

    // Check if expired
    if (reward.expiresAt && new Date() > reward.expiresAt) {
      return null;
    }

    // Mark as claimed
    await db
      .update(dailyLoginRewards)
      .set({
        claimed: true,
        claimedAt: new Date(),
      })
      .where(eq(dailyLoginRewards.id, rewardId));

    // Apply reward based on type
    if (reward.rewardType === "cash") {
      await creditWallet(userId, reward.rewardAmount, "cash", "Daily Login Bonus");
      return {
        success: true,
        claimed: {
          rewardType: "cash",
          rewardAmount: reward.rewardAmount,
          appliedTo: "wallet",
        },
      };
    } else {
      await _addFreeSpins(userId, reward.rewardAmount, "Daily Login Bonus");
      return {
        success: true,
        claimed: {
          rewardType: "free_spins",
          rewardAmount: reward.rewardAmount,
          appliedTo: "free_spins_balance",
        },
      };
    }
  }
  /**
   * Invalidate config cache for an operator
   */
  invalidateCache(operatorId: string): void {
    this.configCache.delete(operatorId);
  }

  // =============================================================================
  // ADMIN OPERATIONS
  // =============================================================================
}

// Export singleton
export const dailyLoginBonusService = DailyLoginBonusService.getInstance();

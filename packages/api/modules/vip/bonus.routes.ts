/**
 * Daily Login Bonus Router
 *
 * Player-facing and admin endpoints for daily login bonus
 */

import { repositories } from "@cashflow/core/db";
import { z } from "zod";
import { authed } from "../../libs/context";
import { dailyLoginBonusService } from "./daily-login.service";
import { luckyReelsService } from "./lucky-reels.service";
import { rewardsService } from "./rewards.service";
import { GetRewardsDataInputSchema } from "./vip.schema";

// =============================================================================
// PLAYER-FACING ENDPOINTS
// =============================================================================

/**
 * GET /api/bonus/daily-login/status
 * Returns the current user's streak status
 */
const getStatus = authed.handler(async ({ context }) => {
  const userId = context.userContext.user.id;
  const operatorId = context.userContext.user.activeOperatorId;

  const status = await dailyLoginBonusService.getStreakStatus(userId, operatorId);

  return {
    currentDay: status.currentDay,
    canSpin: status.canSpin,
    timeUntilReset: status.timeUntilReset,
    streakActive: status.streakActive,
    nextRewardTier: status.nextRewardTier,
  };
});

/**
 * GET /api/bonus/daily-login/prize
 * Returns the prize configuration for the user's current day
 */
const getPrize = authed.handler(async ({ context }) => {
  const userId = context.userContext.user.id;
  const operatorId = context.userContext.user.activeOperatorId;

  const prize = await dailyLoginBonusService.getPrizeConfig(userId, operatorId);

  if (!prize) {
    return {
      available: false,
      message: "Daily bonus not available",
    };
  }

  return {
    available: true,
    day: prize.day,
    segments: prize.segments,
  };
});

/**
 * POST /api/bonus/daily-login/spin
 * Claim a prize for the current day
 */
const spin = authed.handler(async ({ context }) => {
  const userId = context.userContext.user.id;
  const operatorId = context.userContext.user.activeOperatorId || "";

  // Point spin to the same unified claim logic
  const walletRepo = repositories.wallet;
  const creditWallet = async (uid: string, amount: number) => {
    await walletRepo.updateBalance(uid, amount, "bonus");
  };

  return await dailyLoginBonusService.processDailyClaim(userId, operatorId, creditWallet);
});

/**
 * GET /api/bonus/daily-login/pending
 * Get pending (unclaimed) rewards
 */
const getPending = authed.handler(async ({ context }) => {
  const userId = context.userContext.user.id;

  const rewards = await dailyLoginBonusService.getPendingRewards(userId);

  return {
    rewards: rewards.map((r) => ({
      id: r.id,
      dayNumber: r.dayNumber,
      rewardType: r.rewardType,
      rewardAmount: r.rewardAmount,
      expiresAt: r.expiresAt,
      metadata: r.metadata,
    })),
  };
});

/**
 * POST /api/bonus/daily-login/claim/:rewardId
 * Claim a pending reward
 */
const claimReward = authed
  .input(
    z.object({
      rewardId: z.string().optional(),
    }),
  )
  .handler(async ({ context }) => {
    const userId = context.userContext.user.id;
    const operatorId = context.userContext.user.activeOperatorId || "";

    // Wallet repository for crediting
    const walletRepo = repositories.wallet;

    const creditWallet = async (
      uid: string,
      amount: number,
      _type: "cash" | "bonus",
      _note: string,
    ) => {
      await walletRepo.updateBalance(uid, amount, "bonus");
    };

    const result = await dailyLoginBonusService.processDailyClaim(userId, operatorId, creditWallet);

    return result;
  });

// =============================================================================
// LUCKY REELS ENDPOINTS
// =============================================================================

/**
 * GET /api/bonus/lucky-reels/status
 * Returns the current user's Lucky Reels status
 */
const getLuckyReelsStatus = authed.handler(async ({ context }) => {
  const userId = context.userContext.user.id;

  const status = await luckyReelsService.getStatus(userId);
  const config = luckyReelsService.getLuckyReelsConfig();

  return {
    hasEligibleSpin: status.hasEligibleSpin,
    currentProgress: status.currentProgress,
    eligibleClaimId: status.eligibleClaimId,
    isBlocked: status.isBlocked,
    config: {
      progressTotal: config.progressTotal,
      reelPercentages: config.reelPercentages,
      infoSteps: config.infoSteps,
    },
  };
});

/**
 * POST /api/bonus/lucky-reels/spin
 * Execute a Lucky Reels spin
 */
const spinLuckyReels = authed
  .input(
    z.object({
      claimId: z.string(),
    }),
  )
  .handler(async ({ context, input }) => {
    const userId = context.userContext.user.id;

    const result = await luckyReelsService.spin(userId, input.claimId);

    return {
      claimId: result.claimId,
      selectedDepositIndex: result.selectedDepositIndex,
      selectedDepositAmount: result.selectedDepositAmount,
      percentage: result.percentage,
      amountWon: result.amountWon,
      newBalance: result.newBalance,
    };
  });

// =============================================================================
// ADMIN ENDPOINTS
// =============================================================================

// =============================================================================
// ROUTER EXPORT
// =============================================================================

export const bonusRouter = {
  // Daily Login Bonus endpoints
  getStatus,
  getPrize,
  spin,
  getPending,
  claimReward,
  // Lucky Reels endpoints
  getLuckyReelsStatus,
  spinLuckyReels,
  // Admin endpoints
  getDashboard: authed.input(GetRewardsDataInputSchema).handler(async ({ context }) => {
    const userId = context.userContext.user.id;
    const operatorId = context.userContext.user.activeOperatorId || "";
    return await rewardsService.getRewardsDashboard(userId, operatorId);
  }),
};

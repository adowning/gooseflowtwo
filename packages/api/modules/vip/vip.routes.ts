import { db, desc, eq, sql, type VipInfo, vipRewardLogs } from "@cashflow/core";
import { ORPCError } from "@orpc/server";
import { z } from "zod";
import { authed } from "../../libs/context";
import { bonusRouter } from "./bonus.routes";
import { rewardsService } from "./rewards.service";
import type { RewardsData } from "./vip.schema";
import { vipService } from "./vip.service";

// Input schemas
const PaginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  perPage: z.coerce.number().min(1).max(100).default(20),
});

/**
 * GET /api/vip/me
 * Returns the current authenticated user's VIP information and rewards dashboard
 */
const getMyVipInfo = authed.handler(
  async ({
    context,
  }): Promise<{
    vipInfo: VipInfo | null;
    rewardsDashboard: RewardsData | null;
  }> => {
    const userId = context.userContext.user.id;
    const operatorId = context.userContext.user.activeOperatorId || "";

    const [vipInfo, rewardsDashboard] = await Promise.all([
      vipService.getVipInfo(userId),
      rewardsService.getRewardsDashboard(userId, operatorId),
    ]);

    return { vipInfo, rewardsDashboard };
  },
);

/**
 * GET /api/vip/ranks
 * Returns all VIP ranks with their levels (public endpoint for display)
 * Note: Public endpoint assumes default operator or system templates if no operator context
 */
const getRanks = authed.handler(async () => {
  // For public routes without operator context, we might need a default or fetch system templates
  // Passing 'default' or similar might trigger fallback to system templates in getRanksAsync
  const ranks = await vipService.getRanksAsync("default");
  return { ranks };
});

/**
 * GET /api/vip/levels
 * Returns flattened list of all VIP levels with XP thresholds
 * This is what the client store expects for calculating progress
 */
const getLevels = authed.handler(async (ctx) => {
  const operatorId = ctx.context.userContext.user?.activeOperatorId;
  // Using 'default' to trigger fallback to system templates if needed
  if (!operatorId) throw new ORPCError("BAD_REQUEST", { message: "Operator ID not found" });
  const levels = await vipService.getLevelsList(operatorId);
  // Map to the expected format for frontend if needed, but getLevelsList already returns a good structure
  // The frontend expects: { level: number; xpForNext: number; name: string; rankName: string }
  // But getLevelsList returns: { levelName, xp, tiersName, icon, dailyBonusMultiplier }

  // Let's adapt it to match the previous response format exactly to avoid breaking frontend
  const mappedLevels = levels.map((l, index: number) => {
    const nextLevel = levels[index + 1];
    return {
      level: index + 1,
      xpForNext: nextLevel ? nextLevel.xp : l.xp * 2, // Estimate if last level
      name: l.levelName,
      rankName: l.tiersName,
    };
  });
  return { data: mappedLevels };
});

/**
 * GET /api/vip/rewards-history
 * Returns paginated VIP rewards history for the current user
 */
const getRewardsHistory = authed.input(PaginationSchema).handler(async ({ context, input }) => {
  const history = await db.query.vipRewardLogs.findMany({
    where: { userId: context.userContext.user.id },
    limit: input.perPage,
    offset: (input.page - 1) * input.perPage,
    orderBy: (fields) => desc(fields.createdAt),
  });

  const total = await db
    .select({ count: sql`count(*)` })
    .from(vipRewardLogs)
    .where(eq(vipRewardLogs.userId, context.userContext.user.id));
  const totalCount = Number(total[0]?.count ?? 0);

  return {
    data: history,
    pagination: {
      page: input.page,
      perPage: input.perPage,
      total: totalCount,
      totalPages: Math.ceil(totalCount / input.perPage),
    },
  };
});

/**
 * GET /api/vip/progress
 * Returns XP progress information for the current level
 */
const getProgress = authed.handler(async ({ context }) => {
  const vipInfo = await vipService.getVipInfo(context.userContext.user.id);

  if (!vipInfo) {
    return {
      hasVipInfo: false,
      message: "VIP info not available",
    };
  }

  return {
    hasVipInfo: true,
    currentXp: vipInfo.xp,
    currentLevel: vipInfo.nextLevel - 1, // approximate
    levelInRank: vipInfo.levelInRank,
    xpToNextLevel: vipInfo.xpToNextLevel,
    progressPercent: vipInfo.progressPercent,
    rank: vipInfo.rank,
    level: vipInfo.level,
  };
});

// Export the router as a plain JavaScript object (oRPC pattern)
export const vipRouter = {
  getMyVipInfo,
  getRanks,
  getLevels,
  getRewardsHistory,
  getProgress,
  ...bonusRouter,
  rewards: bonusRouter,
};

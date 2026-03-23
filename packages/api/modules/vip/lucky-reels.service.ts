import {
  db,
  depositLogs,
  desc,
  eq,
  inArray,
  luckyReelsClaims,
  sql,
  vipRewardLogs,
} from "@cashflow/core";
import { repositories } from "@cashflow/core/db";
import { ORPCError } from "@orpc/server";
import type { LuckyReelsConfig } from "./vip.schema";

export interface LuckyReelsStatus {
  hasEligibleSpin: boolean;
  currentProgress: number;
  eligibleClaimId?: string;
  isBlocked: boolean;
}

export interface SpinResult {
  claimId: string;
  selectedDepositIndex: number;
  selectedDepositAmount: number;
  percentage: number;
  amountWon: number;
  newBalance: number;
}

class LuckyReelsService {
  private static instance: LuckyReelsService;

  private constructor() {}

  static getInstance(): LuckyReelsService {
    if (!LuckyReelsService.instance) {
      LuckyReelsService.instance = new LuckyReelsService();
    }
    return LuckyReelsService.instance;
  }

  getLuckyReelsConfig(): LuckyReelsConfig {
    return {
      progressDone: 0,
      progressTotal: 5,
      progressStatusLabel: "Done 0/5",
      lockedLabel: "Reels Locked",
      purchaseAmount: "19.99",
      reelPercentages: [10, 20, 30, 40, 50],
      timerText: "00 H 00 M 00 S",
      infoSteps: [
        {
          icon: "storebag",
          title: "Fill the Progress Bar",
          description: "Make 5 purchases to unlock Lucky Reels.",
        },
        {
          icon: "reels",
          title: "Trigger Lucky Reels",
          description: "Lucky Reels randomly selects one purchase to reward.",
        },
        {
          icon: "reward",
          title: "Land a Reward",
          description: "Win 10-50% back on one of your purchases!",
        },
      ],
      exampleText: "You purchased 10,000 Coins and landed 30%. Your reward will be 3,000 Coins!",
    };
  }

  async getStatus(userId: string): Promise<LuckyReelsStatus> {
    const pendingClaim = await db.query.luckyReelsClaims.findFirst({
      where: {
        userId,
        status: "eligible",
      },
    });

    if (pendingClaim) {
      const depositsSinceEligibility = await this.countDepositsSince(
        userId,
        pendingClaim.createdAt,
      );

      return {
        hasEligibleSpin: true,
        currentProgress: 0,
        eligibleClaimId: pendingClaim.id,
        isBlocked: depositsSinceEligibility >= 3,
      };
    }

    const progress = await this.calculateProgress(userId);

    return {
      hasEligibleSpin: false,
      currentProgress: progress,
      isBlocked: false,
    };
  }

  async canMakeDeposit(userId: string): Promise<{
    allowed: boolean;
    reason?: string;
    showPopup?: boolean;
  }> {
    const status = await this.getStatus(userId);

    if (status.isBlocked) {
      return {
        allowed: false,
        reason: "Complete your Lucky Reels spin first!",
        showPopup: true,
      };
    }

    if (status.hasEligibleSpin) {
      return {
        allowed: true,
        showPopup: true,
      };
    }

    return { allowed: true };
  }

  async onDepositComplete(
    userId: string,
    walletId: string,
  ): Promise<{
    triggered: boolean;
    claimId?: string;
    showPopup: boolean;
  }> {
    const existing = await db.query.luckyReelsClaims.findFirst({
      where: {
        userId,
        status: "eligible",
      },
    });

    if (existing) {
      return { triggered: false, showPopup: true };
    }

    const recentDeposits = await db
      .select()
      .from(depositLogs)
      .where(
        sql`${depositLogs.userId} = ${userId} 
          AND ${depositLogs.status} = 'completed' 
          AND ${depositLogs.luckyReelsClaimId} IS NULL`,
      )
      .orderBy(desc(depositLogs.completedAt))
      .limit(5);

    if (recentDeposits.length === 5) {
      const depositIds = recentDeposits.map((d) => d.id);

      const claims = await db
        .insert(luckyReelsClaims)
        .values({
          userId,
          walletId,
          eligibleDepositIds: depositIds,
          status: "eligible",
        })
        .returning();

      const claim = claims[0];
      if (!claim) {
        throw new ORPCError("INTERNAL_SERVER_ERROR", {
          message: "Failed to create Lucky Reels claim",
        });
      }

      await db
        .update(depositLogs)
        .set({
          luckyReelsClaimId: claim.id,
          luckyReelsCountedAt: new Date(),
        })
        .where(inArray(depositLogs.id, depositIds));

      return { triggered: true, claimId: claim.id, showPopup: true };
    }

    return { triggered: false, showPopup: false };
  }

  async spin(userId: string, claimId: string): Promise<SpinResult> {
    const walletRepo = repositories.wallet;

    return await db.transaction(async (tx) => {
      const claim = await tx.query.luckyReelsClaims.findFirst({
        where: {
          id: claimId,
          userId,
          status: "eligible",
        },
      });

      if (!claim) {
        throw new ORPCError("NOT_FOUND", {
          message: "No eligible spin found",
        });
      }

      const claimData = claim;

      const deposits = await tx
        .select()
        .from(depositLogs)
        .where(inArray(depositLogs.id, claimData.eligibleDepositIds));

      if (deposits.length !== 5) {
        throw new ORPCError("INTERNAL_SERVER_ERROR", {
          message: "Invalid deposit count for spin",
        });
      }

      const winningIndex = Math.floor(Math.random() * 5);
      const winningDeposit = deposits[winningIndex];

      if (!winningDeposit) {
        throw new ORPCError("INTERNAL_SERVER_ERROR", {
          message: "Could not select winning deposit",
        });
      }

      const percentages = [10, 20, 30, 40, 50];
      const winningPercentage = percentages[Math.floor(Math.random() * percentages.length)];

      if (winningPercentage === undefined) {
        throw new ORPCError("INTERNAL_SERVER_ERROR", {
          message: "Failed to determine winning percentage",
        });
      }

      const amountWon = Math.floor(winningDeposit.amountPaidInCents * (winningPercentage / 100));

      await tx
        .update(luckyReelsClaims)
        .set({
          selectedDepositId: winningDeposit.id,
          percentageApplied: winningPercentage,
          amountWonInCents: amountWon,
          status: "completed",
          completedAt: new Date(),
        })
        .where(eq(luckyReelsClaims.id, claimId));

      await tx.insert(vipRewardLogs).values({
        userId,
        type: "lucky_reels",
        amount: amountWon,
        metadata: {
          claimId,
          depositId: winningDeposit.id,
          percentage: winningPercentage,
          walletId: claimData.walletId,
        },
      });

      const updatedWallet = await walletRepo.updateBalance(userId, amountWon, "bonus");

      return {
        claimId,
        selectedDepositIndex: winningIndex + 1,
        selectedDepositAmount: winningDeposit.amountPaidInCents,
        percentage: winningPercentage,
        amountWon,
        newBalance: updatedWallet.creditBalance,
      };
    });
  }

  private async calculateProgress(userId: string): Promise<number> {
    const result = await db
      .select()
      .from(depositLogs)
      .where(
        sql`${depositLogs.userId} = ${userId} 
          AND ${depositLogs.status} = 'completed' 
          AND ${depositLogs.luckyReelsClaimId} IS NULL`,
      );

    return Math.min(result.length, 5);
  }

  private async countDepositsSince(userId: string, since: Date): Promise<number> {
    const result = await db.query.depositLogs.findMany({
      where: {
        userId,
        status: "completed",
      },
    });

    return result.filter((r) => r.completedAt > since).length;
  }
}

export const luckyReelsService = LuckyReelsService.getInstance();

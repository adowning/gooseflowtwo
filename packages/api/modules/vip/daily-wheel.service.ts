/**
 * Daily Wheel Service
 *
 * Handles daily wheel spin eligibility, prize selection, and reward claiming
 */

import { createId } from "@paralleldrive/cuid2";
import { desc, eq, sql } from "drizzle-orm";
import type { DailyWheelConfig, DailyWheelPrize, DailyWheelPrizeType } from "@cashflow/core";
import { db, operators, repositories, users, vipRewardLogs } from "@cashflow/core";
import { ORPCError } from "@orpc/server";

// =============================================================================
// TYPES
// =============================================================================

export interface WheelStatus {
  canSpin: boolean;
  timeUntilNextSpin: number | null;
  lastSpinAt: Date | null;
  wheelConfig: DailyWheelConfig;
  vipLevel: number;
  meetsMinVipLevel: boolean;
}

export interface SpinResult {
  success: boolean;
  prize: DailyWheelPrize | null;
  newBalance: number;
  message: string;
}

export interface SpinHistoryEntry {
  id: string;
  prize: DailyWheelPrize;
  spunAt: Date;
}

// =============================================================================
// DEFAULT CONFIG
// =============================================================================

const DEFAULT_WHEEL_CONFIG: DailyWheelConfig = {
  segmentCount: 8,
  cooldownHours: 12,
  minVipLevel: 0,
  prizes: [
    { id: "1", label: "50 Credits", type: "cash", amount: 50, probability: 30, tier: "common" },
    { id: "2", label: "100 Credits", type: "cash", amount: 100, probability: 25, tier: "common" },
    { id: "3", label: "200 Credits", type: "cash", amount: 200, probability: 15, tier: "rare" },
    { id: "4", label: "500 Credits", type: "cash", amount: 500, probability: 10, tier: "rare" },
    { id: "5", label: "10 Free Spins", type: "free_spins", amount: 10, probability: 10, tier: "epic" },
    { id: "6", label: "25 Free Spins", type: "free_spins", amount: 25, probability: 5, tier: "epic" },
    { id: "7", label: "1000 Credits", type: "cash", amount: 1000, probability: 3, tier: "legendary" },
    { id: "8", label: "50 Bonus Credits", type: "bonus", amount: 50, probability: 2, tier: "legendary" },
  ],
};

// =============================================================================
// SERVICE
// =============================================================================

class DailyWheelService {
  private static instance: DailyWheelService;

  private constructor() {}

  static getInstance(): DailyWheelService {
    if (!DailyWheelService.instance) {
      DailyWheelService.instance = new DailyWheelService();
    }
    return DailyWheelService.instance;
  }

  // =============================================================================
  // CONFIG MANAGEMENT
  // =============================================================================

  /**
   * Get wheel configuration for an operator
   */
  async getWheelConfig(operatorId: string): Promise<DailyWheelConfig> {
    const operator = await db.query.operators.findFirst({
      where: { id: operatorId },
    });

    if (!operator?.dailyWheel) {
      return DEFAULT_WHEEL_CONFIG;
    }

    return operator.dailyWheel as DailyWheelConfig;
  }

  // =============================================================================
  // STATUS
  // =============================================================================

  /**
   * Get wheel eligibility status for a user
   */
  async getWheelStatus(userId: string, operatorId: string): Promise<WheelStatus> {
    const [user, wheelConfig] = await Promise.all([
      repositories.user.findById(userId),
      this.getWheelConfig(operatorId),
    ]);

    if (!user) {
      throw new ORPCError("NOT_FOUND", { message: "User not found" });
    }

    const lastSpinAt = user.lastWheelSpin ? new Date(user.lastWheelSpin) : null;
    const cooldownMs = wheelConfig.cooldownHours * 60 * 60 * 1000;
    const now = Date.now();

    let timeUntilNextSpin: number | null = null;
    let canSpin = true;

    if (lastSpinAt) {
      const elapsed = now - lastSpinAt.getTime();
      if (elapsed < cooldownMs) {
        timeUntilNextSpin = cooldownMs - elapsed;
        canSpin = false;
      }
    }

    const meetsMinVipLevel = Number(user.vipLevel) >= wheelConfig.minVipLevel;

    // User can't spin if they don't meet VIP requirement
    if (!meetsMinVipLevel) {
      canSpin = false;
    }

    return {
      canSpin,
      timeUntilNextSpin,
      lastSpinAt,
      wheelConfig,
      vipLevel: Number(user.vipLevel),
      meetsMinVipLevel,
    };
  }

  // =============================================================================
  // SPIN LOGIC
  // =============================================================================

  /**
   * Spin the daily wheel
   */
  async spinWheel(userId: string, operatorId: string): Promise<SpinResult> {
    const status = await this.getWheelStatus(userId, operatorId);

    if (!status.canSpin) {
      if (!status.meetsMinVipLevel) {
        return {
          success: false,
          prize: null,
          newBalance: 0,
          message: `You need VIP level ${status.wheelConfig.minVipLevel} to spin the wheel. Your current level: ${status.vipLevel}`,
        };
      }

      if (status.timeUntilNextSpin !== null) {
        const hours = Math.floor(status.timeUntilNextSpin / (1000 * 60 * 60));
        const minutes = Math.floor((status.timeUntilNextSpin % (1000 * 60 * 60)) / (1000 * 60));
        return {
          success: false,
          prize: null,
          newBalance: 0,
          message: `Please wait ${hours}h ${minutes}m before spinning again.`,
        };
      }

      return {
        success: false,
        prize: null,
        newBalance: 0,
        message: "You cannot spin the wheel at this time.",
      };
    }

    // Select prize based on probability weights
    const prize = this.selectPrizeByProbability(status.wheelConfig.prizes);

    // Run spin in a transaction
    const updatedWallet = await db.transaction(async (tx) => {
      // Update user's lastWheelSpin timestamp
      await tx
        .update(users)
        .set({
          lastWheelSpin: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId));

      // Record the spin result in vipRewardLogs
      await tx.insert(vipRewardLogs).values({
        id: createId(),
        userId,
        type: "daily_wheel",
        amount: prize.amount,
        currency: "USD",
        claimed: true,
        metadata: {
          prizeId: prize.id,
          prizeLabel: prize.label,
          prizeType: prize.type,
          prizeTier: prize.tier,
          operatorId,
        },
      });

      // Credit the prize to wallet
      return await this.creditPrize(userId, prize);
    });

    return {
      success: true,
      prize,
      newBalance: Number(updatedWallet.creditBalance),
      message: `Congratulations! You won ${prize.label}!`,
    };
  }

  /**
   * Select a prize based on probability weights
   */
  private selectPrizeByProbability(prizes: DailyWheelPrize[]): DailyWheelPrize {
    const totalProbability = prizes.reduce((sum, prize) => sum + prize.probability, 0);
    let random = Math.random() * totalProbability;

    for (const prize of prizes) {
      random -= prize.probability;
      if (random <= 0) {
        return prize;
      }
    }

    // Fallback to first prize
    return prizes[0]!;
  }

  /**
 * Credit prize to user's wallet based on prize type
 */
private async creditPrize(userId: string, prize: DailyWheelPrize): Promise<{ creditBalance: number }> {
  const walletService = await import("../wallet/wallet.service").then((m) => m.walletService);

  let updatedWallet;

  switch (prize.type) {
    case "cash":
      // Cash goes to main balance
      updatedWallet = await walletService.updateBalance(userId, prize.amount, "win");
      break;

    case "free_spins":
      // Free spins would typically go to a separate free spins balance
      // For now, credit as bonus with a note in metadata
      updatedWallet = await walletService.updateBalance(userId, prize.amount, "bonus");
      break;

    case "bonus":
      // Bonus credits with wagering requirements
      updatedWallet = await walletService.updateBalance(userId, prize.amount, "bonus");
      break;

    default:
      // Default to cash
      updatedWallet = await walletService.updateBalance(userId, prize.amount, "win");
      break;
  }

  return { creditBalance: Number(updatedWallet.creditBalance) };
}

  // =============================================================================
  // HISTORY
  // =============================================================================

  /**
   * Get spin history for a user
   */
  async getSpinHistory(userId: string, limit: number = 10): Promise<SpinHistoryEntry[]> {
    const logs = await db
      .select()
      .from(vipRewardLogs)
      .where(eq(vipRewardLogs.userId, userId))
      .orderBy(desc(vipRewardLogs.createdAt))
      .limit(limit);

    const history: SpinHistoryEntry[] = [];

    for (const log of logs) {
      if (log.type !== "daily_wheel") {
        continue;
      }

      const metadata = log.metadata as {
        prizeId: string;
        prizeLabel: string;
        prizeType: DailyWheelPrizeType;
        prizeTier: string;
      } | null;

      if (!metadata) {
        continue;
      }

      history.push({
        id: log.id,
        prize: {
          id: metadata.prizeId,
          label: metadata.prizeLabel,
          type: metadata.prizeType,
          amount: log.amount,
          probability: 0, // Historical prizes don't need probability
          tier: metadata.prizeTier as DailyWheelPrize["tier"],
        },
        spunAt: new Date(log.createdAt),
      });
    }

    return history;
  }
}

// Export singleton
export const dailyWheelService = DailyWheelService.getInstance();

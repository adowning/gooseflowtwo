// =============================================================================
// VIP SERVICE
// =============================================================================

import { eventBus, type VipInfo } from "@cashflow/core";
import { repositories } from "@cashflow/core/db";
import { ErrorCodes, throwError } from "@cashflow/core/errors";
import { createId } from "@paralleldrive/cuid2";
import {
  and,
  db,
  desc,
  eq,
  inArray,
  type VipLevel,
  type VipRank,
  type VipRewardLog,
  vipRanks,
  vipRewardLogs,
} from "../../";
import { gameSessionService } from "../gameSession/gameSession.service";

// =============================================================================
// TYPES
// =============================================================================

export interface SpinPrize {
  id: string;
  amount: number;
  probability: number;
}

export interface VipProgressionResult {
  newXp: number;
  newLevelIndex: number;
  newLevelName: string;
  newMaxBet: number;
  isLevelUp: boolean;
  isRankUp: boolean;
  rewards: {
    bonusMultiplier: number;
    levelUpBonus: number;
  };
  xpEarned: number;
}

/** Result type for calculateVipStatus to avoid 'this' type issues */
export interface VipStatusResult {
  rank: VipRank;
  levelConfig: VipLevel;
  nextLevelConfig: VipLevel | undefined;
  thisLevel: number;
  nextLevel: number;
  levelInRank: number;
  xpToNextLevel: number;
  progressPercent: number;
}

// =============================================================================
// VIP SERVICE
// =============================================================================

class VipService {
  private static instance: VipService;
  private ranksCache: Map<string, VipRank[]> = new Map();
  // Cache for flattened levels to avoid re-computation
  private flattenedLevelsCache: Map<
    string,
    { rank: VipRank; level: VipLevel; levelIndex: number }[]
  > = new Map();

  private lastSpinCache: Map<string, Date> = new Map();
  private activeTasks: Set<Promise<unknown>> = new Set();
  private initPromise: Promise<void> | null = null;
  private initialized = false;

  private constructor() {
    // Lazy initialization - don't init in constructor
  }

  static getInstance(): VipService {
    if (!VipService.instance) {
      VipService.instance = new VipService();
    }
    return VipService.instance;
  }
  async open() {}

  private getFlattenedLevels(
    ranks: VipRank[],
    operatorId: string,
  ): { rank: VipRank; level: VipLevel; levelIndex: number }[] {
    if (this.flattenedLevelsCache.has(operatorId)) {
      return this.flattenedLevelsCache.get(operatorId)!;
    }

    const allLevels: { rank: VipRank; level: VipLevel; levelIndex: number }[] = [];
    let globalIndex = 0;
    // Ranks are already sorted by minXp in getRanksAsync
    for (const rank of ranks) {
      for (const level of rank.levels as VipLevel[]) {
        allLevels.push({ rank, level, levelIndex: globalIndex++ });
      }
    }
    this.flattenedLevelsCache.set(operatorId, allLevels);
    return allLevels;
  }

  // ==========================================
  // INITIALIZATION
  // ==========================================
  async ensureInitialized(): Promise<void> {
    if (!this.initialized) {
      this.initPromise = this.initRanks();
      this.initialized = true;
    }
    if (this.initPromise) {
      await this.initPromise;
    }
  }
  private async initRanks(): Promise<void> {
    console.log("\x1b[38;5;208m[VIP]\x1b[0m Service initialized");

    const ranks = await this.getRanksAsync("xsygS7wl82MSXdkyH4N9OOiZzCyhouse");
    this.ranksCache.set("system", ranks);
  }

  // ==========================================
  // RANKS CACHE (Using in-memory Map + DB fallback)
  // ==========================================

  getRanks(operatorId?: string): VipRank[] {
    if (this.ranksCache.size === 0) {
      this.initRanks();
    }
    if (!operatorId) {
      const first = this.ranksCache.values().next().value;
      return (first as VipRank[]) || [];
    }
    return this.ranksCache.get(operatorId) || [];
  }

  async getRanksAsync(operatorId: string): Promise<VipRank[]> {
    // Check in-memory cache first
    const cached = this.ranksCache.get(operatorId);
    if (cached) return cached;

    // Fetch from DB: Get all ranks (vipRanks table doesn't have operatorId column)
    const ranks = await db.select().from(vipRanks);

    if (ranks.length > 0) {
      this.ranksCache.set(operatorId, ranks);
      this.flattenedLevelsCache.delete(operatorId);
      return ranks;
    }

    console.log(`\x1b[38;5;208m[VIP]\x1b[0m No ranks found in database`);
    return [];
  }

  async invalidateRanksCache(operatorId?: string): Promise<void> {
    if (operatorId) {
      this.ranksCache.delete(operatorId);
      this.flattenedLevelsCache.delete(operatorId);
    } else {
      this.ranksCache.clear();
      this.flattenedLevelsCache.clear();
    }
  }

  // ==========================================
  // SPIN COOLDOWN CACHE
  // ==========================================

  private getLastSpin(userId: string): Date | null {
    return this.lastSpinCache.get(userId) || null;
  }

  // private setLastSpin(userId: string): void {
  //   this.lastSpinCache.set(userId, new Date());
  // }

  // ==========================================
  // TIERS & LEVELS
  // ==========================================

  async getTiersList(operatorId: string) {
    const ranks = await this.getRanksAsync(operatorId);
    return ranks.map((r) => ({
      id: r.id,
      name: r.name,
      icon: r.icon,
      minXp: r.minXp,
      dailyCashbackMax: r.dailyCashbackMax,
      vipSpinMaxAmount: r.vipSpinMaxAmount,
    }));
  }

  async getLevelsList(operatorId: string) {
    const ranks = await this.getRanksAsync(operatorId);
    const levels: {
      levelName: string;
      levelNumber: number;
      xp: number;
      tiersName: string;
      icon: string | null;
      dailyBonusMultiplier: number;
    }[] = [];

    for (const rank of ranks as VipRank[]) {
      for (const level of rank.levels as VipLevel[]) {
        levels.push({
          levelName: level.levelName,
          levelNumber: level.levelNumber,
          xp: level.xp,
          tiersName: rank.name,
          icon: rank.icon,
          dailyBonusMultiplier: level.dailyBonusMultiplier,
        });
      }
    }
    return levels.sort((a, b) => a.xp - b.xp);
  }

  async getLevelsByTier(operatorId: string, rankName: string) {
    const ranks = await this.getRanksAsync(operatorId);
    const rank = ranks.find((r) => r.name === rankName);
    return rank ? rank.levels : [];
  }

  async getAvailableLevelUpBonus(userId: string) {
    const [bonus] = await db
      .select()
      .from(vipRewardLogs)
      .where(
        and(
          eq(vipRewardLogs.userId, userId),
          eq(vipRewardLogs.claimed, false),
          inArray(vipRewardLogs.type, ["level_up", "rank_up"]),
        ),
      )
      .orderBy(desc(vipRewardLogs.createdAt))
      .limit(1);

    return bonus || null;
  }

  async claimLevelUpBonus(
    userId: string,
    bonusId: string,
  ): Promise<{ amount: number; levelName: string; levelXp: number } | null> {
    const bonus = await db.query.vipRewardLogs.findFirst({
      where: {
        AND: [{ id: bonusId }, { userId }, { claimed: false }],
      },
    });

    if (!bonus) return null;

    await db.update(vipRewardLogs).set({ claimed: true }).where(eq(vipRewardLogs.id, bonusId));

    return {
      amount: Number(bonus.amount),
      levelName: ((bonus.metadata as Record<string, unknown>)?.levelName as string) || "",
      levelXp: 0,
    };
  }

  // ==========================================
  // VIP STATUS CALCULATION
  // ==========================================

  calculateVipStatus(xp: number, ranks: VipRank[]) {
    const allLevels: {
      rank: VipRank;
      level: VipLevel;
      globalIndex: number;
      levelInRank: number;
    }[] = [];

    let globalIndex = 0;
    for (const rank of ranks as VipRank[]) {
      if (rank.levels && typeof rank.levels === "string") {
        rank.levels = JSON.parse(rank.levels);
      }
      if (rank.levels && Array.isArray(rank.levels)) {
        (rank.levels as VipLevel[]).forEach((level: VipLevel, idx: number) => {
          allLevels.push({
            rank,
            level,
            globalIndex: globalIndex++,
            levelInRank: idx + 1,
          });
        });
      } else {
      }
    }

    // Sort levels by XP to ensure correct progression
    allLevels.sort((a, b) => a.level.xp - b.level.xp);

    let currentIndex = 0;
    for (let i = 0; i < allLevels.length; i++) {
      if (xp >= allLevels[i]!.level.xp) {
        currentIndex = i;
      }
    }

    if (allLevels.length === 0) {
      return {
        rank: {
          id: "none",
          name: "No Rank",
          icon: null,
          minXp: 0,
          levels: [],
          operatorId: "",
          maxBet: null,
          dailyCashbackMax: null,
          vipSpinMaxAmount: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        } as unknown as VipRank,
        levelConfig: {
          levelName: "Base",
          levelNumber: 0,
          xp: 0,
          dailyBonusMultiplier: 1,
        },
        nextLevelConfig: undefined,
        thisLevel: 0,
        nextLevel: 1,
        levelInRank: 0,
        xpToNextLevel: 0,
        progressPercent: 0,
      };
    }

    const current = allLevels[currentIndex]!;
    const next = allLevels[currentIndex + 1];

    let xpToNextLevel = 0;
    let progressPercent = 100;

    if (next) {
      xpToNextLevel = next.level.xp;

      progressPercent = Math.min(100, Math.max(0, (xp / xpToNextLevel) * 100));
    }
    return {
      rank: current.rank,
      levelConfig: current.level,
      nextLevelConfig: next?.level,
      thisLevel: currentIndex,
      nextLevel: currentIndex + 1,
      levelInRank: current.levelInRank,
      xpToNextLevel: xpToNextLevel || 0,
      progressPercent: Math.round(progressPercent * 100) / 100,
    };
  }

  async getVipInfo(userId: string, operatorId?: string): Promise<VipInfo | null> {
    // Use user repository to get user
    const user = await repositories.user.findById(userId);
    if (!user) return null;

    const effectiveOperatorId = operatorId || user.activeOperatorId;
    if (!effectiveOperatorId)
      throwError(ErrorCodes.USER_NO_ACTIVE_OPERATOR, "User has no operatorId");

    const ranks = await this.getRanksAsync(effectiveOperatorId);
    if (ranks.length === 0) return null;
    const status = this.calculateVipStatus(user.xp, ranks);

    // const maxBet = this.resolveMaxBet(ranks, status.thisLevel);
    const maxBet = status.rank.maxBet;

    // console.log("user xp ", user.xp);
    // console.log("progressPercent ", status.progressPercent);
    // console.log("levelInRank", status.levelInRank);
    // console.log("thisLevel", status.thisLevel);
    // console.log("xp", user.xp);
    // console.log("progressPercent", status.progressPercent);
    return {
      userId,
      xp: user.xp,
      betExp: user.xp,
      depositExp: 0,
      nextLevel: status.nextLevel,
      levelInRank: status.levelInRank,
      rank: {
        id: status.rank.id,
        name: status.rank.name,
        icon: status.rank.icon,
      },
      level: status.thisLevel,
      levelConfig: {
        levelName: status.levelConfig.levelName,
        levelNumber: status.levelConfig.levelNumber,
        xp: status.levelConfig.xp,
        dailyBonusMultiplier: status.levelConfig.dailyBonusMultiplier,
      },
      xpToNextLevel: status.xpToNextLevel,
      progressPercent: status.progressPercent,
      benefits: {
        dailyBonusMultiplier: status.levelConfig.dailyBonusMultiplier,
        maxBetUnlock: maxBet || 100,
      },
    };
  }

  // ==========================================
  // MAX BET RESOLUTION
  // ==========================================

  resolveMaxBet(ranks: VipRank[], rankIndex: number): number {
    const DEFAULT_MAX_BET = 1.0;

    const allLevels: VipLevel[] = [];
    for (const rank of ranks as VipRank[]) {
      allLevels.push(...(rank.levels as VipLevel[]));
    }
    allLevels.sort((a, b) => a.xp - b.xp);

    // for (let i = globalLevelIndex; i >= 0; i--) {
    // const config = allLevels[globalLevelIndex - 1];
    const config = ranks[rankIndex];
    if (config && typeof config.maxBet === "number") {
      return config.maxBet;
      // return Number.parseFloat(
      //   Math.floor(config.maxBetUnlock / 100).toFixed(2),
      // );
    }
    // }

    return DEFAULT_MAX_BET;
  }

  // ==========================================
  // XP PROCESSING
  // ==========================================

  /**
   * Process XP gain from either a bet or a deposit.
   * Applies the user's current VIP level bonus multiplier, updates XP,
   * and determines if the user leveled up or ranked up.
   *
   * @param userId - The user ID
   * @param operatorId - The operator ID for VIP rank lookup
   * @param xpSource - The source of XP: either 'bet' or 'deposit'
   * @param amount - The bet or deposit amount in cents (XP = amount * multiplier)
   * @returns VIP progression result or undefined if no XP was earned
   */
  async processXp(
    userId: string,
    operatorId: string,
    _xpSource: "bet" | "deposit",
    amount: number,
  ): Promise<VipProgressionResult | undefined> {
    const task = this._executeProcessXp(userId, operatorId, _xpSource, amount);
    this.activeTasks.add(task);
    try {
      return await task;
    } finally {
      this.activeTasks.delete(task);
    }
  }

  private async _executeProcessXp(
    userId: string,
    operatorId: string,
    _xpSource: "bet" | "deposit",
    amount: number,
  ): Promise<VipProgressionResult | undefined> {
    if (amount <= 0) return undefined;

    // 1. Get user (try active session first for speed, then cache)
    const activeSession = gameSessionService.getActiveSessionByUserId(userId);
    const user = activeSession?.user || (await repositories.user.findById(userId));

    if (!user) {
      console.error(`\x1b[38;5;208m[VIP]\x1b[0m User not found: ${userId}`);
      return undefined;
    }

    const currentXp = user.xp ?? 0;

    // 2. Load ranks (cached)
    const ranks = this.getRanks(operatorId);
    let statusBefore: VipStatusResult;
    let allLevels: { rank: VipRank; level: VipLevel; levelIndex: number }[] = [];

    if (ranks.length > 0) {
      allLevels = this.getFlattenedLevels(ranks, operatorId);
      statusBefore = this.calculateVipStatus(currentXp, ranks);
    } else {
      statusBefore = {
        rank: {
          id: "none",
          name: "No Rank",
          icon: null,
          minXp: 0,
          levels: [],
          operatorId: "",
          maxBet: null,
          dailyCashbackMax: null,
          vipSpinMaxAmount: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        } as unknown as VipRank,
        levelConfig: {
          levelName: "Base",
          levelNumber: 0,
          xp: 0,
          dailyBonusMultiplier: 1,
        },
        nextLevelConfig: undefined,
        thisLevel: 0,
        nextLevel: 1,
        levelInRank: 0,
        xpToNextLevel: 1000,
        progressPercent: 0,
      };
    }

    // 4. Atomic Update in DB/Cache
    const updateResult = await repositories.user.update(userId, async (u) => {
      // Recalculate everything inside the lock based on LATEST user state
      const latestXp = u.xp ?? 0;
      const xpEarned = Math.floor(amount);
      const updatedXp = latestXp + xpEarned;
      const updatedStatus = this.calculateVipStatus(updatedXp, ranks);

      return {
        ...u,
        xp: updatedXp,
        vipLevel: updatedStatus.thisLevel,
      };
    });

    if (!updateResult) return undefined;

    const newXp = updateResult.xp;
    const statusAfter = this.calculateVipStatus(newXp, ranks);
    const xpEarned = Math.floor(amount);

    // 6. Sync Session
    if (activeSession) {
      activeSession.user.xp = newXp;
      activeSession.user.vipLevel = statusAfter.thisLevel;
    }

    const newEntry = allLevels[statusAfter.thisLevel];
    const currentEntry = allLevels[statusBefore.thisLevel];

    // 7. Determine level-up and rank-up
    const isLevelUp = statusAfter.thisLevel !== statusBefore.thisLevel;
    const isRankUp = isLevelUp && currentEntry?.rank.id !== newEntry?.rank.id;

    // 8. Handle level-up side effects (logging, notifications)
    if (isLevelUp) {
      this.handleLevelUp(
        userId,
        statusBefore.thisLevel,
        statusAfter.thisLevel,
        currentEntry,
        newEntry,
      ).catch((err) => console.error("\x1b[38;5;208m[VIP]\x1b[0m Level-up log error:", err));
    }

    // 9. Resolve new max bet from level config
    // const newMaxBet = this.resolveMaxBet(ranks, statusAfter.thisLevel);
    const newMaxBet = statusAfter.rank.maxBet;
    // typeof newEntry?.level.maxBetUnlock === "number"
    //   ? Number.parseFloat((newEntry.level.maxBetUnlock / 100).toFixed(2))
    //   : this.resolveMaxBet(ranks, statusAfter.thisLevel);

    // 10. Send WebSocket notification
    this.emitXpIncrease({
      userId,
      currentXp,
      newXp,
      xpEarned,
      statusBefore,
      statusAfter,
      isLevelUp,
      isRankUp,
      allLevels,
    });

    // console.debug(
    //   `\x1b[38;5;208m[VIP]\x1b[0m ${xpSource} XP: user=${userId} +${xpEarned} | ${currentXp} -> ${newXp} | levelUp=${isLevelUp} rankUp=${isRankUp}`,
    // );

    return {
      newXp,
      newLevelIndex: statusAfter.thisLevel,
      newLevelName: newEntry?.level.levelName ?? "Unranked",
      newMaxBet: newMaxBet || 100,
      isLevelUp,
      isRankUp,
      rewards: {
        bonusMultiplier: 1,
        levelUpBonus: 0,
      },
      xpEarned,
    };
  }

  /**
   * Emit XP increase event via WebSocket
   */
  private emitXpIncrease(params: {
    userId: string;
    currentXp: number;
    newXp: number;
    xpEarned: number;
    statusBefore: VipStatusResult;
    statusAfter: VipStatusResult;
    isLevelUp: boolean;
    isRankUp: boolean;
    allLevels: { rank: VipRank; level: VipLevel; levelIndex: number }[];
  }): void {
    // if (!this.ws) return

    const {
      currentXp,
      newXp,
      xpEarned,
      statusBefore,
      statusAfter,
      userId,
      isLevelUp,
      isRankUp,
      allLevels,
    } = params;
    allLevels.sort((a, b) => a.level.xp - b.level.xp);

    // Calculate progress to next level
    let progressPercent = 100;
    const currentConfig = allLevels[statusAfter.thisLevel];
    const nextConfig = allLevels[statusAfter.thisLevel + 1];

    if (currentConfig && nextConfig) {
      const range = nextConfig.level.xp - currentConfig.level.xp;
      const progress = newXp - currentConfig.level.xp;
      console.log(
        "currentConfig and nextConfig ",
        currentConfig.level.xp,
        " ",
        nextConfig.level.xp,
      );
      console.log("newXp and progress and range ", newXp, " ", progress, " ", range);
      console.log("range and progress ", (progress / range) * 100);
      progressPercent = range > 0 ? Math.min(100, Math.max(0, (progress / range) * 100)) : 100;
    }

    console.log("\x1b[38;5;208m[Vip]\x1b[0m Sending XpIncrease Message:");
    eventBus.emit("vip.xp_increase", {
      userId,
      oldXp: currentXp,
      newXp,
      xpEarned,
      levelUp: isLevelUp,
      newLevel: statusAfter.thisLevel,
      oldLevel: statusBefore.thisLevel,
      rankUp: isRankUp,
      percentToNextLevel: Math.round(progressPercent * 100) / 100,
    });
  }

  /**
   * Add VIP points for a deposit
   * Awards XP equal to depositAmount (1:1)
   *
   * @param userId - The user ID
   * @param depositAmount - The deposit amount in cents
   * @param operatorId - The operator ID for VIP rank lookup
   * @returns VIP progression result or null if user not found
   */
  async addVipPointsForDeposit(
    userId: string,
    depositAmount: number,
    operatorId: string,
  ): Promise<VipProgressionResult | null> {
    if (depositAmount <= 0) {
      console.warn(`\x1b[38;5;208m[VIP]\x1b[0m Invalid deposit amount: ${depositAmount}`);
      return null;
    }

    const user = await repositories.user.findById(userId);
    if (!user) {
      console.error(`\x1b[38;5;208m[VIP]\x1b[0m User not found: ${userId}`);
      return null;
    }

    console.log(
      `\x1b[38;5;208m[VIP]\x1b[0m Adding deposit XP: ${depositAmount} for user ${userId}`,
    );

    const result = await this.processXp(userId, operatorId, "deposit", depositAmount);
    return result ?? null;
  }

  private async handleLevelUp(
    userId: string,
    oldLevelIdx: number,
    newLevelIdx: number,
    oldConfig: { rank: VipRank; level: VipLevel } | undefined,
    newConfig: { rank: VipRank; level: VipLevel } | undefined,
  ): Promise<void> {
    if (!newConfig) return;

    const type = oldConfig?.rank.id !== newConfig.rank.id ? "rank_up" : "level_up";
    await db.insert(vipRewardLogs).values({
      id: createId(),
      userId,
      type,
      amount: 0,
      metadata: {
        rankName: newConfig.rank.name,
        levelName: newConfig.level.levelName,
        oldLevel: oldLevelIdx,
        newLevel: newLevelIdx,
      },
    });

    console.log(
      `\x1b[38;5;208m[VIP]\x1b[0m ${userId} ${type}: ${oldConfig?.level.levelName || "Start"} -> ${newConfig.level.levelName}`,
    );

    // Explicitly update user table with new level to ensure persistence and cache consistency
    await repositories.user.update(userId, (user) => ({
      ...user,
      vipLevel: newLevelIdx,
    }));
  }

  // ==========================================
  // SPIN WHEEL
  // ==========================================

  async getReadySpin(
    userId: string,
    userTurnover: number,
    operatorId: string,
  ): Promise<{
    status: "active" | "waiting" | "lowLevel";
    prizes?: SpinPrize[];
    timeLeft?: { hours: number; minutes: number; seconds: number };
  }> {
    const ranks = await this.getRanksAsync(operatorId);
    if (ranks.length === 0) return { status: "lowLevel" };

    const status = this.calculateVipStatus(userTurnover, ranks);
    const currentRank = status.rank;

    // Check last spin time (24h cooldown) - using in-memory cache
    const lastSpin = this.getLastSpin(userId);
    if (lastSpin) {
      const now = new Date();
      const timeSince = now.getTime() - lastSpin.getTime();
      const twentyFourHours = 24 * 60 * 60 * 1000;

      if (timeSince < twentyFourHours) {
        const remaining = twentyFourHours - timeSince;
        const hours = Math.floor(remaining / (1000 * 60 * 60));
        const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((remaining % (1000 * 60)) / 1000);

        return { status: "waiting", timeLeft: { hours, minutes, seconds } };
      }
    }

    const maxAmount = currentRank.vipSpinMaxAmount || 10;
    const prizes: SpinPrize[] = [
      { id: "1", amount: Math.floor(maxAmount * 0.1), probability: 0.4 },
      { id: "2", amount: Math.floor(maxAmount * 0.2), probability: 0.3 },
      { id: "3", amount: Math.floor(maxAmount * 0.5), probability: 0.2 },
      { id: "4", amount: Math.floor(maxAmount * 0.8), probability: 0.08 },
      { id: "5", amount: maxAmount, probability: 0.02 },
    ].filter((p) => p.amount > 0);

    if (prizes.length === 0) {
      return { status: "lowLevel" };
    }

    return { status: "active", prizes };
  }

  async playSpin(
    userId: string,
    userTurnover: number,
    operatorId: string,
  ): Promise<{ rewardId: string; prize: SpinPrize } | null> {
    const readyCheck = await this.getReadySpin(userId, userTurnover, operatorId);
    if (readyCheck.status !== "active" || !readyCheck.prizes) {
      return null;
    }

    const prizes = readyCheck.prizes;
    const totalProbability = prizes.reduce((sum, p) => sum + p.probability, 0);
    let random = Math.random() * totalProbability;

    let selectedPrize: SpinPrize = prizes[0]!;
    for (const prize of prizes) {
      random -= prize.probability;
      if (random <= 0) {
        selectedPrize = prize;
        break;
      }
    }

    const [reward] = await db
      .insert(vipRewardLogs)
      .values({
        id: createId(),
        userId,
        type: "spin_win",
        amount: selectedPrize.amount,
        claimed: false,
        metadata: {
          levelName: "Spin Prize",
        },
      })
      .returning();

    if (!reward) {
      throwError(ErrorCodes.VIP_REWARD_CREATION_FAILED, "Failed to create reward");
    }
    return { rewardId: reward.id, prize: selectedPrize };
  }

  // ==========================================
  // CASHBACK PROCESSING
  // ==========================================

  async getUserCashbackHistory(userId: string): Promise<VipRewardLog[]> {
    return await db.query.vipRewardLogs.findMany({
      where: {
        AND: [{ userId }, { type: "weekly_cashback" }, { type: "monthly_cashback" }],
      },
      orderBy: (fields) => desc(fields.createdAt),
    });
  }

  // ==========================================
  // UNCLAIMED BONUSES
  // ==========================================

  async getUnclaimedBonuses(userId: string): Promise<VipRewardLog[]> {
    return await db.query.vipRewardLogs.findMany({
      where: {
        AND: [{ userId }, { claimed: false }],
      },
      orderBy: (fields) => desc(fields.createdAt),
    });
  }

  async claimBonus(userId: string, rewardId: string): Promise<{ amount: number } | null> {
    const reward = await db.query.vipRewardLogs.findFirst({
      where: {
        AND: [{ id: rewardId }, { userId }, { claimed: false }],
      },
    });

    if (!reward) return null;

    await db.update(vipRewardLogs).set({ claimed: true }).where(eq(vipRewardLogs.id, rewardId));

    return { amount: reward.amount };
  }

  async shutdown(): Promise<void> {
    if (this.activeTasks.size > 0) {
      console.log(
        `\x1b[38;5;208m[VIP]\x1b[0m Waiting for ${this.activeTasks.size} pending XP tasks...`,
      );
      await Promise.all(this.activeTasks);
    }
  }
}

// Export singleton
export const vipService = VipService.getInstance();

// Re-export types

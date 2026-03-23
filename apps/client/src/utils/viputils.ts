import type { VipLevel } from "@cashflow/core/db";

/**
 * Sorts VIP levels by XP ascending.
 * Useful ensuring levels are in correct order for calculation.
 */
function sortVipLevels(levels: VipLevel[]): VipLevel[] {
  return [...levels].sort((a, b) => a.xp - b.xp);
}

/**
 * Calculates current progress percentage towards the next level.
 * Logic: (CurrentXP - CurrentLevelXP) / (NextLevelXP - CurrentLevelXP) * 100
 * @returns number between 0 and 100.
 */
function getVipProgressPercent(
  currentXp: number,
  currentLevel: VipLevel | undefined,
  nextLevel: VipLevel | undefined,
): number {
  if (!currentLevel) return 0;
  if (!nextLevel) return 100; // Max level considered 100% complete or handle differently? usually 100.

  const xpInCurrentLevel = currentXp - currentLevel.xp;
  const xpNeededForNext = nextLevel.xp - currentLevel.xp;

  if (xpNeededForNext <= 0) return 100;

  const percent = (xpInCurrentLevel / xpNeededForNext) * 100;
  return Math.min(100, Math.max(0, percent));
}

/**
 * Calculates raw XP remaining until the next level.
 */
function getXpRemainingForNextLevel(currentXp: number, nextLevel: VipLevel | undefined): number {
  if (!nextLevel) return 0;
  return Math.max(0, nextLevel.xp - currentXp);
}

/**
 * Helper to derive comprehensive safe VIP status from minimal available data.
 * Useful if VipInfo is stale or partial, but we have the levels list and total XP.
 */
export function calculateDerivedVipStatus(totalXp: number, allLevels: VipLevel[]) {
  const sorted = sortVipLevels(allLevels);

  // Find level user is currently in (last level where xp >= level.xp)
  let currentLevelIndex = -1;
  for (let i = sorted.length - 1; i >= 0; i--) {
    if (totalXp >= sorted[i]!.xp) {
      currentLevelIndex = i;
      break;
    }
  }

  // Fallback to first level if XP is lower than min (shoudln't verify if min is 0)
  if (currentLevelIndex === -1 && sorted.length > 0) currentLevelIndex = 0;

  const currentLevel = sorted[currentLevelIndex];
  const nextLevel = sorted[currentLevelIndex + 1];

  const progress = getVipProgressPercent(totalXp, currentLevel, nextLevel);
  const remaining = getXpRemainingForNextLevel(totalXp, nextLevel);

  return {
    currentLevel,
    nextLevel,
    progressPercent: Math.floor(progress),
    xpToNext: remaining,
    isMaxLevel: !nextLevel,
  };
}

import { defineStore } from "pinia";
import { ref } from "vue";
import { apiClient } from "@/libs/orpc";
import { useTransactionStore } from "./transaction.store";

// =============================================================================
// SHARED TYPES
// =============================================================================

/**
 * Prize segment shape returned from the backend.
 * rewardAmount is in cents (100 = $1.00).
 */
export interface PrizeSegment {
  segmentId: string;
  label: string;
  rewardType: "cash" | "free_spins";
  rewardAmount: number;
  probability: number;
}

export type PrizeDayConfig = PrizeSegment[];

/**
 * Day config shape used by the LoginBonusConfig UI.
 * Values are in dollars (not cents).
 */
export interface DayConfig {
  id: number;
  name: string;
  subtitle: string;
  active: boolean;
  min: number;
  max: number;
  maxLimit: number;
  step: number;
}

// =============================================================================
// PLAYER-FACING TYPES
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

export interface PrizeConfig {
  available: boolean;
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

export interface PendingReward {
  id: string;
  dayNumber: number;
  rewardType: "cash" | "free_spins";
  rewardAmount: number;
  expiresAt: string | null;
  metadata: Record<string, unknown> | null;
}

// =============================================================================
// ADMIN TYPES
// =============================================================================

interface AdminConfigResponse {
  exists: boolean;
  config: {
    isEnabled: boolean;
    day1Config: PrizeDayConfig;
    day2Config: PrizeDayConfig;
    day3Config: PrizeDayConfig;
    day4Config: PrizeDayConfig;
    day5Config: PrizeDayConfig;
    lastValidatedAt: string | null;
    validationErrors: string[] | null;
  } | null;
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Default segment probabilities matching the backend default config.
 */
const SEGMENT_PROBABILITIES = [0.4, 0.3, 0.2, 0.07, 0.025, 0.005];

/**
 * Build 6 evenly-spaced prize segments between min and max (in cents).
 */
function buildSegments(
  minCents: number,
  maxCents: number,
  rewardType: "cash" | "free_spins",
): PrizeDayConfig {
  const range = maxCents - minCents;
  return SEGMENT_PROBABILITIES.map((prob, i) => {
    const amount = Math.round(minCents + (range * i) / (SEGMENT_PROBABILITIES.length - 1));
    const label =
      rewardType === "cash"
        ? `$${(amount / 100).toFixed(amount % 100 === 0 ? 0 : 2)} Cash`
        : `${amount} Free Spins`;
    return {
      segmentId: String(i + 1),
      label,
      rewardType,
      rewardAmount: amount,
      probability: prob,
    };
  });
}

/**
 * Extract min/max dollar values from a day's prize segments.
 */
function extractMinMax(segments: PrizeDayConfig): { min: number; max: number } {
  if (!segments || segments.length === 0) return { min: 0, max: 0 };
  const amounts = segments.map((s) => s.rewardAmount);
  return {
    min: Math.min(...amounts) / 100,
    max: Math.max(...amounts) / 100,
  };
}

const DAY_NAMES: readonly string[] = ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5"];
const DAY_SUBTITLES: Record<number, string> = {
  0: "Monday Start",
  4: "Grand Finale",
};

export const useBonusStore = defineStore("bonus", () => {
  // =============================================================================
  // ADMIN STATE
  // =============================================================================
  const isLoading = ref(false);
  const isSaving = ref(false);
  const error = ref<string | null>(null);
  const saveSuccess = ref(false);
  const isEnabled = ref(true);
  const validationErrors = ref<string[]>([]);

  // Day configuration used by the LoginBonusConfig UI (values in dollars)
  const days = ref<DayConfig[]>([
    {
      id: 1,
      name: "Day 1",
      subtitle: "Monday Start",
      active: true,
      min: 0,
      max: 0,
      maxLimit: 100,
      step: 1,
    },
    {
      id: 2,
      name: "Day 2",
      subtitle: "",
      active: true,
      min: 0,
      max: 0,
      maxLimit: 100,
      step: 1,
    },
    {
      id: 3,
      name: "Day 3",
      subtitle: "",
      active: true,
      min: 0,
      max: 0,
      maxLimit: 150,
      step: 1,
    },
    {
      id: 4,
      name: "Day 4",
      subtitle: "",
      active: true,
      min: 0,
      max: 0,
      maxLimit: 200,
      step: 1,
    },
    {
      id: 5,
      name: "Day 5",
      subtitle: "Grand Finale",
      active: true,
      min: 0,
      max: 0,
      maxLimit: 300,
      step: 1,
    },
  ]);

  const rewardType = ref<"cash" | "free_spins">("cash");

  // =============================================================================
  // PLAYER STATE
  // =============================================================================
  const streakStatus = ref<StreakStatus | null>(null);
  const currentPrizeConfig = ref<PrizeConfig | null>(null);
  const spinResult = ref<SpinResult | null>(null);
  const pendingRewards = ref<PendingReward[]>([]);
  const isSpinning = ref(false);
  const isClaiming = ref(false);
  const isPlayerLoading = ref(false);
  const playerError = ref<string | null>(null);

  /**
   * Load the admin bonus config from the backend and populate the days array.
   */
  async function fetchConfig() {
    isLoading.value = true;
    error.value = null;
    saveSuccess.value = false;

    try {
      const response =
        (await apiClient.operators.getAdminConfig()) as unknown as AdminConfigResponse;

      if (response?.exists && response.config) {
        const cfg = response.config;
        isEnabled.value = cfg.isEnabled;
        validationErrors.value = cfg.validationErrors ?? [];

        const configs: PrizeDayConfig[] = [
          cfg.day1Config,
          cfg.day2Config,
          cfg.day3Config,
          cfg.day4Config,
          cfg.day5Config,
        ];

        days.value = configs.map((segments, i) => {
          const { min, max } = extractMinMax(segments);
          const hasSegments = segments && segments.length > 0;
          // Determine reward type from the first segment
          const firstSeg = segments?.[0];
          const segRewardType = firstSeg ? firstSeg.rewardType : "cash";
          if (i === 0 && hasSegments) rewardType.value = segRewardType;

          const maxLimit = Math.ceil(max * 2) || 100;

          return {
            id: i + 1,
            name: DAY_NAMES[i] ?? `Day ${i + 1}`,
            subtitle: DAY_SUBTITLES[i] ?? "",
            active: hasSegments && max > 0,
            min,
            max,
            maxLimit,
            step: 1,
          };
        });
      }
    } catch (err) {
      console.error("[BonusStore] Failed to fetch config:", err);
      error.value = "Failed to load bonus configuration";
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * Save the current days configuration to the backend.
   * Converts dollar values to cents and builds prize segments.
   */
  async function saveConfig() {
    isSaving.value = true;
    error.value = null;
    saveSuccess.value = false;

    try {
      const type = rewardType.value;

      const dayConfigs = days.value.map((day) => {
        if (!day.active) return [] as PrizeDayConfig;
        const minCents = Math.round(day.min * 100);
        const maxCents = Math.round(day.max * 100);
        return buildSegments(minCents, maxCents, type);
      });

      const payload: Record<string, unknown> = {
        isEnabled: isEnabled.value,
      };

      // Only include day configs that have segments
      for (let i = 0; i < 5; i++) {
        const key = `day${i + 1}Config`;
        const dayCfg = dayConfigs[i];
        if (dayCfg && dayCfg.length > 0) {
          payload[key] = dayCfg;
        }
      }

      const result = (await apiClient.operators.updateAdminConfig(payload)) as {
        success: boolean;
        errors: string[];
      };

      if (result.success) {
        saveSuccess.value = true;
        validationErrors.value = [];
      } else {
        error.value = result.errors?.join(", ") ?? "Unknown error";
        validationErrors.value = result.errors ?? [];
      }
    } catch (err) {
      console.error("[BonusStore] Failed to save config:", err);
      error.value = "Failed to save bonus configuration";
    } finally {
      isSaving.value = false;
    }
  }

  // =============================================================================
  // PLAYER ACTIONS
  // =============================================================================

  /**
   * Fetch the current user's streak status from the backend.
   */
  async function fetchStreakStatus() {
    isPlayerLoading.value = true;
    playerError.value = null;

    try {
      const response = (await apiClient.bonus.getStatus()) as unknown as StreakStatus;
      streakStatus.value = response;
    } catch (err) {
      console.error("[BonusStore] Failed to fetch streak status:", err);
      playerError.value = "Failed to load streak status";
    } finally {
      isPlayerLoading.value = false;
    }
  }

  /**
   * Fetch the prize configuration for the user's current day.
   */
  async function fetchPrizeConfig() {
    isPlayerLoading.value = true;
    playerError.value = null;

    try {
      const response = (await apiClient.bonus.getPrize()) as unknown as PrizeConfig;
      currentPrizeConfig.value = response;
    } catch (err) {
      console.error("[BonusStore] Failed to fetch prize config:", err);
      playerError.value = "Failed to load prize configuration";
    } finally {
      isPlayerLoading.value = false;
    }
  }

  /**
   * Spin the prize wheel / trigger daily bonus.
   * The backend determines the prize based on weighted probabilities.
   */
  async function spinPrize() {
    isSpinning.value = true;
    playerError.value = null;
    spinResult.value = null;

    try {
      const response = (await apiClient.bonus.spin()) as unknown as SpinResult;
      spinResult.value = response;

      if (response.success) {
        // Refresh streak status to update canSpin / currentDay
        await fetchStreakStatus();
      }
    } catch (err) {
      console.error("[BonusStore] Failed to spin prize:", err);
      playerError.value = "Failed to claim daily bonus";
    } finally {
      isSpinning.value = false;
    }
  }

  /**
   * Fetch pending (unclaimed) rewards for the current user.
   */
  async function fetchPendingRewards() {
    isPlayerLoading.value = true;
    playerError.value = null;

    try {
      const response = (await apiClient.bonus.getPending()) as unknown as {
        rewards: PendingReward[];
      };
      pendingRewards.value = response.rewards ?? [];
    } catch (err) {
      console.error("[BonusStore] Failed to fetch pending rewards:", err);
      playerError.value = "Failed to load pending rewards";
    } finally {
      isPlayerLoading.value = false;
    }
  }

  /**
   * Claim a specific pending reward.
   */
  async function claimReward(rewardId: string) {
    isClaiming.value = true;
    playerError.value = null;

    try {
      const response = (await apiClient.bonus.claimReward({
        rewardId,
      })) as unknown as {
        success: boolean;
        message?: string;
        claimed?: {
          rewardType: string;
          rewardAmount: number;
          appliedTo: string;
        };
      };

      if (response.success) {
        // Remove the claimed reward from pending list
        pendingRewards.value = pendingRewards.value.filter((r) => r.id !== rewardId);

        // Refresh player balance to show the added credits
        const transactionStore = useTransactionStore();
        await transactionStore.dispatchGetBalance();
      } else {
        playerError.value = response.message ?? "Failed to claim reward";
      }

      return response;
    } catch (err) {
      console.error("[BonusStore] Failed to claim reward:", err);
      playerError.value = "Failed to claim reward";
      return null;
    } finally {
      isClaiming.value = false;
    }
  }

  /**
   * Clear the current spin result (for replay).
   */
  function resetSpinResult() {
    spinResult.value = null;
  }

  /**
   * Load all player-facing bonus data at once.
   */
  async function fetchPlayerData() {
    isPlayerLoading.value = true;
    playerError.value = null;

    try {
      await Promise.all([fetchStreakStatus(), fetchPrizeConfig(), fetchPendingRewards()]);
    } catch (err) {
      console.error("[BonusStore] Failed to fetch player data:", err);
      playerError.value = "Failed to load bonus data";
    } finally {
      isPlayerLoading.value = false;
    }
  }

  return {
    // Admin state
    days,
    isEnabled,
    rewardType,
    isLoading,
    isSaving,
    error,
    saveSuccess,
    validationErrors,
    // Admin actions
    fetchConfig,
    saveConfig,
    // Player state
    streakStatus,
    currentPrizeConfig,
    spinResult,
    pendingRewards,
    isSpinning,
    isClaiming,
    isPlayerLoading,
    playerError,
    // Player actions
    fetchStreakStatus,
    fetchPrizeConfig,
    spinPrize,
    fetchPendingRewards,
    claimReward,
    resetSpinResult,
    fetchPlayerData,
  };
});

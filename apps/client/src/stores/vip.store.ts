import type { VipInfo, VipLevel } from "@cashflow/core/db";
import type { XpIncreasePayload } from "@cashflow/core/events/types";
import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { useEventManager } from "@/composables/useEventManager";
import { calculateDerivedVipStatus } from "../utils/viputils";

/*currentXpLevel: 10 increasePercent: 0.29 levelUp: false levelUpBonus: 0 newLevel: 9 newXp: 6913 oldLevel: 9oldXp: 6893 percentToNextLevel: 95.65 rankUp: false rankUpBonus: 0 type: "XP_INCREASE" xpEarned: 20*/

import { apiClient } from "@/libs/orpc";
import type { RewardsData } from "../types/rewards";
import { useModalsStore } from "./modal.store";

export const useVipStore = defineStore(
  "vip",
  () => {
    const success = ref(false);
    const errMessage = ref("");
    const totalXp = ref(0);
    const vipInfo = ref<VipInfo | null>(null);
    const vipLevels = ref<Array<VipLevel>>([]);

    // Rewards data (from reward.store.ts merged into vip.store)
    const rewardsData = ref<RewardsData | null>(null);
    const isRewardsLoading = ref(false);
    const isSheetOpen = ref(false);
    const toastMessage = ref<string | null>(null);

    // Lucky Reels state
    type LuckyReelsStatus = {
      hasEligibleSpin: boolean;
      currentProgress: number;
      eligibleClaimId: string | null;
      isBlocked: boolean;
      config: {
        progressTotal: number;
        reelPercentages: number[];
        infoSteps: unknown[];
      };
    };

    type SpinResult = {
      claimId: string;
      selectedDepositIndex: number;
      selectedDepositAmount: number;
      percentage: number;
      amountWon: number;
      newBalance: number;
    };

    const luckyReelsStatus = ref<LuckyReelsStatus | null>(null);
    const isSpinning = ref(false);
    const spinResult = ref<SpinResult | null>(null);

    // Phone verification state
    const phoneVerificationLoading = ref(false);
    const phoneVerificationError = ref<string | null>(null);
    const isPhoneVerified = ref(false);

    const openSheet = () => {
      isSheetOpen.value = true;
    };
    const closeSheet = () => {
      isSheetOpen.value = false;
    };

    const showToast = (msg: string) => {
      toastMessage.value = msg;
      setTimeout(() => {
        if (toastMessage.value === msg) toastMessage.value = null;
      }, 2500);
    };
    const getTotalXp = computed(() => totalXp.value || 0);
    const getSuccess = computed(() => success.value);
    const getErrMessage = computed(() => errMessage.value);
    const getVipInfo = computed(() => vipInfo.value);
    const getVipLevels = computed(() => vipLevels.value);

    const eventManager = useEventManager();
    const LISTENER_ID = "vip-store";

    function registerListeners() {
      // B. Register Events (Pattern: Event Name, Handler, Target)
      eventManager.on("xp.increase", handleXpIncrease, LISTENER_ID);
    }

    // Actions
    const setSuccess = (isSuccess: boolean) => {
      success.value = isSuccess;
    };

    const setErrorMessage = (message: string) => {
      errMessage.value = message;
    };

    const setVipInfo = (info: VipInfo) => {
      vipInfo.value = info;
      totalXp.value = (info?.betExp ?? 0) + (info?.depositExp ?? 0);
    };

    const setVipLevels = (levels: Array<VipLevel>) => {
      vipLevels.value = levels;
    };

    const updateXp = (newTotalXp: number) => {
      totalXp.value = newTotalXp;

      if (vipInfo.value) {
        // Create new vipInfo object to trigger reactivity
        const status = vipLevels.value.length
          ? calculateDerivedVipStatus(newTotalXp, vipLevels.value)
          : null;

        vipInfo.value = {
          ...vipInfo.value,
          betExp: newTotalXp,
          xp: newTotalXp,
          progressPercent: status?.progressPercent ?? vipInfo.value.progressPercent,
        };
      }
    };

    const updateLevel = (newLevel: number) => {
      if (vipInfo.value) {
        if (vipInfo.value.level < newLevel) {
          eventManager.emit("level.increase", {
            oldLevel: vipInfo.value.level,
            newLevel,
          });
        }
        vipInfo.value.level = newLevel;
      }
    };

    const updateProgress = (data: { newXp: number; newLevel: number }) => {
      updateXp(data.newXp);
      updateLevel(data.newLevel);
      // Emit event for UI components (animations, floating text)
      eventManager.emit("xp.increase", data);
    };

    function handleXpIncrease(_value: XpIncreasePayload) {
      updateXp(_value.newXp);
      updateLevel(_value.newLevel);
    }

    async function dispatchVipInfo() {
      setSuccess(false);
      try {
        const response = await apiClient.vip.getMyVipInfo({});
        if (response.vipInfo && response.rewardsDashboard) {
          setSuccess(true);
          setVipInfo(response.vipInfo as unknown as VipInfo);
          rewardsData.value = response.rewardsDashboard;
        } else {
          setSuccess(false);
          setErrorMessage("VIP info not available");
        }
      } catch (error: any) {
        console.error("Failed to fetch VIP info:", error);
        setSuccess(false);
        setErrorMessage(handleException(error?.code));
      }
    }

    async function dispatchVipLevels() {
      setSuccess(false);
      try {
        const response = await apiClient.vip.getLevels({});
        if (response.data) {
          setSuccess(true);
          setVipLevels(response.data as unknown as Array<VipLevel>);
        }
      } catch (error: any) {
        console.error("Failed to fetch VIP levels:", error);
        setErrorMessage(handleException(error?.code));
      }
    }

    /**
     * Get the percent of current level progress using vipInfo from this store
     * Returns [percentComplete, currentXp, xpForNextLevel] or undefined if data unavailable
     */
    function getPercentOfCurrentLevel(): [number, number, number] | undefined {
      if (!vipLevels.value.length) return undefined;

      const currentXpVal = totalXp.value;
      const status = calculateDerivedVipStatus(currentXpVal, vipLevels.value);

      const nextLevelXp = status.nextLevel ? status.nextLevel.xp : 0;

      return [status.progressPercent, currentXpVal, nextLevelXp];
    }

    async function sendPhoneVerification(
      phone: string,
    ): Promise<{ success: boolean; message: string }> {
      phoneVerificationLoading.value = true;
      phoneVerificationError.value = null;

      try {
        const response = await apiClient.users.phone.sendCode({ phone });
        return { success: true, message: response.message };
      } catch (error: any) {
        const message = error?.message || "Failed to send verification code";
        phoneVerificationError.value = message;
        return { success: false, message };
      } finally {
        phoneVerificationLoading.value = false;
      }
    }

    async function verifyPhoneCode(code: string): Promise<{ success: boolean; message: string }> {
      phoneVerificationLoading.value = true;
      phoneVerificationError.value = null;

      try {
        const response = await apiClient.users.phone.verify({ code });
        isPhoneVerified.value = response.phoneVerified;
        const authStore = useAuthStore();
        // authStore.updateUser('phoneVerified', true)
        await authStore.refreshUserData();

        return { success: true, message: response.message };
      } catch (error: any) {
        const message = error?.message || "Failed to verify code";
        phoneVerificationError.value = message;
        return { success: false, message };
      } finally {
        phoneVerificationLoading.value = false;
      }
    }

    function setPhoneVerified(verified: boolean) {
      isPhoneVerified.value = verified;
    }

    // Lucky Reels actions
    async function fetchLuckyReelsStatus() {
      try {
        const response = await apiClient.bonus.getLuckyReelsStatus({});
        luckyReelsStatus.value = response as LuckyReelsStatus;
      } catch (error) {
        console.error("Failed to fetch Lucky Reels status:", error);
      }
    }

    async function spinLuckyReels(claimId: string) {
      isSpinning.value = true;
      try {
        const result = await apiClient.bonus.spinLuckyReels({ claimId });
        spinResult.value = result as SpinResult;
      } catch (error) {
        console.error("Lucky Reels spin failed:", error);
        throw error;
      } finally {
        isSpinning.value = false;
      }
    }

    function openLuckyReelsModal() {
      const modalsStore = useModalsStore();
      modalsStore.open("luckyReels");
    }

    function closeLuckyReelsModal() {
      const modalsStore = useModalsStore();
      modalsStore.close();
    }

    function clearSpinResult() {
      spinResult.value = null;
    }

    // Daily Wheel types
    type PrizeTier = "common" | "rare" | "epic" | "legendary";

    type WheelSegment = {
      id: string;
      label: string;
      amount: number;
      tier: PrizeTier;
      probability: number;
    };

    type DailyWheelConfig = {
      segments: WheelSegment[];
      vipMultipliers: Record<string, number>;
      minVipLevel: number;
    };

    type DailyWheelStatus = {
      canSpin: boolean;
      timeUntilNextSpin: number; // milliseconds
      lastSpinAt: string | null; // ISO timestamp
      spinsRemaining: number;
      vipLevel: number;
    };

    type SpinWheelResult = {
      segmentId: string;
      label: string;
      amount: number;
      tier: PrizeTier;
      newBalance: number;
      vipMultiplier: number;
    };

    type DailyWheelHistoryEntry = {
      id: string;
      segmentId: string;
      label: string;
      amount: number;
      tier: PrizeTier;
      vipMultiplier: number;
      createdAt: string;
    };

    // Daily Wheel state
    const dailyWheelStatus = ref<DailyWheelStatus | null>(null);
    const dailyWheelConfig = ref<DailyWheelConfig | null>(null);
    const dailyWheelHistory = ref<DailyWheelHistoryEntry[]>([]);
    const isDailyWheelSpinning = ref(false);
    const dailyWheelResult = ref<SpinWheelResult | null>(null);

    // Daily Wheel actions
    async function fetchDailyWheelStatus() {
      try {
        const response = await apiClient.bonus.getDailyWheelStatus({});
        dailyWheelStatus.value = response as unknown as DailyWheelStatus;
      } catch (error) {
        console.error("Failed to fetch Daily Wheel status:", error);
      }
    }

    async function fetchDailyWheelConfig() {
      try {
        const response = await apiClient.bonus.getDailyWheelConfig({});
        dailyWheelConfig.value = response as unknown as DailyWheelConfig;
      } catch (error) {
        console.error("Failed to fetch Daily Wheel config:", error);
      }
    }

    async function spinDailyWheel(): Promise<SpinWheelResult> {
      isDailyWheelSpinning.value = true;
      try {
        const result = await apiClient.bonus.spinDailyWheel({});
        dailyWheelResult.value = result as unknown as SpinWheelResult;
        // Refresh status after spin
        await fetchDailyWheelStatus();
        return dailyWheelResult.value;
      } catch (error) {
        console.error("Daily Wheel spin failed:", error);
        throw error;
      } finally {
        isDailyWheelSpinning.value = false;
      }
    }

    async function fetchDailyWheelHistory(limit = 10) {
      try {
        const response = await apiClient.bonus.getDailyWheelHistory({ limit });
        dailyWheelHistory.value = response.spins.map((s) => ({
          id: s.id,
          segmentId: s.prize.id || "",
          label: s.prize.label,
          amount: s.prize.amount,
          tier: s.prize.tier as PrizeTier,
          vipMultiplier: 1,
          createdAt: s.spunAt.toISOString(),
        }));
      } catch (error) {
        console.error("Failed to fetch Daily Wheel history:", error);
      }
    }

    function clearDailyWheelResult() {
      dailyWheelResult.value = null;
    }

    // Format time until next spin as readable string
    function getTimeUntilNextSpin(): string {
      if (!dailyWheelStatus.value) return "";
      const ms = dailyWheelStatus.value.timeUntilNextSpin;
      if (ms <= 0) return "Ready!";

      const hours = Math.floor(ms / (1000 * 60 * 60));
      const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((ms % (1000 * 60)) / 1000);

      if (hours > 0) {
        return `${hours}h ${minutes}m`;
      }
      if (minutes > 0) {
        return `${minutes}m ${seconds}s`;
      }
      return `${seconds}s`;
    }

    return {
      // State
      vipInfo,
      vipLevels,
      totalXp,
      rewardsData,
      isRewardsLoading,
      isSheetOpen,
      toastMessage,

      // Lucky Reels state
      luckyReelsStatus,
      isSpinning,
      spinResult,

      // Phone verification state
      phoneVerificationLoading,
      phoneVerificationError,
      isPhoneVerified,

      // Computed
      getPercentOfCurrentLevel,
      getTotalXp,
      getVipInfo,
      getVipLevels,
      getSuccess,
      getErrMessage,

      // Actions
      updateXp,
      updateProgress,
      setVipInfo,
      setVipLevels,
      dispatchVipInfo,
      dispatchVipLevels,
      openSheet,
      closeSheet,
      showToast,
      registerListeners,

      // Lucky Reels actions
      fetchLuckyReelsStatus,
      spinLuckyReels,
      openLuckyReelsModal,
      closeLuckyReelsModal,
      clearSpinResult,

      // Phone verification actions
      sendPhoneVerification,
      verifyPhoneCode,
      setPhoneVerified,

      // Daily Wheel state
      dailyWheelStatus,
      dailyWheelConfig,
      dailyWheelHistory,
      isDailyWheelSpinning,
      dailyWheelResult,

      // Daily Wheel actions
      fetchDailyWheelStatus,
      fetchDailyWheelConfig,
      spinDailyWheel,
      fetchDailyWheelHistory,
      clearDailyWheelResult,
      getTimeUntilNextSpin,
    };
  },
  {
    persist: false,
  },
);

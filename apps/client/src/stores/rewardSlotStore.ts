import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { apiClient } from "@/libs/orpc";

export interface RewardSlotResult {
  claimId: string;
  target: string;
  multiplier: string;
  payout: number;
  deposits: string[];
  newBalance: number;
}

export const useRewardSlotStore = defineStore(
  "rewardSlot",
  () => {
    const isSpinning = ref(false);
    const result = ref<RewardSlotResult | null>(null);
    const deposits = ref<string[]>([]);
    const eligibleClaimId = ref<string | null>(null);
    const isBlocked = ref(false);

    const hasEligibleSpin = computed(() => !!eligibleClaimId.value && !result.value);
    const canSpin = computed(() => hasEligibleSpin.value && !isSpinning.value);

    async function fetchStatus() {
      try {
        const response = await apiClient.bonus.getLuckyReelsStatus({});

        if (response.hasEligibleSpin && response.eligibleClaimId) {
          eligibleClaimId.value = response.eligibleClaimId;
          isBlocked.value = response.isBlocked;

          return {
            hasEligibleSpin: response.hasEligibleSpin,
            isBlocked: response.isBlocked,
            eligibleClaimId: response.eligibleClaimId,
          };
        }

        return null;
      } catch (error: any) {
        console.error("Failed to fetch Reward Slot status:", error);
        return null;
      }
    }

    async function triggerSpin() {
      if (!eligibleClaimId.value) {
        throw new Error("No eligible spin available");
      }

      isSpinning.value = true;
      result.value = null;

      try {
        const response = await apiClient.bonus.spinLuckyReels({
          claimId: eligibleClaimId.value,
        });

        const depositAmount = response.selectedDepositAmount / 100;
        const payout = response.amountWon / 100;
        const depositList = generateDepositList(depositAmount, response.selectedDepositIndex);

        result.value = {
          claimId: response.claimId,
          target: `$${depositAmount.toFixed(2)}`,
          multiplier: `${response.percentage}%`,
          payout: payout,
          deposits: depositList,
          newBalance: response.newBalance,
        };

        deposits.value = depositList;

        return result.value;
      } catch (error: any) {
        console.error("Failed to trigger spin:", error);
        isSpinning.value = false;
        throw error;
      }
    }

    function completeSpin() {
      isSpinning.value = false;
    }

    function clearResult() {
      result.value = null;
      eligibleClaimId.value = null;
      deposits.value = [];
    }

    function setEligibleClaimId(claimId: string) {
      eligibleClaimId.value = claimId;
    }

    function generateDepositList(winningAmount: number, winningIndex: number): string[] {
      const variations = [0.5, 0.8, 1.0, 1.2, 1.5];
      const variation = variations[winningIndex - 1];
      const baseAmount = variation ? winningAmount / variation : winningAmount;

      return variations.map((mult) => {
        const amount = baseAmount * mult;
        return `$${amount.toFixed(2)}`;
      });
    }

    return {
      isSpinning,
      result,
      deposits,
      eligibleClaimId,
      isBlocked,
      hasEligibleSpin,
      canSpin,
      fetchStatus,
      triggerSpin,
      completeSpin,
      clearResult,
      setEligibleClaimId,
    };
  },
  {
    persist: false,
  },
);

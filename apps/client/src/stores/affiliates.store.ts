import { defineStore } from "pinia";
import { ref } from "vue";
import { useEventManager } from "@/composables/useEventManager";
import { apiClient } from "@/libs/orpc";
import type {
  AffiliateDashboard,
  AffiliateLifetimeStats,
  AffiliateWithdrawal,
  AgentHierarchy,
  AgentTreeNode,
  ReferredUser,
} from "@/types/interfaces";

// Types
export type WithdrawalMethod = "bank_transfer" | "crypto" | "cashapp" | "internal_balance";
export type WithdrawalStatus = "pending" | "processing" | "completed" | "rejected" | "cancelled";

export const useAffiliatesStore = defineStore("affiliates", () => {
  const eventManager = useEventManager();

  // State
  const dashboard = ref<AffiliateDashboard | null>(null);
  const referredUsers = ref<ReferredUser[] | null>(null);
  const withdrawals = ref<AffiliateWithdrawal[] | null>(null);
  const withdrawalPagination = ref<{
    page: number;
    limit: number;
    total: number;
  } | null>(null);
  const hierarchy = ref<AgentHierarchy | null>(null);
  const lifetimeStats = ref<AffiliateLifetimeStats | null>(null);
  const agentTree = ref<AgentTreeNode[] | null>(null);
  const loading = ref<boolean>(false);
  const error = ref<string | null>(null);
  const commissionLog = ref<any[]>([]);
  const referralLog = ref<any[]>([]);
  const referralCodes = ref<any[]>([]);

  // Computed
  const rewardStatus = computed(() => dashboard.value);
  const isLoading = computed(() => loading.value);
  const shareLink = computed(() => {
    const code = dashboard.value?.referralCode;
    return code ? `https://betthrob.com/?r=p-${code}` : "";
  });

  // =========================================================================
  // Actions
  // =========================================================================

  function setLoading(status: boolean) {
    loading.value = status;
  }

  function setError(message: string | null) {
    error.value = message;
  }

  // Get affiliate dashboard data and referred users
  async function getAffiliateData() {
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.affiliates.getData({});
      dashboard.value = response.data || null;
      referredUsers.value = response.referred || null;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load affiliate data";
      setError(message);
      eventManager.emit("notification:show", {
        type: "error",
        message,
      });
    } finally {
      setLoading(false);
    }
  }

  // Update affiliate referral code
  async function updateReferralCode(code: string) {
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.affiliates.updateCode({ code });
      dashboard.value = response.data || null;
      eventManager.emit("notification:show", {
        type: "success",
        message: "You have successfully updated your affiliate code.",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update affiliate code";
      setError(message);
      eventManager.emit("notification:show", {
        type: "error",
        message,
      });
    } finally {
      setLoading(false);
    }
  }

  // Claim a referral code (link to parent agent)
  async function claimReferralCode(code: string) {
    setLoading(true);
    setError(null);

    try {
      await apiClient.affiliates.claimCode({ code });
      eventManager.emit("notification:show", {
        type: "success",
        message: "You have successfully claimed a affiliate code.",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to claim affiliate code";
      setError(message);
      eventManager.emit("notification:show", {
        type: "error",
        message,
      });
    } finally {
      setLoading(false);
    }
  }

  // Claim affiliate earnings (request withdrawal)
  async function claimEarnings(amountCents: number, method: string, destination: string) {
    setLoading(true);
    setError(null);

    try {
      await apiClient.affiliates.claimEarnings({
        amountCents,
        method: method as WithdrawalMethod,
        destination,
      });
      eventManager.emit("notification:show", {
        type: "success",
        message: "You have successfully claimed your affiliate earnings.",
      });
      // Refresh dashboard to update balances
      await getAffiliateData();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to claim affiliate earnings";
      setError(message);
      eventManager.emit("notification:show", {
        type: "error",
        message,
      });
    } finally {
      setLoading(false);
    }
  }

  // Get withdrawal history
  async function getWithdrawals(page = 1, limit = 50, status?: string) {
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.affiliates.withdrawals({
        page,
        limit,
        status: status as WithdrawalStatus | undefined,
      });

      withdrawals.value = response.data;
      withdrawalPagination.value = response.pagination;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load withdrawals";
      setError(message);
      eventManager.emit("notification:show", {
        type: "error",
        message,
      });
    } finally {
      setLoading(false);
    }
  }

  // Request withdrawal
  async function requestWithdrawal(amountCents: number, method: string, destination: string) {
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.affiliates.requestWithdrawal({
        amountCents,
        method: method as WithdrawalMethod,
        destination,
      });
      eventManager.emit("notification:show", {
        type: "success",
        message: "Withdrawal request submitted successfully",
      });
      return response.withdrawalId;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to request withdrawal";
      setError(message);
      eventManager.emit("notification:show", {
        type: "error",
        message,
      });
      throw err;
    } finally {
      setLoading(false);
    }
  }

  // Cancel withdrawal
  async function cancelWithdrawal(withdrawalId: string) {
    setLoading(true);
    setError(null);

    try {
      await apiClient.affiliates.cancelWithdrawal({ withdrawalId });

      eventManager.emit("notification:show", {
        type: "success",
        message: "Withdrawal cancelled successfully",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to cancel withdrawal";
      setError(message);
      eventManager.emit("notification:show", {
        type: "error",
        message,
      });
      throw err;
    } finally {
      setLoading(false);
    }
  }

  // Get agent hierarchy
  async function getAgentHierarchy() {
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.affiliates.agentTree({});
      hierarchy.value = response.hierarchy;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load agent hierarchy";
      setError(message);
      eventManager.emit("notification:show", {
        type: "error",
        message,
      });
    } finally {
      setLoading(false);
    }
  }

  // Get lifetime stats
  async function getLifetimeStats() {
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.affiliates.lifetimeStats({});
      lifetimeStats.value = response;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load lifetime stats";
      setError(message);
      eventManager.emit("notification:show", {
        type: "error",
        message,
      });
    } finally {
      setLoading(false);
    }
  }

  // Get agent tree (downline)
  async function getAgentTree() {
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.affiliates.agentTree({});
      hierarchy.value = response.hierarchy;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load agent tree";
      setError(message);
      eventManager.emit("notification:show", {
        type: "error",
        message,
      });
    } finally {
      setLoading(false);
    }
  }

  // Placeholder actions for logs (TODO: implement in API)
  async function loadRewardStatus() {
    return getAffiliateData();
  }

  async function loadCommissionLog(page = 1, limit = 10) {
    console.log("loadCommissionLog", page, limit);
    // Placeholder
    commissionLog.value = [];
  }

  async function loadReferralLog(page = 1, limit = 10) {
    console.log("loadReferralLog", page, limit);
    // Placeholder
    referralLog.value = referredUsers.value || [];
  }

  async function loadReferralCodes() {
    console.log("loadReferralCodes");
    // Placeholder
    referralCodes.value = [];
  }

  async function createReferralCode(name: string) {
    console.log("createReferralCode", name);
    // Placeholder - would call API
    return { success: true };
  }

  async function convertReward(amount: number) {
    console.log("convertReward", amount);
    return { success: true };
  }

  async function convertCommision(amount: number) {
    console.log("convertCommision", amount);
    return { success: true };
  }

  return {
    // State
    dashboard,
    referredUsers,
    withdrawals,
    withdrawalPagination,
    hierarchy,
    lifetimeStats,
    agentTree,
    loading,
    error,
    commissionLog,
    referralLog,
    referralCodes,
    rewardStatus,
    rewardData: rewardStatus,
    referralStatus: rewardStatus,
    shareLink,
    isLoading,

    // Actions
    setLoading,
    setError,
    getAffiliateData,
    updateReferralCode,
    claimReferralCode,
    claimEarnings,
    getWithdrawals,
    requestWithdrawal,
    cancelWithdrawal,
    getAgentHierarchy,
    getLifetimeStats,
    getAgentTree,
    loadData: getAffiliateData,
    loadRewardStatus,
    loadReferralStatus: loadRewardStatus,
    loadCommissionLog,
    loadReferralLog,
    loadReferralCodes,
    createReferralCode,
    convertReward,
    convertCommision,
  };
});

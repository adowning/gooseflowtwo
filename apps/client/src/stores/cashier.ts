import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { apiClient } from "@/libs/orpc";

// --- Types ---

export interface CashierPlayer {
  id: string;
  name: string | null;
  username: string;
  avatar: string | null;
  balance: number;
  deposits: number;
  withdrawals: number;
  status: string;
}

export interface CashierBundle {
  id: string;
  name: string;
  desc: string;
  price: number;
  bonus: number;
  image: string | null;
  bestValue: boolean;
}

export interface OperatorInfo {
  id: string;
  name: string;
  currentBankCreditBalance: number;
  currentPlayerLiabilityCredits: number;
  [key: string]: any;
}

export interface DepositResult {
  success: boolean;
  depositId: string;
  totalCreditsReceived: number;
  bonusReceived: number;
  newBalance: number;
}

// --- Store ---

export const useCashierStore = defineStore("cashier", () => {
  // Navigation state
  const currentStep = ref("identify");
  const history = ref<string[]>(["identify"]);

  // Data state
  const players = ref<CashierPlayer[]>([]);
  const bundles = ref<CashierBundle[]>([]);
  const operatorInfo = ref<OperatorInfo | null>(null);

  // Selection state
  const selectedPlayer = ref<CashierPlayer | null>(null);
  const selectedBundle = ref<CashierBundle | null>(null);
  const paymentMethod = ref<"cash" | "card">("cash");

  // Transaction state
  const amountTendered = ref(0);
  const changeDue = ref(0);
  const lastTransaction = ref<DepositResult | null>(null);
  const isProcessing = ref(false);
  const error = ref<string | null>(null);

  // Computed
  const operatorBalance = computed(() => operatorInfo.value?.currentBankCreditBalance ?? 0);
  const cashierName = computed(() => operatorInfo.value?.name ?? "Unknown");

  // --- Actions ---

  function navigateTo(step: string) {
    history.value.push(step);
    currentStep.value = step;
  }

  function goBack() {
    if (history.value.length > 1) {
      history.value.pop();
      currentStep.value = history.value[history.value.length - 1]!;
    }
  }

  function reset() {
    selectedPlayer.value = null;
    selectedBundle.value = null;
    paymentMethod.value = "cash";
    amountTendered.value = 0;
    changeDue.value = 0;
    lastTransaction.value = null;
    error.value = null;
    history.value = ["identify"];
    currentStep.value = "identify";
  }

  // --- API Actions ---

  async function fetchPlayers() {
    try {
      error.value = null;
      const response = await apiClient.cashier.getPlayers();

      players.value = response.data.map((p: any) => ({
        ...p,
        status: (p.status as CashierPlayer["status"]) || "active",
      }));
      return players.value;
    } catch (err) {
      console.error("Failed to fetch players:", err);
      error.value = "Failed to load players";
      throw err;
    }
  }

  async function searchPlayers(query: string) {
    try {
      error.value = null;
      if (!query.trim()) {
        return fetchPlayers();
      }
      const response = await apiClient.cashier.searchPlayers({ query });
      players.value = response.data.map((p: any) => ({
        ...p,
        status: (p.status as CashierPlayer["status"]) || "active",
      }));
      return players.value;
    } catch (err) {
      console.error("Failed to search players:", err);
      error.value = "Failed to search players";
      throw err;
    }
  }

  async function fetchBundles() {
    try {
      error.value = null;
      const response = await apiClient.cashier.getBundles();
      bundles.value = response.data;
      return response.data;
    } catch (err) {
      console.error("Failed to fetch bundles:", err);
      error.value = "Failed to load bundles";
      throw err;
    }
  }

  async function fetchOperatorInfo() {
    try {
      error.value = null;
      const response = await apiClient.cashier.getOperatorInfo();
      operatorInfo.value = response;
      return response;
    } catch (err) {
      console.error("Failed to fetch operator info:", err);
      error.value = "Failed to load operator info";
      throw err;
    }
  }

  function deductOperatorBalance(amount: number) {
    if (operatorInfo.value) {
      operatorInfo.value.currentBankCreditBalance -= amount;
    }
  }

  async function processDeposit(method: "deposit_instore_cash" | "deposit_instore_card") {
    if (!selectedPlayer.value || !selectedBundle.value) {
      throw new Error("Player and bundle must be selected");
    }

    try {
      isProcessing.value = true;
      error.value = null;

      const response = await apiClient.cashier.processDeposit({
        userId: selectedPlayer.value.id,
        productId: selectedBundle.value.id,
        method,
        paidAmount: selectedBundle.value.price,
      });

      lastTransaction.value = response;

      // Update operator balance locally
      if (operatorInfo.value) {
        operatorInfo.value.currentBankCreditBalance -= response.totalCreditsReceived;
      }

      // Update player's balance locally
      const player = players.value.find((p) => p.id === selectedPlayer.value?.id);
      if (player) {
        player.balance = response.newBalance;
      }

      return response;
    } catch (err) {
      console.error("Failed to process deposit:", err);
      error.value = err instanceof Error ? err.message : "Failed to process deposit";
      throw err;
    } finally {
      isProcessing.value = false;
    }
  }

  // Initialize store data
  async function initialize() {
    await Promise.all([fetchPlayers(), fetchBundles(), fetchOperatorInfo()]);
  }

  return {
    // State
    currentStep,
    history,
    players,
    bundles,
    operatorInfo,
    selectedPlayer,
    selectedBundle,
    paymentMethod,
    amountTendered,
    changeDue,
    lastTransaction,
    isProcessing,
    error,

    // Computed
    operatorBalance,
    cashierName,

    // Actions
    navigateTo,
    goBack,
    reset,
    fetchPlayers,
    searchPlayers,
    fetchBundles,
    fetchOperatorInfo,
    processDeposit,
    deductOperatorBalance,
    initialize,
  };
});

import type {
  DepositLog,
  OperatorWithProducts,
  Product,
  Wallet,
} from "@cashflow/core/db";
import type { EventPayloads } from "@cashflow/core/events";
import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { useEventManager } from "@/composables/useEventManager";
import { apiClient } from "@/libs/orpc";
import { useAuthStore } from "./auth.store";

interface GetPixInfo {
  key: string;
  qrCode: string;
}

type WinToHoldType = any;

/**
 * Round to 2 decimal places to avoid floating-point precision errors.
 * This matches the server-side roundToCents() in packages/core/cache/operations/gameplay.ts
 */
function roundToCents(value: number): number {
  return Math.round(value * 100) / 100;
}

// Mock exception handler
const handleException = (_code: any) => "Error occurred";

export const DepositScreenName = {
  SELECT_PRODUCT: "SELECT_PRODUCT",
  SELECT_PAYMENT: "SELECT_PAYMENT",
  CONFIRM: "CONFIRM",
} as const;
export type DepositScreenName = (typeof DepositScreenName)[keyof typeof DepositScreenName];

export const useTransactionStore = defineStore("transactions", () => {
  const eventManager = useEventManager();

  // State properties converted to reactive references
  const success = ref(false);
  const activeWallet = ref<Wallet>({} as Wallet);
  const errMessage = ref("");
  const depositConfig = ref<any>({
    bonus: [{ type: 0 }],
  });
  const depositSubmit = ref<any>({});
  const pixInfo = ref<GetPixInfo>({} as GetPixInfo);
  const pixInfoToggle = ref(false);
  const products = ref<Omit<Product, "operator" | "transactions">[]>([]);
  const selectedPaymentMethod = ref<string>("");
  const selectedProduct = ref<Omit<Product, "operator" | "transactions">>();
  const operatorData = ref<OperatorWithProducts & { [key: string]: any }>();
  const depositHistory = ref<DepositLog[]>([]);
  const depositScreenName = ref<DepositScreenName>(DepositScreenName.SELECT_PRODUCT);
  const winToHold = ref<WinToHoldType>();

  const getSuccess = computed(() => success.value);
  const getErrMessage = computed(() => errMessage.value);
  const getDepositCfg = computed(() => depositConfig.value);
  const getDepositSubmit = computed(() => depositSubmit.value);
  const getPixInfo = computed(() => pixInfo.value);
  const getPixInfoToggle = computed(() => pixInfoToggle.value);
  const getProducts = computed(() => products.value);
  const getOperatorData = computed(() => operatorData.value);
  const getSelectedPaymentMethod = computed(() => selectedPaymentMethod.value);
  const getSelectedProduct = computed(() => selectedProduct.value);
  const getDepositHistory = computed(() => depositHistory.value);
  const getWalletData = computed(() => activeWallet.value);
  const getWinToHold = computed(() => winToHold.value);

  // Event handlers for WebSocket messages via EventManager
  const handleDeductCredit = (payload: EventPayloads["gameplay.bet"]) => {
    console.log("deductin creds");
    if (payload.newBalance !== undefined) {
      // const oldBalance = activeWallet.value.creditBalance ?? 0
      const newBalance = roundToCents(Number(payload.newBalance));

      activeWallet.value.creditBalance = newBalance;

      // Re-emit with changeAmount for TopBar floating animation
      // eventManager.emit('balance:change', { changeAmount, newBalance })
    }
  };
  // const handleBetPlaced = (payload: number) => {
  //   console.log('handlebetplaced')
  //   const oldBalance = activeWallet.value.creditBalance ?? 0
  //   const newBalance = roundToCents(oldBalance - payload)
  //   const changeAmount = roundToCents(payload)

  //   activeWallet.value.creditBalance = newBalance

  //   // Re-emit with changeAmount for TopBar floating animation
  //   eventManager.emit('balance:change', { changeAmount, newBalance })
  // }

  const handleIncrementCredit = (payload: EventPayloads["gameplay.collect"]) => {
    if (payload.newBalance !== undefined) {
      // const oldBalance = activeWallet.value.creditBalance ?? 0
      const newBalance = roundToCents(Number(payload.newBalance));

      activeWallet.value.creditBalance = newBalance;

      // Re-emit with changeAmount for TopBar floating animation
      // eventManager.emit('balance:change', { changeAmount, newBalance })
    }
  };

  // const handleWinToShow = (payload: WinToShowType) => {
  //   activeWallet.value.creditBalance += payload.winAmount;
  // };

  // Register event listeners
  eventManager.on("gameplay.bet", handleDeductCredit);
  eventManager.on("gameplay.collect", handleIncrementCredit);

  // eventManager.on(SyncEvents.WIN_SHOW, handleWinToShow, STORE_ID);

  const setWalletData = (wallet: Wallet) => {
    // Replace the entire object to ensure deep reactivity triggers
    activeWallet.value = { ...wallet };

    // Sync with auth store
    const authStore = useAuthStore();
    if (authStore.userWithRelations) {
      authStore.userWithRelations.activeWallet = activeWallet.value;
    }
  };

  const decrementCreditBalance = (amount: number) => {
    const newBalance = roundToCents((activeWallet.value.creditBalance ?? 0) - amount);
    updateBalance(newBalance);
  };

  const incrementCreditBalance = (amount: number) => {
    const newBalance = roundToCents((activeWallet.value.creditBalance ?? 0) + amount);
    updateBalance(newBalance);
  };

  const updateBalance = (newBalance: number) => {
    const oldBalance = activeWallet.value.creditBalance ?? 0;
    const roundedNewBalance = roundToCents(newBalance);
    const changeAmount = roundToCents(roundedNewBalance - oldBalance);

    // Replace the object to ensure reactivity triggers everywhere
    activeWallet.value = {
      ...activeWallet.value,
      creditBalance: roundedNewBalance,
    };

    // Also update auth store if it has a reference to the wallet
    const authStore = useAuthStore();
    if (authStore.userWithRelations?.activeWallet) {
      authStore.userWithRelations.activeWallet.creditBalance = roundedNewBalance;
    }

    // Re-emit for TopBar floating animation
    console.log("[TransactionStore] Emitting balance:change", {
      changeAmount,
      newBalance: roundedNewBalance,
    });
    eventManager.emit("balance:change", {
      changeAmount,
      newBalance: roundedNewBalance,
    });
  };

  const setSuccess = (isSuccess: boolean) => {
    success.value = isSuccess;
  };

  const setDepositScreenName = (screenName: DepositScreenName) => {
    depositScreenName.value = screenName;
  };

  const setSelectedPaymentMethod = (method: string) => {
    selectedPaymentMethod.value = method;
  };

  const setSelectedProduct = (product: Omit<Product, "operator" | "transactions">) => {
    selectedProduct.value = product;
  };

  const setErrorMessage = (message: string) => {
    errMessage.value = message;
  };

  const setDepositCfg = (config: any) => {
    depositConfig.value = config;
  };

  const setDepositSubmit = (submit: any) => {
    depositSubmit.value = submit;
  };

  const setPixInfo = (info: GetPixInfo) => {
    pixInfo.value = info;
  };

  const setPixInfoToggle = (toggle: boolean) => {
    pixInfoToggle.value = toggle;
  };

  const setDepositHistory = (items: DepositLog[]) => {
    depositHistory.value = items;
  };

  const setProducts = (items: Product[]) => {
    products.value = items;
  };

  const setOperatorData = (item: OperatorWithProducts) => {
    operatorData.value = item;
  };

  const dispatchProducts = async () => {
    setSuccess(false);
    try {
      const response = await apiClient.operators.getOperator();
      setSuccess(true);
      if (response?.products) {
        setProducts(response.products);
      }
    } catch (error: any) {
      setErrorMessage(handleException(error.code));
    }
  };

  const dispatchCancelPending = async (depositId: string) => {
    setSuccess(false);
    try {
      const response = await apiClient.wallet.cancelPendingDeposit({
        depositId,
      });
      setSuccess(true);
      if (response.success) await dispatchUserTransactionHistory();
    } catch (error: any) {
      setErrorMessage(handleException(error.code));
    }
  };

  const dispatchOperatorData = async () => {
    setSuccess(false);
    try {
      const response = await apiClient.operators.getOperator();
      if (response) {
        setSuccess(true);
        setOperatorData(response);
      }
    } catch (error: any) {
      setErrorMessage(handleException(error.code));
    }
  };

  const dispatchUserDepositCfg = async () => {
    setSuccess(false);
    try {
      const response = await apiClient.wallet.getDepositMethods();
      setSuccess(true);
      setDepositCfg(response);
    } catch (error: any) {
      setErrorMessage(handleException(error.code));
    }
  };

  const dispatchInitiateDeposit = async (params: {
    productId: string;
    paidAmount?: number;
    cashtag?: string;
    method?: "deposit_cashapp" | "deposit_instore_cash" | "deposit_instore_card";
  }) => {
    setSuccess(false);
    try {
      const response = await apiClient.wallet.initiateDeposit(params);
      setSuccess(true);
      return response;
    } catch (error: any) {
      setErrorMessage(handleException(error.code));
      throw error;
    }
  };

  const dispatchUserDepositSubmit = async () => {
    setSuccess(false);
    try {
      const response = await apiClient.operators.getOperator();
      setDepositSubmit(response);
      setSuccess(true);
    } catch (error: any) {
      setErrorMessage(handleException(error.code));
    }
  };

  const dispatchUserTransactionHistory = async () => {
    const authStore = useAuthStore();
    const userId = authStore.userWithRelations?.id;
    if (!userId) return;

    setSuccess(false);
    try {
      const response = await apiClient.users.getDepositLogs({ id: userId });
      setSuccess(true);
      setDepositHistory(response.data as DepositLog[]);
    } catch (e: any) {
      setSuccess(false);
      setErrorMessage(handleException(e.code));
    }
  };

  const dispatchGetBalance = async () => {
    try {
      const response = await apiClient.wallet.getBalance();
      if (response) {
        // Replace the object to ensure reactivity
        activeWallet.value = {
          ...activeWallet.value,
          creditBalance: response,
        };

        // Sync with auth store
        const authStore = useAuthStore();
        if (authStore.userWithRelations?.activeWallet) {
          authStore.userWithRelations.activeWallet.creditBalance = response;
        }
      }
    } catch (error) {
      console.error("Failed to fetch balance", error);
    }
  };

  // Return all state, getters, and actions
  return {
    dispatchProducts,
    getProducts,
    dispatchOperatorData,
    getOperatorData,
    getSelectedPaymentMethod,
    setSelectedPaymentMethod,
    getSelectedProduct,
    dispatchCancelPending,
    setSelectedProduct,
    errMessage,
    depositScreenName,
    depositConfig,
    depositSubmit,
    pixInfo,
    pixInfoToggle,
    operatorData,
    getSuccess,
    getErrMessage,
    getDepositCfg,
    getDepositSubmit,
    getPixInfo,
    getPixInfoToggle,
    setOperatorData,
    setSuccess,
    setErrorMessage,
    setDepositCfg,
    setDepositSubmit,
    setPixInfo,
    setPixInfoToggle,
    getDepositHistory,
    dispatchUserDepositCfg,
    dispatchInitiateDeposit,
    dispatchUserDepositSubmit,
    dispatchUserTransactionHistory,
    dispatchGetBalance,
    setDepositScreenName,
    setDepositHistory,
    setWalletData,
    getWalletData,
    activeWallet,
    decrementCreditBalance,
    getWinToHold,
    incrementCreditBalance,
    handleDeductCredit,
    updateBalance,
    depositHistory,
  };
});

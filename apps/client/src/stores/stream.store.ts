import type { EventPayloads } from "@cashflow/core/events";
import { defineStore } from "pinia";
import { ref, watch } from "vue";
import { useEventManager } from "@/composables/useEventManager";
import { apiClient as orpc } from "@/libs/orpc";
import { useAuthStore } from "./auth.store";
import { useModalsStore } from "./modal.store";
import { useNotificationStore } from "./notification.store";
import { useTransactionStore } from "./transaction.store";
import { useVipStore } from "./vip.store";

export const useStreamStore = defineStore("stream", () => {
  const authStore = useAuthStore();
  const transactionStore = useTransactionStore();
  const vipStore = useVipStore();
  const modalsStore = useModalsStore();
  const notificationStore = useNotificationStore();
  const eventManager = useEventManager();
  const userStore = useUserStore(); // <-- Initialize

  const isConnected = ref(false);
  let abortController: AbortController | null = null;

  const isOperatorConnected = ref(false);
  let operatorAbortController: AbortController | null = null;

  /**
   * Initialize the SSE stream.
   * This should be called once the user is authenticated.
   */
  async function initialize() {
    if (isConnected.value || !authStore.isAuthenticated) return;

    console.log("[Stream] Initializing SSE events stream...");

    userStore.initializePresence();

    try {
      abortController = new AbortController();
      const iterator = await orpc.events.stream({}, { signal: abortController.signal });
      isConnected.value = true;

      (async () => {
        try {
          for await (const event of iterator) {
            if (abortController?.signal.aborted) break;

            console.log("[Stream] Event:", event.type, event.data);

            // Re-emit to client-side EventManager for global availability
            eventManager.emit(event.type as keyof EventPayloads, event.data as EventPayloads[keyof EventPayloads]);

            switch (event.type) {
              case "gameplay.bet": {
                const payload = event.data as EventPayloads["gameplay.bet"];
                transactionStore.updateBalance(payload.newBalance);

                break;
              }
              case "gameplay.collect": {
                const payload = event.data as EventPayloads["gameplay.collect"];
                transactionStore.updateBalance(payload.newBalance);

                break;
              }
              case "gameplay.nsf": {
                const payload = event.data as EventPayloads["gameplay.nsf"];
                const eventManager = useEventManager();
                eventManager.emit("gameplay.nsf", payload);
                break;
              }
              case "gameplay.lower_bet": {
                const payload = event.data as EventPayloads["gameplay.lower_bet"];
                const eventManager = useEventManager();
                eventManager.emit("gameplay.lower_bet", payload);
                break;
              }
              // case 'vip.xp_increase': {
              //   const payload = event.data as EventPayloads['vip.xp_increase']
              //   const eventManager = useEventManager()
              //   eventManager.emit('xp:change', payload)
              //   break
              // }
              case "error.session_expired": {
                const eventManager = useEventManager();
                eventManager.emit("session:expired", {});
                break;
              }

              case "wallet.balance_updated":
                transactionStore.updateBalance((event.data as { newBalance: number }).newBalance);
                break;

              case "wallet.insufficient_funds":
                console.log("[Stream] Insufficient funds event received! Opening modal...");
                modalsStore.open("outOfCoins");
                notificationStore.showError("Insufficient funds to place bet.");
                break;

              case "vip.xp_increase":
                vipStore.updateProgress({
                  newXp: (event.data as { newXp: number }).newXp,
                  newLevel: (event.data as { newLevel: number }).newLevel,
                });

                if (authStore.userWithRelations) {
                  authStore.userWithRelations.xp = (event.data as { newXp: number }).newXp;
                }
                break;

              case "bet.won":
                break;
              case "user.online": {
                const payload = event.data as EventPayloads["user.online"];
                console.log("[Stream] User online:", payload.username);
                eventManager.emit("user:online", payload);
                break;
              }
              case "user.offline": {
                const payload = event.data as EventPayloads["user.offline"];
                console.log("[Stream] User offline:", payload.userId);
                eventManager.emit("user:offline", payload);
                break;
              }
              default: {
                // Handle other event types if needed
                console.log("Unhandled event type:", event.type);
              }
            }
          }
        } catch (err) {
          if (!abortController?.signal.aborted) {
            console.error("[Stream] Iterator error:", err);
          }
        } finally {
          isConnected.value = false;
          console.log("[Stream] Stream closed");
        }
      })();
    } catch (err) {
      console.error("[Stream] Failed to subscribe:", err);
      isConnected.value = false;
    }
  }

  /**
   * Initialize the operator SSE stream.
   * Only called if the user has an active operator ID.
   */
  async function initializeOperatorStream() {
    if (isOperatorConnected.value || !authStore.isAuthenticated) return;

    const operatorId = authStore.userWithRelations?.activeOperatorId;
    if (!operatorId) return;

    console.log("[Stream] Initializing operator SSE stream...");

    try {
      operatorAbortController = new AbortController();
      const iterator = await orpc.operators.stream({}, { signal: operatorAbortController.signal });
      isOperatorConnected.value = true;

      (async () => {
        try {
          for await (const rawEvent of iterator) {
            if (operatorAbortController?.signal.aborted) break;

            // Standardize event structure — handle oRPC/SuperJSON wrapping
            const event = (rawEvent as Record<string, unknown>).json || rawEvent;
            const typedEvent = event as { type: string; data?: unknown };

            console.log("[Stream] Operator Event:", typedEvent.type, typedEvent.data);

            // Map raw event types to operator-prefixed event names for eventManager
            const eventTypeMap: Record<string, keyof EventPayloads> = {
              "wallet.balance_updated": "operator:balance_updated",
              "deposit.completed": "operator:deposit_completed",
              "withdrawal.completed": "operator:withdrawal_completed",
              "user.online": "operator:user_online",
              "user.offline": "operator:user_offline",
              "session.update": "operator:session_update",
            };

            const mappedType = eventTypeMap[typedEvent.type];
            if (mappedType) {
              eventManager.emit(mappedType, typedEvent.data as EventPayloads[keyof EventPayloads]);
            }
          }
        } catch (err) {
          if (err instanceof Error && err.name === "AbortError") {
            console.log("[Stream] Operator stream aborted");
            return;
          }
          console.error("[Stream] Operator iterator error:", err);
        } finally {
          isOperatorConnected.value = false;
          console.log("[Stream] Operator stream closed");
        }
      })();
    } catch (err) {
      console.error("[Stream] Failed to subscribe to operator stream:", err);
      isOperatorConnected.value = false;
    }
  }

  function disconnect() {
    if (abortController) {
      abortController.abort();
      abortController = null;
    }
    isConnected.value = false;
  }

  function disconnectOperatorStream() {
    if (operatorAbortController) {
      operatorAbortController.abort();
      operatorAbortController = null;
    }
    isOperatorConnected.value = false;
  }

  watch(
    () => authStore.isAuthenticated,
    (isAuth) => {
      if (isAuth) {
        initialize();
        initializeOperatorStream();
      } else {
        disconnect();
        disconnectOperatorStream();
      }
    },
    { immediate: true },
  );

  return {
    isConnected,
    isOperatorConnected,
    initialize,
    disconnect,
    initializeOperatorStream,
    disconnectOperatorStream,
  };
});

import type {
  ActionResponse,
  BetPayload,
  BlackjackTable,
  ClearPayload,
  DoublePayload,
  HitPayload,
  InsurancePayload,
  JoinPayload,
  RecentBet,
  SplitPayload,
  StandPayload,
  TableUpdateResponse,
} from "@cashflow/core/config";
import { defineStore } from "pinia";
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useEventManager } from "../composables/useEventManager";
import { useGameSocket } from "../composables/useGameSocket";
import { useAuthStore } from "./auth.store";

export const useBlackjackStore = defineStore(
  "blackjack",
  () => {
    // State
    const recent = ref<RecentBet[] | null>(null);
    const tables = ref<BlackjackTable[]>([]);
    const sendLoading = ref<string | null>(null);
    const connected = ref(false);
    const currentTable = ref<BlackjackTable | null>(null);

    // Auth store for user context
    const authStore = useAuthStore();

    // WebSocket composable
    const ws = useGameSocket();
    const eventManager = useEventManager();

    // ============================================================================
    // WebSocket Message Handlers
    // ============================================================================

    function setupMessageHandlers() {
      // Table update - main state synchronization
      eventManager.on("game:blackjack.table", (data: TableUpdateResponse) => {
        if (data.table) {
          updateTable(data.table);
          currentTable.value = data.table;
        }
      });

      // Join response
      eventManager.on("game:blackjack.join", (data: ActionResponse) => {
        sendLoading.value = null;
        if (!data.success && data.error) {
          console.error("[Blackjack] Join error:", data.error);
        }
      });

      // Bet response
      eventManager.on("game:blackjack.bet", (data: ActionResponse) => {
        sendLoading.value = null;
        if (data.success) {
          // Update balance if provided
          if (data.balance !== undefined && authStore.userWithRelations) {
            // Balance will be updated via CDC/wallet update events
          }
        } else if (data.error) {
          console.error("[Blackjack] Bet error:", data.error);
        }
      });

      // Clear response
      eventManager.on("game:blackjack.clear", (data: ActionResponse) => {
        sendLoading.value = null;
        if (!data.success && data.error) {
          console.error("[Blackjack] Clear error:", data.error);
        }
      });

      // Insurance response
      eventManager.on("game:blackjack.insurance", (data: ActionResponse) => {
        sendLoading.value = null;
        if (!data.success && data.error) {
          console.error("[Blackjack] Insurance error:", data.error);
        }
      });

      // Hit response
      eventManager.on("game:blackjack.hit", (data: ActionResponse) => {
        sendLoading.value = null;
        if (!data.success && data.error) {
          console.error("[Blackjack] Hit error:", data.error);
        }
      });

      // Stand response
      eventManager.on("game:blackjack.stand", (data: ActionResponse) => {
        sendLoading.value = null;
        if (!data.success && data.error) {
          console.error("[Blackjack] Stand error:", data.error);
        }
      });

      // Split response
      eventManager.on("game:blackjack.split", (data: ActionResponse) => {
        sendLoading.value = null;
        if (!data.success && data.error) {
          console.error("[Blackjack] Split error:", data.error);
        }
      });

      // Double response
      eventManager.on("game:blackjack.double", (data: ActionResponse) => {
        sendLoading.value = null;
        if (!data.success && data.error) {
          console.error("[Blackjack] Double error:", data.error);
        }
      });
    }

    function cleanupMessageHandlers() {
      // Remove all event listeners for this component
      eventManager.removeAllEvent("game:blackjack.table");
      eventManager.removeAllEvent("game:blackjack.join");
      eventManager.removeAllEvent("game:blackjack.bet");
      eventManager.removeAllEvent("game:blackjack.clear");
      eventManager.removeAllEvent("game:blackjack.insurance");
      eventManager.removeAllEvent("game:blackjack.hit");
      eventManager.removeAllEvent("game:blackjack.stand");
      eventManager.removeAllEvent("game:blackjack.split");
      eventManager.removeAllEvent("game:blackjack.double");
    }

    // ============================================================================
    // Connection Management
    // ============================================================================

    function initializeConnection() {
      if (!connected.value) {
        ws.connect();
        setupMessageHandlers();
        connected.value = true;
      }
    }

    function disconnect() {
      cleanupMessageHandlers();
      ws.disconnect();
      connected.value = false;
    }

    // ============================================================================
    // Actions
    // ============================================================================

    // Fetch all tables via getData action
    async function fetchTables() {
      try {
        sendLoading.value = "fetchTables";
        // Send getData message to request table state
        ws.send("blackjack.getData", {});
        connected.value = true;
      } catch (e) {
        console.error("[Blackjack] fetchTables error:", e);
        connected.value = false;
      } finally {
        sendLoading.value = null;
      }
    }

    // Update single table in list
    function updateTable(table: BlackjackTable) {
      const idx = tables.value.findIndex((t: BlackjackTable) => t.table === table.table);
      if (idx !== -1) {
        tables.value.splice(idx, 1, table);
      } else {
        tables.value.push(table);
      }
    }

    // ============================================================================
    // Game Actions
    // ============================================================================

    async function blackjackSendJoinSocket(data: { table: number; seat: number }) {
      sendLoading.value = "BlackjackJoin";
      try {
        const payload: JoinPayload = {
          table: data.table,
          seat: data.seat,
        };
        ws.send("blackjack.join", payload);
      } catch (e) {
        console.error("[Blackjack] join error:", e);
        sendLoading.value = null;
      }
    }

    async function blackjackSendBetSocket(data: {
      table: number;
      bets: Array<{
        seat: number;
        amount: { main: number; sideLeft: number; sideRight: number };
      }>;
    }) {
      sendLoading.value = "BlackjackBet";
      try {
        const payload: BetPayload = {
          table: data.table,
          bets: data.bets,
        };
        ws.send("blackjack.bet", payload);
        // Store recent bets for redo
        recent.value = data.bets.map((b) => ({
          seat: b.seat,
          amount: b.amount.main,
        }));
      } catch (e) {
        console.error("[Blackjack] bet error:", e);
        sendLoading.value = null;
      }
    }

    async function blackjackSendClearSocket(data: { table: number }) {
      sendLoading.value = "BlackjackClear";
      try {
        const payload: ClearPayload = {
          table: data.table,
        };
        ws.send("blackjack.clear", payload);
      } catch (e) {
        console.error("[Blackjack] clear error:", e);
        sendLoading.value = null;
      }
    }

    async function blackjackSendInsuranceSocket(data: { table: number; insurance: boolean }) {
      sendLoading.value = "BlackjackInsurance";
      try {
        const payload: InsurancePayload = {
          table: data.table,
          insurance: data.insurance,
        };
        ws.send("blackjack.insurance", payload);
      } catch (e) {
        console.error("[Blackjack] insurance error:", e);
        sendLoading.value = null;
      }
    }

    async function blackjackSendHitSocket(data: { table: number; seat: number }) {
      sendLoading.value = "BlackjackHit";
      try {
        const payload: HitPayload = {
          table: data.table,
          seat: data.seat,
        };
        ws.send("blackjack.hit", payload);
      } catch (e) {
        console.error("[Blackjack] hit error:", e);
        sendLoading.value = null;
      }
    }

    async function blackjackSendStandSocket(data: { table: number; seat: number }) {
      sendLoading.value = "BlackjackStand";
      try {
        const payload: StandPayload = {
          table: data.table,
          seat: data.seat,
        };
        ws.send("blackjack.stand", payload);
      } catch (e) {
        console.error("[Blackjack] stand error:", e);
        sendLoading.value = null;
      }
    }

    async function blackjackSendSplitSocket(data: { table: number; seat: number }) {
      sendLoading.value = "BlackjackSplit";
      try {
        const payload: SplitPayload = {
          table: data.table,
          seat: data.seat,
        };
        ws.send("blackjack.split", payload);
      } catch (e) {
        console.error("[Blackjack] split error:", e);
        sendLoading.value = null;
      }
    }

    async function blackjackSendDoubleSocket(data: { table: number; seat: number }) {
      sendLoading.value = "BlackjackDouble";
      try {
        const payload: DoublePayload = {
          table: data.table,
          seat: data.seat,
        };
        ws.send("blackjack.double", payload);
      } catch (e) {
        console.error("[Blackjack] double error:", e);
        sendLoading.value = null;
      }
    }

    // ============================================================================
    // Computed
    // ============================================================================

    // Get current user's player from tables
    const currentPlayer = computed(() => {
      const userId = authStore.userWithRelations?.id;
      if (!userId) return null;

      // Find player across all tables
      for (const table of tables.value) {
        const player = table.players.find((p: any) => p.user.id === userId);
        if (player) return player;
      }
      return null;
    });

    // Expose sendLoading for UI
    const socketSendLoading = computed(() => sendLoading.value);

    // ============================================================================
    // Lifecycle
    // ============================================================================

    // Auto-initialize when store is used in component
    onMounted(() => {
      initializeConnection();
    });

    onUnmounted(() => {
      // Don't disconnect on unmount - connection is shared
      // Only cleanup message handlers specific to this component
      cleanupMessageHandlers();
    });

    return {
      // State
      recent,
      tables,
      connected,
      sendLoading,
      socketSendLoading,
      currentPlayer,
      currentTable,

      // Actions
      fetchTables,
      updateTable,
      initializeConnection,
      disconnect,

      // Game actions
      blackjackSendJoinSocket,
      blackjackSendBetSocket,
      blackjackSendClearSocket,
      blackjackSendInsuranceSocket,
      blackjackSendHitSocket,
      blackjackSendStandSocket,
      blackjackSendSplitSocket,
      blackjackSendDoubleSocket,
    };
  },
  {
    persist: true,
  },
);

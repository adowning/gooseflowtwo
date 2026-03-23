<script lang="ts" setup>
import type { DeductCreditsType, IncrementCreditsType, XpIncreaseType } from "@cashflow/api";
import { storeToRefs } from "pinia";
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useEventManager } from "@/composables/useEventManager";
import { useMonitor } from "@/composables/useMonitor";
import { useAuthStore } from "@/stores/auth.store";
import { useGameStore } from "@/stores/game.store";
import { useModalsStore } from "@/stores/modal.store";
import { useTransactionStore } from "@/stores/transaction.store";
import PlayerAvatar from "./PlayerAvatar.vue";

// import SlotCounter from '@/components/SlotCounter.vue'

// Constants
const pending_DEPOSIT_TIMEOUT_MS = 3600000; // 1 hour in milliseconds
const COMPONENT_ID = "TopBar"; // Used for event bus registration

// Composables
const { isMobile } = useMonitor();
const router = useRouter();
const eventBus = useEventManager();
const modalsStore = useModalsStore();

// Stores
const authStore = useAuthStore();
const gameStore = useGameStore();
const transactionStore = useTransactionStore();

// Store State & Getters
const { userWithRelations, isAuthenticated } = storeToRefs(authStore);
const { getDepositHistory: depositHistoryFromStore } = storeToRefs(transactionStore);

// Local Reactive State
interface PendingItem {
  id: string;
  status: string;
  created_at?: string;
  createdAt?: string;
}

const localPendingItems = ref<PendingItem[]>([]);
const countdownActive = ref(false);
const isWin = ref(false);
const sparkle = ref(false);
const currentExp = ref(0);
const maxExp = ref(100);
const remainingMinutes = ref(0);
const remainingSecondsDisplay = ref(0);
const balanceChange = ref<number | null>(null);
const balanceChangeKey = ref(0);

let countdownInterval: ReturnType<typeof setInterval> | undefined;

// Ensures the slot machine always gets a consistent string format
const formattedBalance = computed(() => {
  return userBalance.value;
});
const hasActiveSession = ref(false);

// Computed Properties
const userBalance = computed(() => {
  const wallet = transactionStore.activeWallet;
  if (!wallet) return "0";

  const realBalance = wallet.creditBalance ?? 0;

  return Math.floor(realBalance).toString();
});

if (router.currentRoute.value.path.includes("game/enter")) {
  hasActiveSession.value = true;
} else {
  hasActiveSession.value = false;
}

const activePendingItem = computed(() => {
  return localPendingItems.value.find((item) => item.status === "pending");
});

if (router.currentRoute.value.path.includes("game/enter")) {
  hasActiveSession.value = true;
} else {
  hasActiveSession.value = false;
}

watch(
  () => router.currentRoute.value,
  (newRoute) => {
    if (newRoute.path.includes("game/enter")) {
      hasActiveSession.value = true;
    } else {
      hasActiveSession.value = false;
    }
  },
);

// --- Confetti Logic (from TopBarV2) ---
const confettiCanvasRef = ref<HTMLCanvasElement | null>(null);
const particles: any[] = [];
let confettiReqId: number;

const startConfettiLoop = () => {
  const loop = () => {
    updateParticles();
    confettiReqId = requestAnimationFrame(loop);
  };
  loop();
};

const resizeCanvas = () => {
  if (confettiCanvasRef.value) {
    // Fullscreen confetti
    confettiCanvasRef.value.width = window.innerWidth;
    confettiCanvasRef.value.height = window.innerHeight;
  }
};

const fireConfetti = () => {
  const colors = ["#ffd700", "#00ff9d", "#ffffff"];
  const count = 100;
  const origin = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

  for (let i = 0; i < count; i++) {
    particles.push({
      x: origin.x,
      y: origin.y,
      vx: (Math.random() - 0.5) * 20,
      vy: (Math.random() - 1) * 20,
      size: Math.random() * 6 + 2,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 100,
      drag: 0.95,
      gravity: 0.5,
    });
  }
};

const updateParticles = () => {
  const canvas = confettiCanvasRef.value;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= p.drag;
    p.vy *= p.drag;
    p.vy += p.gravity;
    p.life--;

    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();

    if (p.life <= 0) particles.splice(i, 1);
  }
};

// Methods
function openSettingsModal() {
  modalsStore.open("settings");
}
function openVipModal() {
  modalsStore.open("vip");
}

function navigateToProfile() {
  router.push("/profile");
}

async function goHome() {
  await gameStore.dispatchGameLeave();
  modalsStore.close();
  hasActiveSession.value = false;
  await router.push("/home");
}

function getCreatedAtDate(item: PendingItem): Date {
  const dateStr = item.created_at || item.createdAt;
  return dateStr ? new Date(dateStr) : new Date();
}

function startOrUpdateCountdown(pendingItem?: PendingItem) {
  if (countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = undefined;
  }

  const item = pendingItem || activePendingItem.value;
  if (!item || item.status !== "pending") {
    countdownActive.value = false;
    return;
  }

  const startDate = getCreatedAtDate(item);
  const endDate = new Date(startDate.getTime() + pending_DEPOSIT_TIMEOUT_MS);

  function updateTimer() {
    if (!item) {
      countdownActive.value = false;
      return;
    }
    const now = new Date();
    const timeDifference = endDate.getTime() - now.getTime();
    const totalSecondsRemaining = Math.max(0, Math.floor(timeDifference / 1000));

    remainingMinutes.value = Math.floor(totalSecondsRemaining / 60);
    remainingSecondsDisplay.value = totalSecondsRemaining % 60;

    if (totalSecondsRemaining <= 0) {
      clearInterval(countdownInterval);
      countdownInterval = undefined;
      countdownActive.value = false;

      if (userWithRelations.value?.id) {
        transactionStore.dispatchCancelPending(userWithRelations.value.id);
      }
    } else {
      countdownActive.value = true;
    }
  }

  updateTimer();
  if (endDate.getTime() > new Date().getTime()) {
    countdownInterval = setInterval(updateTimer, 1000);
  }
}

// Watchers
watch(
  depositHistoryFromStore,
  (newItems) => {
    if (!newItems || newItems.length === 0) {
      localPendingItems.value = [];
      if (countdownInterval) clearInterval(countdownInterval);
      countdownActive.value = false;
      return;
    }

    localPendingItems.value = newItems.map(
      (item: { id: string; status: string; created_at?: string }) => ({
        id: item.id,
        status: item.status,
        created_at: item.created_at,
      }),
    );

    const pending = localPendingItems.value.find((item) => item.status === "pending");
    if (pending) {
      startOrUpdateCountdown(pending);
    } else {
      if (countdownInterval) clearInterval(countdownInterval);
      countdownActive.value = false;
    }
  },
  { deep: true, immediate: true },
);

// Event Bus Handlers
// function _handleUpdatePurchases(updatedPurchase: PendingItem) {
//   const index = localPendingItems.value.findIndex((item) => item.id === updatedPurchase.id)
//   if (index !== -1) {
//     localPendingItems.value.splice(index, 1, updatedPurchase)
//   } else if (updatedPurchase.status === 'pending') {
//     localPendingItems.value.unshift(updatedPurchase)
//   }
//   const currentPending = localPendingItems.value.find((item) => item.status === 'pending')
//   startOrUpdateCountdown(currentPending)
// }

function handleDeductCredit(payload: DeductCreditsType) {
  console.log("handleDeductCredit");
  balanceChange.value = -(payload.decrementAmount ?? 0);
  balanceChangeKey.value++;
  setTimeout(() => {
    balanceChange.value = null;
  }, 2000);
}

function handleIncrementCredit(payload: IncrementCreditsType) {
  console.log("handleIncrementCredit");
  isWin.value = true;
  balanceChange.value = payload.incrementAmount ?? null;
  balanceChangeKey.value++;
  setTimeout(() => {
    balanceChange.value = null;
    isWin.value = false;
    console.log("isWin", isWin.value);
  }, 2000);
}

function handleBalanceChange(payload: { changeAmount: number; newBalance: number }) {
  console.log("handleBalanceChange", payload);
  if (payload.changeAmount > 0) {
    handleIncrementCredit({
      incrementAmount: payload.changeAmount,
      newCreditBalance: payload.newBalance,
      oldCreditBalance: 0,
    });
  } else if (payload.changeAmount < 0) {
    handleDeductCredit({
      decrementAmount: -payload.changeAmount,
      newCreditBalance: payload.newBalance,
      oldCreditBalance: 0,
    });
  }
}

function handleXpIncrease(payload: XpIncreaseType) {
  if (payload.levelUp) {
    fireConfetti();
  }
}

// Lifecycle Hooks
onMounted(async () => {
  eventBus.on("balance:change", handleBalanceChange, COMPONENT_ID);
  // eventBus.on('deduct:credits', handleDeductCredit, COMPONENT_ID)
  // eventBus.on('increment:credits', handleIncrementCredit, COMPONENT_ID)
  // eventBus.on('ws:message:increment_credit', handleIncrementCredit, COMPONENT_ID)
  // eventBus.on('updatePurchases', handleUpdatePurchases, COMPONENT_ID)
  eventBus.on("xp:increase", handleXpIncrease, COMPONENT_ID);

  if (isAuthenticated.value) {
    await transactionStore.dispatchUserTransactionHistory();
  }

  // Initialize confetti
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  startConfettiLoop();
});

onUnmounted(() => {
  if (countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = undefined;
  }
  eventBus.off("updatePurchases", () => {});
  eventBus.off("balance:change", () => {});
  eventBus.off("deduct:credits", () => {});
  eventBus.off("increment:credits", () => {});
  eventBus.off("ws:message:increment_credit", () => {});
  eventBus.off("xp:increase", () => {});

  window.removeEventListener("resize", resizeCanvas);
  if (confettiReqId) cancelAnimationFrame(confettiReqId);
});
</script>

<template>
  <div
    v-if="!hasActiveSession"
    class="tbar flex flex-row justify-between items-center w-full"
    :class="{ 'tbar--mobile': isMobile, 'tbar--desktop': !isMobile }"
  >
    <!-- Fullscreen Confetti Canvas -->
    <canvas ref="confettiCanvasRef" class="fixed inset-0 pointer-events-none z-100"></canvas>

    <!-- Left Section: Avatar + Balance -->
    <div class="flex flex-row items-center pt-2 pl-5">
      <PlayerAvatar
        class="z-99"
        :current-exp="currentExp"
        :sparkle="sparkle"
        :max-exp="maxExp"
        @click="navigateToProfile"
      />

      <div id="PlayerCredits" class="flex flex-col text-white pl-1 text-center">
        <!-- Countdown Timer -->
        <!-- <div v-if="countdownActive" class="flex items-center text-sm font-semibold h-[20px] mb-0.5">
          <img src="/images/layout/cashappicon.avif" alt="CashApp" class="w-3.5 h-3.5 mr-1.5" />
          <span class="leading-none">Ends: {{ formattedCountdown }}</span>
        </div> -->

        <!-- Balance Display -->
        <div
          id="xp-target"
          class="glow-container z-9999 flex items-center justify-center h-7.5 min-w-32 px-4 text-xl font-semibold bg-cover bg-center"
          style="background-image: url(&quot;/images/layout/money_backing.webp&quot;)"
        >
          <!-- <span v-if="userWithRelations" class="glow leading-none tracking-tight font-extrabold">
            {{ userBalance }}
          </span> -->
          <!-- Animated Slot Counter -->
          <div
            v-if="userWithRelations"
            class="glow leading-none tracking-tight font-extrabold flex items-center"
          >
            <SlotCounter :value="formattedBalance" :is-win="isWin" />
          </div>

          <!-- Balance Change Animation -->
          <Transition name="balance-change">
            <span
              v-if="balanceChange !== null"
              :key="balanceChangeKey"
              class="balance-change-indicator"
              :class="balanceChange >= 0 ? 'text-green-400' : 'text-red-400'"
            >
              {{ balanceChange >= 0 ? "+" : "" }}{{ Math.floor(balanceChange).toString() }}
            </span>
          </Transition>
        </div>
      </div>
    </div>

    <!-- Right Section: Action Buttons -->
    <div class="flex flex-row items-end">
      <!-- Settings Button -->
      <div
        class="relative w-12.5 h-12.5 cursor-pointer z-999999"
        :style="hasActiveSession ? 'margin-right: 0' : ''"
        @click="openVipModal"
      >
        <img src="/images/vip/vip_badge.png" alt="Settings" class="w-full h-full object-contain" />
        <img
          src="/images/vip/Bronze_star.png"
          alt="Settings"
          class="w-[70%] h-[70%] object-contain absolute top-1 left-2"
        />
      </div>
      <div
        class="relative w-12.5 h-12.5 cursor-pointer z-999999"
        :style="hasActiveSession ? 'margin-right: 0' : ''"
        @click="openSettingsModal"
      >
        <img
          src="/images/layout/settings.avif"
          alt="Settings"
          class="w-full h-full object-contain"
        />
      </div>

      <!-- Home Button (visible when in game session) -->
      <div
        v-if="hasActiveSession"
        class="relative w-12.5 h-12.5 cursor-pointer z-999999"
        @click="goHome"
      >
        <img src="/images/layout/home.webp" alt="Home" class="w-full h-full object-contain" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.tbar {
  background-size: cover;
  width: 100%;
  min-height: 62px;
  max-height: 62px;
  background-position: center;
  background-repeat: no-repeat;
  background-image: url("/images/layout/topback.webp");
}

.tbar--mobile {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 99;
}

.tbar--desktop {
  position: relative;
}

.glow {
  font-size: 22px;
  color: #fff;
  text-align: center;
  letter-spacing: 1.5px;
  text-shadow:
    1px 1px 3px #c74dff,
    0 0 2px #c74dff,
    0 0 4px #720fc4;
}

.glow-container {
  position: relative;
}

.balance-change-indicator {
  position: absolute;
  top: -20px;
  right: 0;
  font-size: 14px;
  font-weight: bold;
  pointer-events: none;
}

.balance-change-enter-active {
  animation: balance-pop 2s ease-out forwards;
}

.balance-change-leave-active {
  opacity: 0;
}

@keyframes balance-pop {
  0% {
    opacity: 1;
    transform: translateY(0);
  }

  100% {
    opacity: 0;
    transform: translateY(-30px);
  }
}
</style>

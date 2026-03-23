<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useModalsStore } from "@/stores/modal.store";

const modalsStore = useModalsStore();
const target = ref<HTMLElement | null>(null);
const isVisible = ref(true);

// Read data passed via modalsStore.open('betTooHigh', { ... })
const modalData = computed(
  () =>
    modalsStore.data as {
      maxAffordableBet?: number;
      currentBalance?: number;
      message?: string;
    } | null,
);

const formattedMaxBet = computed(() => {
  const maxBet = modalData.value?.maxAffordableBet;
  if (!maxBet) return null;
  return (maxBet / 100).toFixed(2);
});

const formattedBalance = computed(() => {
  const balance = modalData.value?.currentBalance;
  if (balance === undefined || balance === null) return null;
  return (balance / 100).toFixed(2);
});

// Auto-close after 8 seconds
let autoCloseTimer: ReturnType<typeof setTimeout> | null = null;

function closeModal() {
  if (target.value) {
    isVisible.value = false;
  }
  setTimeout(() => {
    modalsStore.close();
    window.location.reload();
  }, 250);
}

function openDeposit() {
  modalsStore.open("shop");
}

onMounted(() => {
  autoCloseTimer = setTimeout(() => {
    closeModal();
  }, 8000);
});

onUnmounted(() => {
  if (autoCloseTimer) {
    clearTimeout(autoCloseTimer);
  }
});

// Keyboard escape
function handleKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    closeModal();
  }
}

onMounted(() => {
  document.addEventListener("keydown", handleKeydown);
});

onUnmounted(() => {
  document.removeEventListener("keydown", handleKeydown);
});
</script>

<template>
  <Transition name="bet-modal">
    <div v-if="isVisible" class="fixed inset-0 z-50 flex items-center justify-center">
      <!-- Dark backdrop - blocks all outside interaction -->
      <div class="absolute inset-0 bg-black/80 backdrop-blur-sm" />

      <div
        ref="target"
        class="bet-too-high-modal relative w-full max-w-sm mx-auto text-white overflow-hidden"
      >
        <!-- Animated border glow -->
        <div
          class="absolute inset-0 rounded-2xl border border-yellow-500/40 animate-pulse pointer-events-none"
        />

        <div class="relative z-10 p-6 flex flex-col items-center text-center gap-4">
          <!-- Icon -->
          <div
            class="w-16 h-16 rounded-full bg-gradient-to-br from-yellow-500/30 to-orange-500/30 flex items-center justify-center border border-yellow-500/50"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="w-8 h-8 text-yellow-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path
                d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"
              />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>

          <!-- Title -->
          <h2 class="text-xl font-bold text-yellow-400 tracking-wide">Bet Too High</h2>

          <!-- Message -->
          <p class="text-sm text-purple-200 leading-relaxed">
            Your current balance is too low for this bet amount.
            <span v-if="formattedMaxBet" class="block mt-1 text-yellow-300 font-semibold">
              Max affordable bet: ${{ formattedMaxBet }}
            </span>
            <span v-if="formattedBalance" class="block text-xs text-purple-300 mt-0.5">
              Balance: ${{ formattedBalance }}
            </span>
          </p>

          <!-- Actions -->
          <div class="flex gap-3 w-full mt-2">
            <button
              class="flex-1 py-2.5 px-4 rounded-full bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white font-bold text-sm transition-all duration-200 active:scale-95"
              @click="closeModal"
            >
              Lower Bet
            </button>
            <button
              class="flex-1 py-2.5 px-4 rounded-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white font-bold text-sm transition-all duration-200 active:scale-95"
              @click="openDeposit"
            >
              Deposit
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.bet-too-high-modal {
  background: linear-gradient(135deg, rgba(30, 10, 71, 0.95), rgba(45, 15, 90, 0.95));
  border-radius: 1rem;
  border: 1px solid rgba(168, 85, 247, 0.3);
  backdrop-filter: blur(12px);
  box-shadow:
    0 0 20px rgba(168, 85, 247, 0.2),
    0 0 60px rgba(168, 85, 247, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 0.05);
}

.bet-modal-enter-active {
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.bet-modal-leave-active {
  transition: all 0.25s ease;
}

.bet-modal-enter-from {
  opacity: 0;
  transform: scale(0.9) translateY(10px);
}

.bet-modal-leave-to {
  opacity: 0;
  transform: scale(0.95) translateY(-5px);
}
</style>

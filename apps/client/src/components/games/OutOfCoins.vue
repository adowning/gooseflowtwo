<script setup lang="ts">
import { useDebounceFn } from "@vueuse/core";
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useCountdownTimer } from "@/composables/useCountdownTimer";
import { apiClient } from "@/libs/orpc";
import { useModalsStore } from "@/stores/modal.store";
import { useNotificationStore } from "@/stores/notification.store";
import { useTransactionStore } from "@/stores/transaction.store";
import type {
  NetworkError,
  OutOfCoinsEmits,
  OutOfCoinsProps,
  PurchaseError,
  TimerDisplayColors,
} from "@/types/out-of-coins";

const transactionStore = useTransactionStore();

// Product type from API
interface Product {
  id: string;
  title: string;
  productType?: string;
  priceInCents: number;
  amountToReceiveInCredits: number;
  bonusTotalInCredits: number;
  totalDiscountInCents: number;
  bonusSpins: number;
  bestValue: boolean;
  url: string | null;
  isActive: boolean;
}

// Timer configuration
const TIMER_CONFIG = {
  duration: 960, // seconds
  autoStart: true,
  loop: true, // For testing purposes
} as const;

// Timer ring configuration
const TIMER_RING_CONFIG = {
  radius: 45,
  strokeWidth: 8,
  circumference: 2 * Math.PI * 45,
} as const;

// Animation configuration
const ANIMATION_CONFIG = {
  sparkles: {
    count: 40,
    sizeRange: [1, 3.5] as [number, number],
    durationRange: [2, 3.5] as [number, number],
  },
  stars: {
    count: 15,
    sizeRange: [20, 70] as [number, number],
    durationRange: [5, 10] as [number, number],
    images: ["star0.avif", "star1.avif", "star2.avif", "star3.avif"],
  },
} as const;

// Complete component configuration
const COMPONENT_CONFIG = {
  timer: TIMER_CONFIG,
  timerRing: TIMER_RING_CONFIG,
  animations: ANIMATION_CONFIG,
} as const;

// Timer color thresholds
const TIMER_COLOR_THRESHOLDS = {
  red: 10, // seconds
  yellow: 30, // seconds
} as const;

// Error messages
const ERROR_MESSAGES = {
  PURCHASE_FAILED: "Failed to process purchase. Please try again.",
  NETWORK_ERROR: "Network error. Please check your connection.",
  TIMER_ERROR: "Timer error occurred. Please refresh the page.",
  GENERIC_ERROR: "An unexpected error occurred.",
} as const;

// --- PROPS & EMITS ---
const props = defineProps<OutOfCoinsProps>();
const router = useRouter();
const emit = defineEmits<OutOfCoinsEmits>();

// --- COMPOSABLES ---

const modalsStore = useModalsStore();
const notificationStore = useNotificationStore();
const gameStore = useGameStore();
// --- REACTIVE STATE ---
const isSaleExpired = ref<boolean>(false);
const purchasedOfferId = ref<string | null>(null);
const sparklesHtml = ref<string>("");
const starsHtml = ref<string>("");
const hasError = ref<boolean>(false);
const errorMessage = ref<string>("");

// Confirmation modal state
const showConfirmation = ref<boolean>(false);
const selectedProduct = ref<Product | null>(null);
const products = ref<Product[]>([]);
const processingDeposit = ref<boolean>(false);
const target = ref<HTMLElement | null>(null);

// --- COUNTDOWN TIMER ---
const {
  remainingTime,
  formattedTime,
  start: startTimer,
  pause: pauseTimer,
  progress,
} = useCountdownTimer({
  duration: COMPONENT_CONFIG.timer.duration,
  autoStart: false, // We'll start it manually after initialization
  loop: COMPONENT_CONFIG.timer.loop,
  onTick: (_: number) => {
    // Timer tick logic handled by composable
  },
  onComplete: () => {
    isSaleExpired.value = true;
  },
});

// --- COMPUTED PROPERTIES ---
const timerRingOffset = computed((): number => {
  return COMPONENT_CONFIG.timerRing.circumference * (1 - progress.value);
});

const timerRingColor = computed((): TimerDisplayColors => {
  if (remainingTime.value <= TIMER_COLOR_THRESHOLDS.red) return "red";
  if (remainingTime.value <= TIMER_COLOR_THRESHOLDS.yellow) return "yellow";
  return "green";
});

// --- ERROR HANDLING ---
const handleError = (error: Error | PurchaseError | NetworkError, context: string): void => {
  console.error(`[OutOfCoins] Error in ${context}:`, error);

  hasError.value = true;

  if (error instanceof Error) {
    errorMessage.value = ERROR_MESSAGES.GENERIC_ERROR;
  } else if ("code" in error) {
    errorMessage.value = error.message || ERROR_MESSAGES.PURCHASE_FAILED;
  } else if ("status" in error) {
    errorMessage.value = ERROR_MESSAGES.NETWORK_ERROR;
  } else {
    errorMessage.value = ERROR_MESSAGES.GENERIC_ERROR;
  }

  // Auto-clear error after 5 seconds
  setTimeout(() => {
    hasError.value = false;
    errorMessage.value = "";
  }, 5000);
};

// --- METHODS ---
const clickClose = async (): Promise<void> => {
  if (target.value) {
    target.value.classList.add(`animate__animated`, "animate__bounceOut");
  }
  setTimeout(() => {
    console.log("closing OutOfCoins modal");
    // Close the modal properly via modals store
    modalsStore.close();
    // Also clear notifications if any
    notificationStore.notifications = [];
  }, 300);
};

// Select a product and show confirmation modal
const selectProduct = (product: Product): void => {
  selectedProduct.value = product;
  showConfirmation.value = true;
};

// Cancel confirmation - close modal and deselect
const cancelConfirmation = (): void => {
  showConfirmation.value = false;
  selectedProduct.value = null;
};

// Confirm deposit - call API
const confirmDeposit = async (): Promise<void> => {
  if (!selectedProduct.value || processingDeposit.value) return;

  try {
    processingDeposit.value = true;

    const initiateResult = await apiClient.wallet.initiateDeposit({
      productId: selectedProduct.value.id,
      paidAmount: selectedProduct.value.priceInCents,
      cashtag: "$user",
    });

    if (initiateResult.success && initiateResult.depositId) {
      // In development, deposit is auto-completed; only process if still pending
      if (initiateResult.status !== "completed") {
        const completeResult = await apiClient.wallet.processDeposit({
          depositId: initiateResult.depositId,
        });

        if (!completeResult.success) {
          handleError({ message: "Failed to complete deposit" } as PurchaseError, "confirmDeposit");
          return;
        }
      }

      const session = gameStore.gameSession;
      console.log("session", session);
      const gameName = session?.game?.name;
      const version = session?.game?.version;
      const developer = session?.game?.developer;
      await gameStore.dispatchLaunchGame(gameName!, developer!, version!);
      purchasedOfferId.value = selectedProduct.value.id;
      showConfirmation.value = false;

      await transactionStore.dispatchGetBalance();

      emit("purchase", purchasedOfferId.value);

      setTimeout(() => {
        clickClose();
      }, 1500);
    }
  } catch (error) {
    handleError(error as PurchaseError, "confirmDeposit");
    showConfirmation.value = false;
    selectedProduct.value = null;
  } finally {
    processingDeposit.value = false;
  }
};

// Fetch products from API
const fetchProducts = async (): Promise<void> => {
  try {
    const result = await apiClient.operators.getOperatorInfo();
    products.value = result?.products as Product[];
  } catch (error) {
    console.error("[OutOfCoins] Failed to fetch products:", error);
  }
};

// Format price for display
const formatPrice = (cents: number): string => {
  return `$${(cents / 100).toFixed(2)}`;
};

// Format credits for display
const formatCredits = (credits: number): string => {
  return credits.toLocaleString();
};

const generateSparkles = useDebounceFn((): void => {
  try {
    let html = "";
    const { count, sizeRange, durationRange } = COMPONENT_CONFIG.animations.sparkles;

    for (let i = 0; i < count; i++) {
      const size = Math.random() * (sizeRange[1] - sizeRange[0]) + sizeRange[0];
      const duration = Math.random() * (durationRange[1] - durationRange[0]) + durationRange[0];
      const delay = Math.random() * duration;

      html += `<div class="absolute rounded-full bg-white/40 animate-pulse" style="
        top: ${Math.random() * 100}%;
        left: ${Math.random() * 100}%;
        width: ${size}px;
        height: ${size}px;
        animation-duration: ${duration}s;
        animation-delay: ${delay}s;
      " aria-hidden="true"></div>`;
    }

    sparklesHtml.value = html;
  } catch (error) {
    handleError(error as Error, "generateSparkles");
  }
}, 100);

const generateStars = useDebounceFn((): void => {
  try {
    let html = "";
    const { count, sizeRange, durationRange, images } = COMPONENT_CONFIG.animations.stars;

    for (let i = 0; i < count; i++) {
      const starSrc = `https://gameui.cashflowcasino.com/public/images/stars/${images[Math.floor(Math.random() * images.length)]}`;
      const size = Math.random() * (sizeRange[1] - sizeRange[0]) + sizeRange[0];
      const duration = Math.random() * (durationRange[1] - durationRange[0]) + durationRange[0];
      const delay = Math.random() * duration;

      html += `<img
        src="${starSrc}"
        class="absolute animate-spin"
        style="
          top: ${Math.random() * 100}%;
          left: ${Math.random() * 100}%;
          width: ${size}px;
          height: ${size}px;
          animation-duration: ${duration}s;
          animation-delay: -${delay}s;
        "
        alt=""
        aria-hidden="true"
        loading="lazy"
      />`;
    }

    starsHtml.value = html;
  } catch (error) {
    handleError(error as Error, "generateStars");
  }
}, 100);

// --- LIFECYCLE HOOKS ---
onMounted(async (): Promise<void> => {
  try {
    console.log("[OutOfCoins] Component mounted, initializing...");

    // Fetch products from API
    await fetchProducts();

    // Generate animations
    generateSparkles();
    generateStars();

    // Start timer after a brief delay to ensure DOM is ready
    await nextTick();
    startTimer();

    console.log("[OutOfCoins] Component initialization complete");
  } catch (error) {
    handleError(error as Error, "onMounted");
  }
});

onUnmounted((): void => {
  console.log("[OutOfCoins] Component unmounted, cleaning up...");
});

// --- WATCHERS ---
watch(
  isSaleExpired,
  (newValue: boolean): void => {
    console.log("[OutOfCoins] Sale expired state changed:", newValue);

    if (newValue) {
      pauseTimer();
    }
  },
  { immediate: false },
);

// --- KEYBOARD NAVIGATION ---
const handleKeydown = (event: KeyboardEvent): void => {
  if (event.key === "Escape") {
    clickClose();
  }
};

// Add keyboard listener when component mounts
onMounted((): void => {
  document.addEventListener("keydown", handleKeydown);
});

onUnmounted((): void => {
  document.removeEventListener("keydown", handleKeydown);
});
</script>

<template>
  <div
    id="target"
    ref="target"
    class="nine-slice-background relative w-full max-w-sm mx-auto p-2 text-white overflow-hidden animate__animated animate__fadeIn animate_faster"
  >
    <div class="absolute inset-0 z-10 overflow-hidden" v-html="starsHtml"></div>

    <!-- Main Content -->
    <div class="relative z-20 flex flex-col items-center text-center">
      <!-- Sale View -->
      <div
        v-if="!isSaleExpired"
        class="flex flex-col items-center justify-center min-h-[400px] gap-1"
      >
        <div class="mb-1">
          <h1 class="game-title text-4xl text-center py-1 tracking-wide">INSTANT SALE!</h1>
        </div>

        <!-- Timer -->
        <div class="countdown absolute w-26 h-26 mt-4 z-20 mx-auto">
          <svg class="w-full h-full absolute" viewBox="0 0 100 100">
            <circle
              class="text-purple-800/50"
              stroke-width="8"
              stroke="currentColor"
              fill="currentColor"
              r="45"
              cx="50"
              cy="50"
            />
            <circle
              class="timer-ring"
              :class="timerRingColor"
              stroke-width="10"
              stroke-linecap="round"
              stroke="currentColor"
              fill="#c74dff"
              r="45"
              cx="50"
              cy="50"
              transform="rotate(-90 50 50)"
              :style="{ strokeDashoffset: timerRingOffset }"
            />
          </svg>
          <div
            class="relative w-full bg-transparent h-full flex flex-col items-center justify-center onacona"
          >
            <p class="text-xs text-white uppercase tracking-wider pb-0 mb-0 leading-none">Offer</p>
            <p class="text-xs text-white uppercase tracking-wider pb-2 mb-0 leading-none">
              Expires
            </p>
            <span class="text-3xl font-bold text-white leading-none">{{ formattedTime }}</span>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-8 w-full">
          <button
            v-for="product in products"
            :key="product.id"
            :disabled="!!purchasedOfferId"
            :class="{ 'opacity-50': purchasedOfferId && purchasedOfferId !== product.id }"
            class="offer-card relative p-3 flex flex-col items-center justify-between aspect-square bg-center bg-contain bg-no-repeat transition-opacity duration-300"
            style="margin-bottom: 18px"
            :style="{ backgroundImage: `url('/images/games/coins_buyitem_background.webp')` }"
            @click="selectProduct(product)"
          >
            <div
              v-if="purchasedOfferId === product.id"
              class="absolute inset-0 bg-black/60 flex items-center justify-center rounded-xl z-10"
            >
              <img src="/images/games/purchased.webp" alt="Purchased" class="w-20 h-auto" />
            </div>

            <div class="flex flex-col items-center justify-center flex-grow">
              <img
                :src="product.url || '/images/games/coins_buyitem_2.webp'"
                :alt="product.title"
                class="drop-shadow-lg h-20 w-auto object-contain"
              />
              <p class="text-lg font-bold mt-1">
                {{ formatCredits(product.amountToReceiveInCredits + product.bonusTotalInCredits) }}
              </p>
            </div>

            <div
              class="w-full h-10 bg-center bg-contain bg-no-repeat flex items-center justify-center"
              style="
                background-image: url(&quot;https://gameui.cashflowcasino.com/public/images/games/green-button.webp&quot;);
              "
            >
              <p class="text-base font-bold text-white pt-1">
                {{ formatPrice(product.priceInCents) }}
              </p>
            </div>
          </button>
        </div>
      </div>
      <div v-else>
        <CashflowContainer title="Offer Expired">
          <div class="min-w-[440px] flex flex-col gap-2 m-auto">
            <GlassButton
              color="green"
              class="flex justify-center m-auto max-w-[140px] px-8"
              @click="router.push('/')"
            >
              Go home
            </GlassButton>

            <GlassButton
              color="green"
              class="flex px-8 justify-center m-auto max-w-[140px]"
              @click="router.push('/shop')"
            >
              Go Deposit
            </GlassButton>
          </div>
        </CashflowContainer>
      </div>
      <div v-if="!isSaleExpired" class="ooc flex w-50 flex-col">
        <GlassButton id="closeButton" color="green" @click="clickClose()"> Go Store </GlassButton>
      </div>
    </div>
    <!-- Confirmation Modal -->
    <div
      v-if="showConfirmation"
      class="fixed inset-0 z-50 flex items-center w-full px-4 mx-auto justify-center bg-black/70"
    >
      <CashflowContainer title="Confirm Purchase">
        <!-- <div class="bg-gradient-to-b from-purple-900 to-purple-950 rounded-2xl p-6 max-w-sm w-full mx-4 border border-purple-500/30 shadow-2xl"> -->
        <!-- <h2 class="text-2xl font-bold text-center text-white mb-4">Confirm Purchase</h2> -->

        <div v-if="selectedProduct" class="text-center mb-6">
          <p class="text-xl font-bold text-purple-200 mb-2">{{ selectedProduct.title }}</p>
          <p class="text-3xl font-bold text-yellow-400 mb-1">
            {{
              formatCredits(
                selectedProduct.amountToReceiveInCredits + selectedProduct.bonusTotalInCredits,
              )
            }}
            Credits
          </p>
          <p class="text-xl onacona text-green-400">
            {{ formatPrice(selectedProduct.priceInCents) }}
          </p>
          <p v-if="selectedProduct.bonusSpins > 0" class="text-sm text-purple-300 mt-2">
            + {{ selectedProduct.bonusSpins }} Bonus Spins
          </p>
        </div>

        <div class="flex gap-4">
          <!-- <button class="flex-1 py-3 px-4 rounded-full bg-gray-600 shover:bg-gray-500 text-white font-bold transition-colors" :disabled="procesingDeposit" @click="cancelConfirmation">Cancel</button> -->

          <GlassButton
            color="red"
            class="flex px-8 justify-center m-auto max-w-[140px]"
            @click="cancelConfirmation"
          >
            Cancel
          </GlassButton>

          <GlassButton
            color="green"
            class="flex px-8 justify-center m-auto max-w-[140px]"
            @click="confirmDeposit"
          >
            Deposit
          </GlassButton>
          <!-- <button
            class="flex-1 py-3 px-4 rounded-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white font-bold transition-colors"
            :disabled="processingDeposit"
            @click="confirmDeposit"
          >
            {{ processingDeposit ? 'Processing...' : 'Confirm' }}
          </button> -->
        </div>
        <!-- </div> -->
      </CashflowContainer>
    </div>
  </div>
</template>

<style>
.ooc {
  font-family: "Onacona", sans-serif;
}

.nine-slice-background {
  border: 20px solid transparent;
  border-image-source: url("https://gameui.cashflowcasino.com/futex-cell.avif");
  border-image-slice: 40 fill;
  border-image-repeat: stretch;
  background-color: #1e0a47;
}

.ooc {
  border-image-source: url("https://gameui.cashflowcasino.com/public/images/games/outofcoins.webp");
  height: 80px;
  width: 50%;
}

@font-face {
  font-family: "Onacona";
  src: url("https://gameui.cashflowcasino.com/Onacona.ttf") format("truetype");
}

.game-title {
  font-family: "Onacona", sans-serif;
  -webkit-text-stroke: 1px #fff;
  color: #ffc700;
  background: linear-gradient(180deg, #ffd700, #ffa700);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  position: relative;
  overflow: hidden;
  animation: titleGlow 2s ease-in-out infinite alternate;
  transform-origin: center;
}

.game-title::after {
  content: "";
  position: absolute;
  top: 0;
  left: -150%;
  width: 70%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.6), transparent);
}

@keyframes pulse {
  0%,
  100% {
    opacity: 0.8;
    transform: scale(0.9);
  }
  50% {
    opacity: 0.2;
    transform: scale(1.1);
  }
}

@keyframes animate-star {
  0% {
    transform: scale(0.2) rotate(0deg);
    opacity: 0;
  }
  50% {
    opacity: 1;
  }
  100% {
    transform: scale(1.2) rotate(180deg);
    opacity: 0;
  }
}

@keyframes titleGlow {
  0% {
    filter: drop-shadow(0 0 4px rgba(255, 215, 0, 0.6));
    text-shadow: 0 0 5px rgba(255, 215, 0, 0.4);
  }
  100% {
    filter: drop-shadow(0 0 8px rgba(255, 215, 0, 0.9));
    text-shadow: 0 0 10px rgba(255, 215, 0, 0.7);
  }
}

.timer-ring {
  stroke-dasharray: 283;
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 1s linear;
}
</style>

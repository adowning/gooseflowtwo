<script setup lang="ts">
import { storeToRefs } from "pinia";
import { computed, onMounted, ref } from "vue";
import { useCashierStore } from "@/stores/cashier";

const { players } = storeToRefs(useCashierStore());

// Components
import BundleSelection from "@/components/cashier/BundleSelection.vue";
import CashCalculator from "@/components/cashier/CashCalculator.vue";
import Confirmation from "@/components/cashier/Confirmation.vue";
import CreditCardEntry from "@/components/cashier/CreditCardEntry.vue";
import PlayerSelection from "@/components/cashier/PlayerSelection.vue";
import Receipt from "@/components/cashier/Receipt.vue";
import TransactionSuccess from "@/components/cashier/TransactionSuccess.vue";
import { useModalsStore } from "@/stores/modal.store";

const stars = ref<any[]>([]);
const store = useCashierStore();
const router = useRouter();
const modalsStore = useModalsStore();

// Generate stars on mount
onMounted(async () => {
  await store.fetchPlayers();
  /* Stars Logic */
  const starCount = 10; // Maintain ~20-25 stars on screen

  // Initialize stars pool
  for (let i = 0; i < starCount; i++) {
    stars.value.push({
      id: i,
      top: 0,
      left: 0,
      size: 0,
      src: "",
      animClass: "",
      visible: false,
    });
  }

  // Function to start a single star's lifecycle
  const animateStar = (index: number) => {
    const star = stars.value[index];

    // 1. Randomize Position & Appearance
    star.top = Math.random() * 100;
    star.left = Math.random() * 100;

    const sizeMultiplier = Math.random() > 0.8 ? 3 : Math.random() > 0.6 ? 2 : 1;
    star.size = (5 + Math.random() * 10) * sizeMultiplier;

    // Random star image & Type Determination
    const starTypes = [
      "https://gameui.cashflowcasino.com/public/stars/star2.avif",
      "https://gameui.cashflowcasino.com/public/stars/star1.avif",
      "https://gameui.cashflowcasino.com/public/stars/star3.avif",
    ];

    const typeIndex = Math.floor(Math.random() * starTypes.length);
    star.src = starTypes[typeIndex];

    // 2. Select Animation and Duration based on Type
    // Type 0,1 (<2) -> Fast Spin In/Out (2s)
    // Type 2,3 (>=2) -> Slow Bloat & Spin (8s)
    let animName = "";
    let duration = 0;

    if (typeIndex < 2) {
      animName = "star-fast";
      duration = 2000;
    } else {
      animName = "star-slow";
      duration = 8000;
    }

    // 3. Reset Animation
    star.visible = false;
    star.animClass = "";

    // Force DOM update to reset animation, then start it
    setTimeout(() => {
      star.visible = true;
      star.animClass = animName;

      // 4. Schedule next run based on animation duration + random delay
      // We add a variable delay (0-5s) to spacing
      const nextDelay = Math.random() * 8000;

      setTimeout(() => {
        animateStar(index);
      }, duration + nextDelay);
    }, 50);
  };

  // Start the loops with staggered initial starts
  stars.value.forEach((_, index) => {
    setTimeout(() => {
      animateStar(index);
    }, Math.random() * 8000); // Initial random stagger
  });
});

const currentViewComponent = computed(() => {
  switch (store.currentStep) {
    case "identify":
      return PlayerSelection;
    case "bundle":
      return BundleSelection;
    case "confirm":
      return Confirmation;
    case "card":
      return CreditCardEntry;
    case "cash":
      return CashCalculator;
    case "success":
      return TransactionSuccess;
    case "receipt":
      return Receipt;
    default:
      return PlayerSelection;
  }
});

const balanceColorClass = computed(() => {
  const bal = store.operatorBalance;
  if (bal < 0) return "text-red-500 animate-pulse text-glow-red";
  if (bal < 100) return "text-red-500";
  if (bal < 500) return "text-accent-yellow";
  return "text-accent-white";
});

async function goHome() {
  modalsStore.close();
  await router.push("/home");
}
</script>

<template>
  <div
    id="app"
    class="relative h-screen w-full flex flex-col max-w-[480px] mx-auto bg-[#020618] shadow-2xl overflow-hidden"
  >
    <!-- Background Stars (Rendered once, fixed behind content) -->
    <div class="absolute inset-0 overflow-hidden pointer-events-none z-0">
      <div
        class="absolute bottom-20 z-0 w-full h-1/5 overflow-hidden rotate-180 pointer-events-none text-primary"
      >
        <svg
          viewBox="0 0 1440 181"
          preserveAspectRatio="none"
          class="w-full h-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <mask id="path-1-inside-1_footer" fill="white">
            <path d="M0 0H1440V181H0V0Z"></path>
          </mask>
          <path d="M0 0H1440V181H0V0Z" fill="url(#paint0_linear_footer)" fill-opacity="0.22"></path>
          <path
            d="M0 2H1440V-2H0V2Z"
            fill="url(#paint1_linear_footer)"
            mask="url(#path-1-inside-1_footer)"
          ></path>
          <defs>
            <linearGradient
              id="paint0_linear_footer"
              x1="720"
              y1="0"
              x2="720"
              y2="181"
              gradientUnits="userSpaceOnUse"
            >
              <stop stop-color="currentColor"></stop>
              <stop offset="1" stop-color="currentColor" stop-opacity="0"></stop>
            </linearGradient>
            <linearGradient
              id="paint1_linear_footer"
              x1="0"
              y1="90.5"
              x2="1440"
              y2="90.5"
              gradientUnits="userSpaceOnUse"
            >
              <stop stop-color="currentColor" stop-opacity="0"></stop>
              <stop offset="0.395" stop-color="currentColor"></stop>
              <stop offset="1" stop-color="currentColor" stop-opacity="0"></stop>
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div
        v-for="(star, index) in stars"
        :key="index"
        class="absolute opacity-60"
        :style="{
          top: star.top + '%',
          left: star.left + '%',
          width: star.size + 'px',
          height: star.size + 'px',
          animationDelay: star.delay + 's',
        }"
      >
        <img
          :src="star.src"
          class="w-full h-full object-contain"
          :class="star.animClass"
          style="filter: drop-shadow(0 0 5px rgba(255, 255, 255, 0.3))"
        />
      </div>
    </div>

    <!-- Header -->
    <div
      v-if="store.currentStep !== 'success' && store.currentStep !== 'receipt'"
      class="flex items-center px-6 pt-6 pb-2 justify-between z-50 shrink-0 h-16 relative"
    >
      <button
        @click="store.goBack()"
        class="flex size-10 items-center justify-center rounded-full bg-white/5 hover:bg-white/10 active:scale-95 transition-all backdrop-blur-md"
      >
        <span class="material-symbols-outlined text-white">arrow_back_ios_new</span>
      </button>

      <div class="flex items-center gap-2 backdrop-blur-md px-3 py-1 rounded-full bg-black/20">
        <div
          :class="[
            'size-6 rounded-full flex items-center justify-center text-[10px] font-bold border transition-all',
            store.currentStep === 'identify'
              ? 'bg-primary border-primary text-white shadow-[0_0_10px_rgba(0,112,255,0.4)]'
              : store.history.includes('identify') && store.currentStep !== 'identify'
                ? 'bg-primary border-primary text-white'
                : 'bg-transparent border-white/20 text-white/40',
          ]"
        >
          <span
            v-if="store.history.includes('identify') && store.currentStep !== 'identify'"
            class="material-symbols-outlined text-xs"
            >check</span
          >
          <span v-else>1</span>
        </div>
        <div class="w-4 h-0.5 bg-white/10"></div>
        <div
          :class="[
            'size-6 rounded-full flex items-center justify-center text-[10px] font-bold border transition-all',
            store.currentStep === 'bundle'
              ? 'bg-primary border-primary text-white shadow-[0_0_10px_rgba(0,112,255,0.4)]'
              : store.history.includes('bundle') &&
                  store.currentStep !== 'bundle' &&
                  store.currentStep !== 'identify'
                ? 'bg-primary border-primary text-white'
                : 'bg-transparent border-white/20 text-white/40',
          ]"
        >
          <span
            v-if="
              store.history.includes('bundle') &&
              store.currentStep !== 'bundle' &&
              store.currentStep !== 'identify'
            "
            class="material-symbols-outlined text-xs"
            >check</span
          >
          <span v-else>2</span>
        </div>
        <div class="w-4 h-0.5 bg-white/10"></div>
        <div
          :class="[
            'size-6 rounded-full flex items-center justify-center text-[10px] font-bold border transition-all',
            ['confirm', 'card', 'cash'].includes(store.currentStep)
              ? 'bg-primary border-primary text-white shadow-[0_0_10px_rgba(0,112,255,0.4)]'
              : 'bg-transparent border-white/20 text-white/40',
          ]"
        >
          3
        </div>
      </div>

      <div class="flex size-10 items-center justify-end">
        <!-- <span class="material-symbols-outlined text-white/50">help_outline</span> -->
        <img
          src="/images/layout/home.webp"
          alt="Home"
          class="w-full h-full object-contain"
          @click="goHome"
        />
      </div>
    </div>

    <!-- Dynamic Content -->
    <transition name="fade" mode="out-in">
      <div v-if="players" class="flex-1 overflow-hidden flex flex-col relative w-full z-10">
        <component :is="currentViewComponent"></component>
      </div>
    </transition>

    <!-- Secure Footer (Revised with SVG Background) -->
    <div class="relative shrink-0 z-40 border-t border-white/5">
      <!-- Inverted Header SVG as Footer Background (Glow Effect) -->
      <!-- <div
        class="absolute inset-0 w-full h-full overflow-hidden rotate-180 pointer-events-none text-primary z-0"
      >
        <svg
          viewBox="0 0 1440 181"
          preserveAspectRatio="none"
          class="w-full h-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <mask id="path-1-inside-1_footer" fill="white">
            <path d="M0 0H1440V181H0V0Z"></path>
          </mask>
          <path
            d="M0 0H1440V181H0V0Z"
            fill="url(#paint0_linear_footer)"
            fill-opacity="0.22"
          ></path>
          <path
            d="M0 2H1440V-2H0V2Z"
            fill="url(#paint1_linear_footer)"
            mask="url(#path-1-inside-1_footer)"
          ></path>
          <defs>
            <linearGradient
              id="paint0_linear_footer"
              x1="720"
              y1="0"
              x2="720"
              y2="181"
              gradientUnits="userSpaceOnUse"
            >
              <stop stop-color="currentColor"></stop>
              <stop
                offset="1"
                stop-color="currentColor"
                stop-opacity="0"
              ></stop>
            </linearGradient>
            <linearGradient
              id="paint1_linear_footer"
              x1="0"
              y1="90.5"
              x2="1440"
              y2="90.5"
              gradientUnits="userSpaceOnUse"
            >
              <stop stop-color="currentColor" stop-opacity="0"></stop>
              <stop offset="0.395" stop-color="currentColor"></stop>
              <stop
                offset="1"
                stop-color="currentColor"
                stop-opacity="0"
              ></stop>
            </linearGradient>
          </defs>
        </svg>
      </div> -->

      <!-- Backdrop Fill -->
      <div class="absolute inset-0 bg-background-deeper/90 backdrop-blur-md -z-10"></div>

      <!-- Footer Content -->
      <div class="flex justify-between items-center pb-6 pt-4 px-6 relative z-10 h-20">
        <div class="absolute bottom-4 left-6">
          <img
            src="https://gameui.cashflowcasino.com/public/logo.png"
            alt="Logo"
            class="h-12 w-auto object-contain opacity-80"
          />
        </div>

        <div class="flex flex-col items-end ml-auto">
          <div class="text-xs font-bold font-mono tracking-tight" :class="balanceColorClass">
            {{ Math.floor(store.operatorBalance) }}
          </div>
          <span class="text-[9px] text-text-muted uppercase tracking-widest">{{
            store.cashierName
          }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

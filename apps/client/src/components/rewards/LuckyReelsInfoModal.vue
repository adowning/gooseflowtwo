<template>
  <div
    class="starry-bg relative w-full max-w-[420px] h-full max-h-[900px] rounded-[1.5rem] border-2 casino-border-glow overflow-hidden flex flex-col shadow-2xl transition-transform duration-300 pb-10"
  >
    <!-- Animated Background Layers -->
    <div class="absolute inset-0 z-0 overflow-hidden" v-html="starsHtml"></div>
    <div class="absolute inset-0 z-0 overflow-hidden" v-html="sparklesHtml"></div>

    <!-- Static Glowing Stars -->
    <div class="glowing-star" style="top: 15%; left: -20px; transform: scale(0.6)"></div>
    <div class="glowing-star" style="top: 40%; right: -30px; transform: scale(0.8)"></div>
    <div class="glowing-star" style="bottom: 10%; left: 30%; transform: scale(0.5)"></div>

    <!-- Floating elements (Background) -->
    <div class="absolute inset-0 overflow-hidden pointer-events-none z-0">
      <div class="absolute top-1/4 left-4 text-3xl opacity-50 blur-[2px] transform -rotate-12">
        🪙
      </div>
      <div class="absolute bottom-1/4 right-4 text-5xl opacity-80 drop-shadow-lg">🪙</div>
      <div class="absolute bottom-8 left-6 text-4xl opacity-70 transform rotate-45">💵</div>
      <div class="absolute top-[10%] left-[85%] text-2xl opacity-60 drop-shadow-sm">🪙</div>
    </div>

    <!-- Header -->
    <div class="relative pt-10 text-center z-10 w-full flex flex-col items-center shrink-0">
      <div class="absolute top-0 right-1 z-20">
        <img
          src="/images/common/close.webp"
          @click="modalsStore.close()"
          class="w-10 h-10 cursor-pointer hover:scale-110 active:scale-95 transition-transform brightness-125 drop-shadow-lg"
        />
      </div>
      <h2 class="game-title text-[48px] leading-[1.05] tracking-wide text-center uppercase">
        Lucky Reels
      </h2>
      <p class="text-white text-[16px] mt-6 font-bold px-8 leading-snug">
        Trigger with purchases, win up to 100% back on one!
      </p>
    </div>

    <!-- Scrollable Content -->
    <div
      class="flex-1 overflow-y-auto custom-scrollbar no-scrollbar flex flex-col relative z-10 pt-4"
    >
      <!-- Card 1: Purchase Progress using CashflowContainer -->
      <div class="mx-5 mb-8">
        <CashflowContainer
          title=""
          :solidBackground="true"
          :animate-shine="true"
          padding="2rem 2rem 2rem 2rem"
        >
          <div class="flex flex-col gap-2">
            <h3 class="text-white font-black text-[15px] uppercase tracking-wide">
              Purchase {{ progressTotal }} times (${{ purchaseAmount }}+)
            </h3>
            <div class="flex items-center gap-4">
              <div class="text-3xl relative shrink-0">
                💵<span class="absolute -bottom-2 -right-2 text-xl drop-shadow-sm">🪙</span>
              </div>
              <div class="flex-1 gap-1">
                <div class="flex gap-2 mb-3">
                  <div
                    v-for="i in progressTotal"
                    :key="i"
                    class="h-4 flex-1 rounded-sm border border-white/30"
                    :class="i <= progressDone ? 'bg-[#f9008d]' : 'bg-[#130f2c]'"
                  ></div>
                </div>
                <div class="flex justify-between items-center w-full pt-1">
                  <span class="text-blue-400 font-black text-[12px] uppercase tracking-wider">{{
                    progressStatusLabel
                  }}</span>
                  <span
                    class="text-orange-300 font-black italic text-[12px] uppercase tracking-wider"
                    >{{ lockedLabel }}</span
                  >
                </div>
              </div>
            </div>
          </div>
        </CashflowContainer>
      </div>

      <!-- Reel Section using CashflowContainer -->
      <div class="mx-3 mb-10">
        <CashflowContainer
          title=""
          :solidBackground="true"
          :animate-shine="true"
          padding="2rem .5rem 1rem .5rem"
        >
          <div class="flex flex-col gap-1">
            <h3 class="text-white font-black text-[15px] mb-6 tracking-wide uppercase">
              Trigger Lucky Reels!
            </h3>

            <div
              class="relative h-[220px] overflow-hidden rounded-xl bg-black/40 border border-white/10 shadow-inner"
            >
              <!-- Left Side Fade / Labels -->
              <div
                class="absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-black/80 via-black/40 to-transparent z-20 pointer-events-none"
              ></div>

              <!-- Labels -->
              <div
                class="absolute left-0 inset-y-0 w-32 flex flex-col justify-around z-30 font-black italic text-[9px] uppercase leading-tight tracking-wider text-white px-3 py-6"
              >
                <div class="mb-4">YOUR<br />QUALIFIED<br />PURCHASES</div>
                <div>YOU<br />GET BACK</div>
              </div>

              <!-- Indicator Arrows -->
              <div
                class="absolute left-[50%] -translate-x-1/2 top-0 z-40 text-[#ffaa00] text-xl transform rotate-180 material-symbols-outlined drop-shadow-[0_0_8px_rgba(255,170,0,0.6)]"
                style="font-variation-settings: &quot;FILL&quot; 1"
              >
                change_history
              </div>
              <div
                class="absolute left-[50%] -translate-x-1/2 bottom-0 z-40 text-[#ffaa00] text-xl material-symbols-outlined drop-shadow-[0_0_8px_rgba(255,170,0,0.6)]"
                style="font-variation-settings: &quot;FILL&quot; 1"
              >
                change_history
              </div>

              <!-- Reels Content -->
              <div class="absolute inset-0 pl-42 flex flex-col justify-between py-6">
                <!-- Top Reel (Purchases) -->
                <div class="reel-track-forward flex gap-3 h-[80px] pl-6">
                  <div
                    v-for="i in 5"
                    :key="`p-${i}`"
                    class="reel-card-purchase shrink-0 w-[100px] bg-[#1a1635] rounded-xl border border-white/10 flex flex-col items-center justify-center p-2"
                  >
                    <span class="text-white/60 text-[10px] font-bold mb-1 uppercase"
                      >{{ i }}{{ getOrdinal(i) }} purchase</span
                    >
                    <div class="text-2xl relative">
                      💵<span class="absolute -bottom-1 -right-1 text-[10px]">🪙</span>
                    </div>
                  </div>
                </div>

                <!-- Bottom Reel (Percentages) -->
                <div class="reel-track-reverse flex gap-3 h-[60px]">
                  <div
                    v-for="pct in reelPercentages"
                    :key="`pct-${pct}`"
                    class="reel-card-percent shrink-0 w-[100px] rounded-xl border border-white/10 flex items-center justify-center p-2"
                    :class="getPercentBg(pct)"
                  >
                    <span class="text-white font-black text-2xl drop-shadow-md">{{ pct }}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CashflowContainer>
      </div>

      <!-- Footer Links & Button -->
      <div class="mt-auto flex flex-col items-center z-10 px-8 gap-6 pb-4">
        <div
          class="bg-white/10 border border-white/20 rounded-md py-2 px-6 text-white text-[13px] font-bold backdrop-blur-sm"
        >
          Ends in {{ timerText }}
        </div>
        <button
          @click="openShop"
          class="w-full bg-[#f9008d] hover:bg-[#d60079] text-white font-black py-5 rounded-full transition-all shadow-[0_4px_20px_rgba(249,0,141,0.5)] text-[18px] tracking-wide uppercase active:scale-95"
        >
          OPEN STORE
        </button>
        <button
          @click="modalsStore.open('luckyReelsInfo')"
          class="text-[#7c83fd] text-[14px] font-bold underline hover:text-[#a5aafd] transition-colors"
        >
          How it works
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useDebounceFn } from "@vueuse/core";
import { computed, onMounted, ref } from "vue";
import CashflowContainer from "@/components/common/CashflowContainer.vue";
import { useModalsStore } from "@/stores/modal.store";
import { useVipStore } from "@/stores/vip.store";

const modalsStore = useModalsStore();
const rewardsStore = useVipStore();

const progressDone = computed(() => rewardsStore.rewardsData?.luckyReels?.progressDone ?? 0);
const progressTotal = computed(() => rewardsStore.rewardsData?.luckyReels?.progressTotal ?? 5);
const progressStatusLabel = computed(
  () => rewardsStore.rewardsData?.luckyReels?.progressStatusLabel || "Done 0/5",
);
const lockedLabel = computed(
  () => rewardsStore.rewardsData?.luckyReels?.lockedLabel || "Reels Locked",
);
const purchaseAmount = computed(
  () => rewardsStore.rewardsData?.luckyReels?.purchaseAmount || "19.99",
);
const reelPercentages = computed(
  () => rewardsStore.rewardsData?.luckyReels?.reelPercentages || [10, 20, 30, 40, 50],
);
const timerText = computed(
  () => rewardsStore.rewardsData?.luckyReels?.timerText || "09 H 16 M 01 S",
);

const openShop = () => {
  modalsStore.close();
  modalsStore.open("shop");
};

const getOrdinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
};

const getPercentBg = (pct: number) => {
  if (pct === 10) return "bg-gradient-to-br from-[#4a148c] to-[#7b1fa2]";
  if (pct === 20) return "bg-gradient-to-br from-[#880e4f] to-[#c2185b]";
  if (pct === 30) return "bg-gradient-to-br from-[#0d47a1] to-[#1976d2]";
  if (pct === 40) return "bg-gradient-to-br from-[#006064] to-[#0097a7]";
  return "bg-gradient-to-br from-[#1b5e20] to-[#388e3c]";
};

// Animation Logic from DailyRewardsModal
const starsHtml = ref("");
const sparklesHtml = ref("");

const ANIMATION_CONFIG = {
  sparkles: {
    count: 30,
    sizeRange: [1, 3] as [number, number],
    durationRange: [2, 4] as [number, number],
  },
  stars: {
    count: 12,
    sizeRange: [20, 50] as [number, number],
    durationRange: [6, 12] as [number, number],
    images: ["star0.avif", "star1.avif", "star2.avif", "star3.avif"],
  },
};

const generateSparkles = useDebounceFn((): void => {
  let html = "";
  const { count, sizeRange, durationRange } = ANIMATION_CONFIG.sparkles;
  for (let i = 0; i < count; i++) {
    const size = Math.random() * (sizeRange[1] - sizeRange[0]) + sizeRange[0];
    const duration = Math.random() * (durationRange[1] - durationRange[0]) + durationRange[0];
    const delay = Math.random() * duration;
    html += `<div class="absolute rounded-full bg-white/30 animate-pulse" style="
      top: ${Math.random() * 100}%;
      left: ${Math.random() * 100}%;
      width: ${size}px;
      height: ${size}px;
      animation-duration: ${duration}s;
      animation-delay: ${delay}s;
    " aria-hidden="true"></div>`;
  }
  sparklesHtml.value = html;
}, 100);

const generateStars = useDebounceFn((): void => {
  let html = "";
  const { count, sizeRange, durationRange, images } = ANIMATION_CONFIG.stars;
  for (let i = 0; i < count; i++) {
    const starSrc = `https://gameui.cashflowcasino.com/public/images/stars/${images[Math.floor(Math.random() * images.length)]}`;
    const size = Math.random() * (sizeRange[1] - sizeRange[0]) + sizeRange[0];
    const duration = Math.random() * (durationRange[1] - durationRange[0]) + durationRange[0];
    const delay = Math.random() * duration;
    html += `<img src="${starSrc}" class="absolute animate-spin opacity-40" style="
        top: ${Math.random() * 100}%;
        left: ${Math.random() * 100}%;
        width: ${size}px;
        height: ${size}px;
        animation-duration: ${duration}s;
        animation-delay: -${delay}s;
      " alt="" aria-hidden="true" />`;
  }
  starsHtml.value = html;
}, 100);

onMounted(() => {
  generateSparkles();
  generateStars();
});
</script>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}

.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.05);
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.2);
  border-radius: 4px;
}

/* @import url('https://fonts.googleapis.com/css2?family=Prosto+One&display=swap'); */

@font-face {
  font-family: "Onacona";
  src: url("https://gameui.cashflowcasino.com/Onacona.ttf") format("truetype");
}

.starry-bg {
  font-family: "Roboto";
  font-weight: 900;
  background: linear-gradient(
    135deg,
    rgba(17, 0, 36, 0.98) 0%,
    rgba(9, 9, 121, 0.8) 50%,
    rgba(176, 38, 255, 0.2) 100%
  );
  backdrop-filter: blur(10px);
}

.casino-border-glow {
  --neon-color: #c74dff;
  box-shadow:
    0 0 5px var(--neon-color),
    0 0 15px var(--neon-color),
    inset 0 0 10px var(--neon-color);
  border-color: white !important;
}

.glowing-star {
  position: absolute;
  width: 150px;
  height: 150px;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0) 60%);
  border-radius: 50%;
  pointer-events: none;
}

/* Reel Animations */
.reel-track-forward {
  animation: slide-ping-pong 6s ease-in-out infinite alternate;
}

.reel-track-reverse {
  animation: slide-ping-pong 6s ease-in-out infinite alternate-reverse;
}

@keyframes slide-ping-pong {
  0% {
    transform: translateX(0);
  }

  100% {
    transform: translateX(-220px);
  }
}

.reel-card-purchase {
  box-shadow: inset 0 0 10px rgba(0, 0, 0, 0.5);
}

.reel-card-percent {
  box-shadow: 0 0 15px rgba(255, 255, 255, 0.1);
}

@font-face {
  font-family: "Onacona";
  src: url("https://gameui.cashflowcasino.com/Onacona.ttf") format("truetype");
}

.game-title {
  font-family: "Onacona", cursive;
  -webkit-text-stroke: 1px #fff;
  color: #ffc700;
  line-clamp: 1;
  background: linear-gradient(180deg, #ffd700, #ffa700);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  position: relative;
  overflow: hidden;
  animation: titleGlow 2s ease-in-out infinite alternate;
  transform-origin: center;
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
</style>

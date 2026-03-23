<template>
  <CashflowContainer
    title="DAILY PLAYBACK"
    :shine="false"
    :enlarge="false"
    padding="0"
    class="relative w-full max-w-[400px] h-[90%] flex flex-col shrink-0"
  >
    <!-- Background Area -->
    <div class="absolute inset-0 z-0 overflow-hidden rounded-[16px]">
      <div class="absolute inset-0" v-html="starsHtml"></div>
      <div class="absolute inset-0" v-html="sparklesHtml"></div>
      <div class="glowing-star" style="top: 10%; left: -20px; transform: scale(0.6)"></div>
      <div class="glowing-star" style="bottom: 15%; right: -30px; transform: scale(0.8)"></div>
    </div>

    <!-- Close Button -->
    <img
      src="/images/common/close.webp"
      @click="modalsStore.close()"
      class="absolute top-4 right-4 w-8 h-8 z-50 cursor-pointer hover:scale-110 active:scale-95 transition-transform brightness-125 drop-shadow-lg"
    />

    <!-- Content Body -->
    <div
      class="relative flex-1 flex flex-col w-full overflow-y-auto custom-scrollbar z-10 p-6 pb-8 gap-8 pt-12"
    >
      <div class="flex flex-col items-center mb-4 gap-6 pb-9">
        <div class="w-24 h-24 relative mb-2">
          <img
            src="/images/shop/shopcoin.avif"
            class="w-full h-full object-contain drop-shadow-[0_0_15px_rgba(245,198,79,0.5)] animate-bounce-slow"
          />
        </div>
        <div
          class="bg-gradient-to-r from-[#f5c64f] to-[#ffaa00] text-slate-900 px-6 py-2 rounded-full text-sm font-black shadow-lg flex items-center gap-2"
        >
          <img src="/images/shop/shopcoin.avif" class="w-4 h-4 object-contain" /> DAILY PLAYBACK
          REWARDS
        </div>
      </div>

      <!-- Steps -->
      <div
        v-for="(step, index) in playbackSteps"
        :key="index"
        class="flex flex-row items-center gap-5 group"
      >
        <div
          class="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#1d123e] to-[#2c1a5b] flex items-center justify-center text-3xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] border border-white/10 group-hover:scale-110 transition-transform duration-500 shrink-0"
          :class="{ 'p-3': step.icon === '🪙' }"
        >
          <img
            v-if="step.icon === '🪙'"
            src="/images/shop/shopcoin.avif"
            class="w-full h-full object-contain"
          />
          <template v-else>{{ step.icon }}</template>
        </div>
        <div class="flex flex-col text-left">
          <h4 class="text-white font-black text-[15px] mb-0.5 uppercase tracking-wide">
            {{ step.title }}
          </h4>
          <p
            class="text-[#8c92a6] text-[12px] leading-snug font-bold"
            v-html="step.description"
          ></p>
        </div>
      </div>
      <div class="flex-col grow-1"></div>
      <button
        @click="modalsStore.close()"
        class="w-full bg-[#f9008d] hover:bg-[#d60079] text-white font-black py-5 rounded-full transition-all text-[16px] uppercase tracking-widest shadow-[0_4px_20px_rgba(249,0,141,0.4)] mt-auto active:scale-95"
      >
        {{ buttonText }}
      </button>
    </div>
  </CashflowContainer>
</template>

<script setup lang="ts">
import { useDebounceFn } from "@vueuse/core";
import { computed, onMounted, ref } from "vue";
import CashflowContainer from "@/components/common/CashflowContainer.vue";
import { useModalsStore } from "@/stores/modal.store";
import { useVipStore } from "@/stores/vip.store";

const modalsStore = useModalsStore();
const rewardsStore = useVipStore();

const playbackSteps = computed(() => rewardsStore.rewardsData?.dailyPlayback?.steps || []);
const buttonText = computed(() => rewardsStore.rewardsData?.dailyPlayback?.buttonText || "Got It");

// Background Animations (Synced with Premium Suite)
const starsHtml = ref("");
const sparklesHtml = ref("");

const ANIMATION_CONFIG = {
  sparkles: {
    count: 25,
    sizeRange: [1, 3] as [number, number],
    durationRange: [2, 4] as [number, number],
  },
  stars: {
    count: 10,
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
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.1);
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 10px;
}

.glowing-star {
  position: absolute;
  width: 150px;
  height: 150px;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0) 60%);
  border-radius: 50%;
  pointer-events: none;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes bounce-slow {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-10px);
  }
}

.animate-spin {
  animation: spin 15s linear infinite;
}

.animate-bounce-slow {
  animation: bounce-slow 3s ease-in-out infinite;
}
</style>

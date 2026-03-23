<template>
  <div
    class="starry-bg text-slate-100 relative w-full max-w-[390px] h-[720px] max-h-[80vh] rounded-[1.5rem] border-2 casino-border-glow shadow-2xl overflow-hidden flex flex-col ring-1 ring-white/10 shrink-0 transform transition-transform duration-300"
  >
    <div class="absolute inset-0 z-0 overflow-hidden" v-html="starsHtml"></div>
    <div class="absolute inset-0 z-0 overflow-hidden" v-html="sparklesHtml"></div>

    <div class="glowing-star" style="top: 15%; left: -20px; transform: scale(0.6)"></div>
    <div class="glowing-star" style="top: 40%; right: -30px; transform: scale(0.8)"></div>
    <div class="glowing-star" style="bottom: 10%; left: 30%; transform: scale(0.5)"></div>

    <div
      class="relative flex h-full w-full flex-col overflow-y-auto overflow-x-hidden px-1 pb-6 no-scrollbar z-10"
    >
      <div class="flex justify-end mb-2">
        <img
          src="/images/common/close.webp"
          @click="modalsStore.close()"
          class="w-10 h-10 cursor-pointer hover:scale-110 active:scale-95 transition-transform brightness-125 drop-shadow-lg"
        />
      </div>
      <div class="flex flex-col items-center pb-6">
        <h2
          class="game-title text-[48px] leading-[1.05] tracking-wide text-center uppercase"
          v-html="rewardsStore.rewardsData?.dailyRewardsConfig?.headerTitle || 'Daily<br />Rewards'"
        ></h2>
        <p
          class="text-white text-[15px] font-bold leading-tight text-center mt-4"
          v-html="
            rewardsStore.rewardsData?.dailyRewardsConfig?.headerSubtitle ||
            'Log in daily \u2014 get guaranteed<br />free rewards'
          "
        ></p>
      </div>
      <div class="flex-1 w-full mx-auto max-w-[340px] pl-6">
        <div class="grid grid-cols-3 gap-2.5">
          <div
            v-for="day in days"
            :key="day.day"
            :class="[
              day.status === 'today'
                ? 'bg-[#f5009f] border-[#ff66c4] shadow-[0_0_20px_rgba(245,0,159,0.3)]'
                : day.status === 'locked'
                  ? 'bg-[#2c1d5b] border-[#6b42e6]'
                  : 'col-span-3 bg-gradient-to-r from-[#3d257a] to-[#2c1d5b] border-[#a882ff] flex-row h-[100px] mt-1.5',
              'relative rounded-2xl p-2.5 flex items-center justify-between border overflow-hidden',
            ]"
          >
            <div
              class="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-5 bg-[#170736] border-r border-inherit rounded-r-full z-20"
            ></div>
            <div
              class="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-5 bg-[#170736] border-l border-inherit rounded-l-full z-20"
            ></div>

            <template v-if="day.status !== 'special'">
              <div class="w-full flex flex-col h-full justify-between items-center z-10 py-1">
                <div class="w-full flex justify-between items-center px-1">
                  <span
                    class="text-white text-[12px] font-bold opacity-90 uppercase tracking-tighter"
                    >Day {{ day.day }}</span
                  >
                  <span
                    v-if="day.status === 'locked'"
                    class="material-symbols-outlined text-white/30 text-[14px]"
                    >lock</span
                  >
                </div>
                <div class="flex flex-col items-center justify-center flex-1">
                  <img
                    src="/images/races/cash.webp"
                    class="w-12 h-12 object-contain drop-shadow-md brightness-110"
                  />
                  <p class="text-white text-xl font-black z-10 leading-none mt-0.5">
                    {{ day.amount }}
                  </p>
                </div>
              </div>
            </template>

            <template v-else>
              <div class="flex-1 flex flex-row items-center gap-5 h-full px-1 z-10 min-w-0">
                <!-- Mimic GameCard aesthetic -->
                <div
                  class="relative w-24 h-[74px] shrink-0 rounded-xl p-[2px] bg-white/20 overflow-hidden shadow-[0_0_20px_rgba(168,130,255,0.4)]"
                >
                  <div
                    class="absolute inset-0 bg-gradient-to-tr from-[#f5009f] via-[#a882ff] to-[#00c950] opacity-60 animate-pulse"
                  ></div>
                  <div class="relative w-full h-full rounded-[10px] overflow-hidden bg-slate-900">
                    <img
                      :src="
                        rewardsStore.rewardsData?.dailyRewardsConfig?.gameImageUrl ||
                        'https://images.cashflowcasino.com/FishingKingdomNG.webp'
                      "
                      class="w-full h-full object-cover scale-110"
                    />
                    <!-- Animated Shine Layer -->
                    <div class="shine-layer absolute inset-0 z-10"></div>
                  </div>
                </div>

                <div class="flex flex-col justify-center gap-1">
                  <span
                    class="text-white text-[11px] font-bold opacity-50 uppercase tracking-widest mb-0.5"
                    >Day {{ day.day }}</span
                  >
                  <h4
                    class="text-white text-[20px] font-black tracking-wide leading-none uppercase"
                  >
                    {{ day.amount }}
                  </h4>
                  <p
                    class="text-slate-300 text-[10px] font-bold opacity-90 leading-tight mt-0.5 uppercase tracking-tighter"
                    v-html="day.subtitle"
                  ></p>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>
      <div class="mt-4 mb-9">
        <button
          v-if="!isPhoneVerified"
          @click="modalsStore.open('verifyPhone')"
          class="w-full bg-[#f5009f] hover:bg-pink-500 text-white font-black py-5 rounded-full transition-all text-[15px] shadow-[0_4px_15px_rgba(245,0,159,0.4)]"
        >
          VERIFY PHONE NUMBER
        </button>
        <button
          v-else
          @click="handleClaimToday"
          :disabled="!rewardsStore.rewardsData?.canClaimToday"
          :class="[
            !rewardsStore.rewardsData?.canClaimToday
              ? 'bg-gray-600 cursor-not-allowed shadow-none border-gray-500 opacity-80'
              : 'bg-[#00c950] hover:bg-green-600 shadow-[0_4px_15px_rgba(0,201,80,0.4)]',
          ]"
          class="w-full text-white font-black py-5 rounded-full transition-all text-[15px] border-b-4 border-black/20"
        >
          {{
            !rewardsStore.rewardsData?.canClaimToday
              ? countdownText || "ALREADY CLAIMED"
              : "CLAIM DAILY REWARD"
          }}
        </button>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { useDebounceFn } from "@vueuse/core";
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { apiClient } from "@/libs/orpc";
import { useAuthStore } from "@/stores/auth.store";
import { useModalsStore } from "@/stores/modal.store";
import { useVipStore } from "@/stores/vip.store";
import type { DailyRewardDay } from "@/types/rewards";

const modalsStore = useModalsStore();
const rewardsStore = useVipStore();
const authStore = useAuthStore();

const isPhoneVerified = computed(() => authStore.userWithRelations?.phoneVerified ?? false);
const days = computed<DailyRewardDay[]>(
  () => (rewardsStore.rewardsData?.dailyRewards || []) as DailyRewardDay[],
);

async function claimDailyReward(id: string) {
  try {
    await apiClient.bonus.claimReward({ rewardId: id });
    await rewardsStore.dispatchVipInfo();
  } catch (error: any) {
    console.error("Failed to claim daily reward:", error);
  }
}

const handleClaimToday = () => {
  const today = days.value.find((d: DailyRewardDay) => d.status === "today");
  claimDailyReward(today?.id || "");
};

const timeRemaining = ref(0);
const countdownText = computed(() => {
  if (timeRemaining.value <= 0) return null;
  const h = Math.floor(timeRemaining.value / (1000 * 60 * 60));
  const m = Math.floor((timeRemaining.value % (1000 * 60 * 60)) / (1000 * 60));
  const s = Math.floor((timeRemaining.value % (1000 * 60)) / 1000);

  // Use String padding to ensure 2-digit format
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
});

let timer: any = null;

const startTimer = () => {
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    if (timeRemaining.value > 0) {
      timeRemaining.value -= 1000;
    } else {
      clearInterval(timer);
      rewardsStore.dispatchVipInfo();
    }
  }, 1000);
};

watch(
  () => rewardsStore.rewardsData?.timeUntilReset,
  (newVal: number | undefined) => {
    if (newVal) {
      timeRemaining.value = newVal;
      startTimer();
    } else {
      timeRemaining.value = 0;
    }
  },
  { immediate: true },
);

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

onUnmounted(() => {
  if (timer) clearInterval(timer);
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

.starry-bg {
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

.shine-layer {
  background: linear-gradient(
    to right,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.4) 50%,
    rgba(255, 255, 255, 0) 100%
  );
  transform: translateX(-150%) skewX(-30deg);
  animation: shine-sweep 3s infinite ease-in-out;
}

@keyframes shine-sweep {
  0% {
    transform: translateX(-150%) skewX(-30deg);
  }

  30% {
    transform: translateX(250%) skewX(-30deg);
  }

  100% {
    transform: translateX(250%) skewX(-30deg);
  }
}

.glowing-star {
  position: absolute;
  width: 150px;
  height: 150px;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0) 60%);
  border-radius: 50%;
  pointer-events: none;
}

.text-gradient-glow {
  background: linear-gradient(180deg, #ffed4a 0%, #ffaa00 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0px 4px 15px rgba(255, 170, 0, 0.4));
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

@keyframes pulse {
  0%,
  100% {
    opacity: 0.3;
    transform: scale(0.8);
  }

  50% {
    opacity: 0.1;
    transform: scale(1.1);
  }
}
</style>

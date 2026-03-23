<script setup lang="ts">
import { computed, defineComponent, onMounted, ref } from "vue";
import { useAuthStore } from "@/stores/auth.store";
import { useModalsStore } from "@/stores/modal.store";

// --- Sparkles Sub-component ---
const BackgroundSparkles = defineComponent({
  setup() {
    const sparkles = ref<any[]>([]);
    const stars = ref<any[]>([]);

    onMounted(() => {
      // Generate white dots
      for (let i = 0; i < 40; i++) {
        const size = Math.random() * 2.5 + 1;
        const duration = Math.random() * 1.5 + 2;
        sparkles.value.push({
          id: `dot-${i}`,
          style: {
            top: `${Math.random() * 100}%`,
            left: `${Math.random() * 100}%`,
            width: `${size}px`,
            height: `${size}px`,
            animation: `pulse ${duration}s cubic-bezier(0.4, 0, 0.6, 1) infinite`,
            animationDelay: `${Math.random() * duration}s`,
          },
        });
      }
      // Generate yellow stars
      for (let i = 0; i < 10; i++) {
        const size = Math.random() * 8 + 4;
        const duration = Math.random() * 2 + 3;
        stars.value.push({
          id: `star-${i}`,
          style: {
            top: `${Math.random() * 100}%`,
            left: `${Math.random() * 100}%`,
            width: `${size}px`,
            height: `${size}px`,
            animation: `pulse ${duration}s cubic-bezier(0.4, 0, 0.6, 1) infinite`,
            animationDelay: `${Math.random() * duration}s`,
          },
        });
      }
    });

    return { sparkles, stars };
  },
  template: `
    <div class="absolute inset-0 z-0">
      <div v-for="sparkle in sparkles" :key="sparkle.id" class="absolute rounded-full bg-white/40" :style="sparkle.style"></div>
      <div v-for="star in stars" :key="star.id" class="absolute bg-yellow-300/60" style="clip-path:polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)" :style="star.style"></div>
    </div>
  `,
});

// --- Main Component Logic ---
const authStore = useAuthStore();
const isPhoneVerified = computed(() => authStore.userWithRelations?.phoneVerified ?? false);

interface Reward {
  day: number;
  type: string;
  amount?: number;
  isToday: boolean;
  isLocked: boolean;
  isClaimed: boolean;
  gameName?: string;
  specialText?: string;
  gameImage?: string;
}

// --- Reactive Data ---
const rewards = ref<Reward[]>([
  {
    day: 1,
    type: "cash",
    amount: 0.2,
    isToday: true,
    isLocked: false,
    isClaimed: false,
  },
  {
    day: 2,
    type: "cash",
    amount: 0.2,
    isToday: false,
    isLocked: true,
    isClaimed: false,
  },
  {
    day: 3,
    type: "cash",
    amount: 0.2,
    isToday: false,
    isLocked: true,
    isClaimed: false,
  },
  {
    day: 4,
    type: "cash",
    amount: 0.2,
    isToday: false,
    isLocked: true,
    isClaimed: false,
  },
  {
    day: 5,
    type: "cash",
    amount: 0.2,
    isToday: false,
    isLocked: true,
    isClaimed: false,
  },
  {
    day: 6,
    type: "cash",
    amount: 0.2,
    isToday: false,
    isLocked: true,
    isClaimed: false,
  },
  {
    day: 7,
    type: "special",
    gameName: "Rich Piggies Bonus Combo",
    specialText: "10 FREE PLAYS",
    gameImage:
      "https://funrize.com/cdn-cgi/image/quality=70,format=auto,onerror=redirect/uploads/games_items/funrize_rich-piggies_320x400-min.webp",
    isToday: false,
    isLocked: true,
    isClaimed: false,
  },
]);

// --- Computed Properties ---
const todayReward = computed(() => rewards.value.find((r) => r.isToday));

const claimButtonText = computed(() => {
  if (todayReward.value?.isClaimed) return "REWARD COLLECTED";
  if (!todayReward.value) return "COME BACK TOMORROW";
  if (!isPhoneVerified.value) return "VERIFY PHONE NUMBER";
  return "COLLECT";
});

const isClaimButtonDisabled = computed(() => {
  return !todayReward.value || todayReward.value.isClaimed;
});

// --- Methods ---
const handleClaim = () => {
  const today = todayReward.value;
  if (!today || today.isClaimed) return;

  if (!isPhoneVerified.value) {
    // Open phone verification modal
    const modalsStore = useModalsStore();
    modalsStore.open("verifyPhone");
    return;
  }

  // Mark reward as claimed (placeholder for actual collection logic)
  const index = rewards.value.findIndex((r) => r.day === today.day);
  if (index !== -1) {
    if (rewards.value[index]) {
      rewards.value[index]!.isClaimed = true;
    }
  }
};

const getCardBackground = (reward: Reward) => {
  const isToday = reward.isToday;
  const isClaimed = reward.isClaimed;
  const isSpecialDay7 = reward.day === 7;

  if (isToday && !isClaimed) {
    return isSpecialDay7
      ? "https://funrize.com/nuxt-img/daily-login/active-last-day.webp"
      : "https://funrize.com/nuxt-img/daily-login/active-day.webp";
  } else if (isClaimed) {
    return isSpecialDay7
      ? "https://funrize.com/nuxt-img/daily-login/completed-last-day.webp"
      : "https://funrize.com/nuxt-img/daily-login/completed-day.webp";
  } else {
    // Locked
    return isSpecialDay7
      ? "https://funrize.com/nuxt-img/daily-login/lock-last-day.webp"
      : "https://funrize.com/nuxt-img/daily-login/lock-day.webp";
  }
};
</script>

<template>
  <div
    class="relative w-full max-w-sm mx-auto bg-gradient-to-b from-[#3a1078] to-[#1e0a47] p-4 rounded-3xl shadow-2xl text-white overflow-hidden border-2 border-purple-500/30 animate__animated animate__bounceInUp"
    style="transform: scale(0.8); font-family: &quot;Inter&quot;, sans-serif"
  >
    <BackgroundSparkles />

    <div class="relative z-10">
      <button class="absolute top-2 right-2 text-gray-400 hover:text-white transition-colors">
        <svg
          class="w-8 h-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M6 18L18 6M6 6l12 12"
          ></path>
        </svg>
      </button>

      <header class="text-center mb-4">
        <img
          src="https://funrize.com/cdn-cgi/image/q=75,onerror=redirect,f=webp,w=1140,h=524/nuxt-img/daily-login/title-mob.webp"
          alt="Daily Login Bonus"
          class="mx-auto w-[250px] h-auto relative"
          onerror="this.style.display = 'none'"
        />
        <p class="mt-1 text-base font-semibold text-gray-200">
          Log in daily — get guaranteed free rewards
        </p>
      </header>

      <main class="grid grid-cols-3 gap-3 mb-4">
        <div
          v-for="reward in rewards"
          :key="reward.day"
          :class="[
            'relative text-center flex flex-col bg-contain bg-center bg-no-repeat',
            reward.day === 7 ? 'col-span-3' : 'aspect-square',
            !reward.isLocked
              ? 'cursor-pointer transition-transform duration-300 hover:scale-105'
              : 'cursor-default',
          ]"
          :style="{ backgroundImage: `url(${getCardBackground(reward)})` }"
        >
          <div
            v-if="reward.isToday && !reward.isClaimed"
            class="absolute top-0 right-0 w-14 h-14 z-20"
          >
            <div
              class="absolute bg-yellow-400 text-purple-900 font-bold text-xs w-16 text-center py-0.5 transform rotate-45 translate-x-3 translate-y-2 animate__animated animate__pulse animate__infinite"
            >
              TODAY
            </div>
          </div>

          <template v-if="reward.day === 7">
            <div class="flex items-center justify-between w-full h-full p-2 text-white">
              <!-- Left Side: Prize Info -->
              <div class="flex flex-col justify-between h-full py-2 pl-5">
                <div>
                  <span class="text-sm font-bold text-purple-300 flex items-center gap-2">
                    Day {{ reward.day }}
                    <svg
                      v-if="reward.isLocked"
                      class="w-3.5 h-3.5 text-purple-300"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        fill-rule="evenodd"
                        d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z"
                        clip-rule="evenodd"
                      ></path>
                    </svg>
                  </span>
                </div>

                <div class="flex flex-col items-start">
                  <div class="flex items-center gap-2">
                    <img
                      src="https://funrize.com/cdn-cgi/image/q=75,onerror=redirect,f=webp,w=128,h=128/nuxt-img/daily-login/fp.webp"
                      alt="Free Plays"
                      class="w-8 h-8"
                      onerror="this.style.display = 'none'"
                    />
                    <p class="text-xl font-extrabold uppercase">{{ reward.specialText }}</p>
                  </div>
                  <p class="text-xs text-gray-300 mt-1 ml-1">in {{ reward.gameName }}</p>
                </div>
              </div>

              <!-- Right Side: Game Image -->
              <div class="flex flex-col items-center justify-center h-full pr-4">
                <img
                  :src="reward.gameImage"
                  :alt="reward.gameName"
                  class="h-24 w-auto rounded-lg object-contain"
                  onerror="this.style.display = 'none'"
                />
                <p class="text-xs text-gray-300 mt-1 text-center w-24 truncate">
                  {{ reward.gameName }}
                </p>
              </div>
            </div>
          </template>

          <template v-else>
            <div class="flex justify-between w-full items-center px-2 pt-1.5 flex-shrink-0">
              <span class="text-sm font-bold text-purple-300">Day {{ reward.day }}</span>
              <svg
                v-if="reward.isLocked"
                class="w-3.5 h-3.5 text-purple-300"
                fill="currentColor"
                viewBox="0 0 20 20"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fill-rule="evenodd"
                  d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z"
                  clip-rule="evenodd"
                ></path>
              </svg>
            </div>

            <div
              v-if="reward.isToday && reward.isClaimed"
              class="flex flex-col items-center justify-center flex-grow animate-bounceIn w-full"
            >
              <div class="relative w-12 h-12 flex items-center justify-center">
                <div class="absolute inset-0 bg-green-500/40 rounded-full blur-lg"></div>
                <svg
                  class="w-10 h-10 text-green-400 relative"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M5 13l4 4L19 7"
                  ></path>
                </svg>
              </div>
              <span class="text-lg font-bold mt-1">COLLECTED</span>
            </div>

            <div
              v-else-if="reward.type === 'cash'"
              class="flex flex-col items-center justify-center flex-grow w-full mt-1 p-1.5"
            >
              <div
                class="relative w-full h-full flex flex-col items-center justify-center bg-black/20 rounded-lg backdrop-blur-sm p-1"
              >
                <div class="relative w-12 h-12 flex items-center justify-center">
                  <div class="absolute inset-0 bg-green-500/20 rounded-full blur-md"></div>
                  <img
                    src="https://funrize.com/cdn-cgi/image/q=75,onerror=redirect,f=webp,w=352,h=352/nuxt-img/base/entries.webp"
                    alt="Cash Reward"
                    class="w-10 h-10 relative"
                  />
                </div>
                <span class="text-2xl font-extrabold mt-0.5">{{ reward.amount?.toFixed(2) }}</span>
              </div>
            </div>
          </template>
        </div>
      </main>

      <button
        :disabled="isClaimButtonDisabled"
        class="w-full bg-gradient-to-b from-fuchsia-500 to-pink-600 text-white font-bold py-3 px-8 rounded-full text-base shadow-lg shadow-fuchsia-500/40 transition-all duration-300 transform enabled:hover:scale-105 disabled:opacity-60 disabled:cursor-not-allowed"
        @click="handleClaim"
      >
        {{ claimButtonText }}
      </button>
    </div>
  </div>
</template>

<style scoped>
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

@keyframes bounceIn {
  0%,
  20%,
  40%,
  60%,
  80%,
  100% {
    animation-timing-function: cubic-bezier(0.215, 0.61, 0.355, 1);
  }
  0% {
    opacity: 0;
    transform: scale3d(0.3, 0.3, 0.3);
  }
  20% {
    transform: scale3d(1.1, 1.1, 1.1);
  }
  40% {
    transform: scale3d(0.9, 0.9, 0.9);
  }
  60% {
    opacity: 1;
    transform: scale3d(1.03, 1.03, 1.03);
  }
  80% {
    transform: scale3d(0.97, 0.97, 0.97);
  }
  100% {
    opacity: 1;
    transform: scale3d(1, 1, 1);
  }
}

.animate-bounceIn {
  animation: bounceIn 1s;
}
</style>

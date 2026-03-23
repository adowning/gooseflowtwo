<template>
  <div
    id="operatorapp"
    class="relative h-full w-full flex flex-col mx-auto max-w-[100%] bg-[#020618] shadow-2xl overflow-hidden"
  >
    <div class="absolute inset-0 overflow-hidden pointer-events-none z-0">
      <div
        class="absolute bottom-15 z-0 w-full h-1/2 overflow-hidden rotate-180 pointer-events-none text-primary"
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
    </div>

    <div class="w-full h-full flex flex-col relative z-10 overflow-hidden">
      <div class="h-0 w-full flex items-center justify-between px-8 pt-2 shrink-0 z-50">
        <!-- <span class="text-xs font-semibold text-white">9:41</span> -->
        <!-- <div class="flex gap-1 items-center text-white">
          <span class="material-symbols-outlined text-[16px]">signal_cellular_alt</span>
          <span class="material-symbols-outlined text-[16px]">wifi</span>
          <span class="material-symbols-outlined text-[16px]">battery_full</span>
        </div> -->
      </div>

      <div class="flex-1 relative z-10 overflow-hidden flex flex-col text-white">
        <Dashboard v-if="activeTab === 'analytics'" />
        <LiveFeed v-else-if="activeTab === 'history'" />

        <template v-else-if="activeTab === 'players'">
          <PlayerDetails v-if="store.selectedPlayer" />
          <PlayersList v-else />
        </template>

        <template v-else-if="activeTab === 'games'">
          <GameDetails v-if="store.selectedGame" />
          <GameList v-else />
        </template>

        <ProductList v-else-if="activeTab === 'products'" />
        <LoginBonusConfig v-else-if="activeTab === 'login_bonus'" />
      </div>
    </div>
    <div class="absolute bottom-1 w-full h-[52px] flex justify-center z-50">
      <div
        class="h-full w-full max-w-full ios-blur bg-[#020617]/95 flex items-stretch justify-center z-50 shrink-0 relative overflow-hidden shadow-2xl"
      >
        <button
          v-for="tab in tabs"
          :key="tab.id"
          class="flex-1 flex flex-col items-center justify-center nav-item min-w-0 w-0"
          :class="{ active: activeTab === tab.id }"
          @click="activeTab = tab.id"
        >
          <div class="flex flex-col items-center justify-center w-full px-0.5">
            <span
              class="material-symbols-outlined text-[18px] transition-all duration-300 mb-0.5"
              :class="activeTab === tab.id ? 'scale-110 opacity-100 text-[#ec4899]' : 'opacity-70'"
            >
              {{ tab.icon }}
            </span>
            <span
              class="text-[6.5px] font-black uppercase tracking-tight leading-[1.1] w-full text-center mx-auto justify-center whitespace-normal break-normal overflow-visible"
            >
              {{ tab.label }}
            </span>
          </div>
        </button>
      </div>
    </div>
    <!-- <OperatorFooterBar /> -->
    <div class="absolute top-0 right-0 w-12.5 h-12.5 cursor-pointer z-999999" @click="goHome">
      <img src="/images/layout/home.webp" alt="Home" class="w-full h-full object-contain" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import Dashboard from "@/components/operators/Dashboard.vue";
import GameDetails from "@/components/operators/GameDetails.vue";
import GameList from "@/components/operators/GameList.vue";
import LiveFeed from "@/components/operators/LiveFeed.vue";
import LoginBonusConfig from "@/components/operators/LoginBonusConfig.vue";
import PlayerDetails from "@/components/operators/PlayerDetails.vue";
import PlayersList from "@/components/operators/PlayersList.vue";
import ProductList from "@/components/operators/ProductList.vue";
import { useOperatorStore } from "@/stores/operator.store";

const store = useOperatorStore();
const particles = ref<any[]>([]);
const router = useRouter();

// Local Navigation State
const activeTab = ref("analytics");

const tabs = [
  { id: "analytics", label: "Stats", icon: "monitoring" },
  { id: "history", label: "Live Feed", icon: "history" },
  { id: "players", label: "Players", icon: "groups" },
  { id: "games", label: "Games", icon: "casino" },
  { id: "products", label: "Products", icon: "inventory_2" },
  { id: "login_bonus", label: "Daily Bonus", icon: "stars" },
];

async function goHome() {
  await router.push("/home");
}
onMounted(() => {
  store.updateTime();
  initParticles();
  store.fetchData();
  store.setupEventListeners();
  setInterval(() => {
    store.updateTime();
  }, 10000);
});

onUnmounted(() => {
  store.cleanupEventListeners();
});

const initParticles = () => {
  const symbols = ["♠", "♥", "♦", "♣", "$", "7", "🎲"];
  const colors = [
    "text-accent-pink",
    "text-accent-green",
    "text-accent-yellow",
    "text-accent-blue",
    "text-purple-500",
  ];

  particles.value = Array.from({ length: 30 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    size: Math.random() * 24 + 10,
    duration: Math.random() * 15 + 10,
    delay: Math.random() * -20,
    symbol: symbols[Math.floor(Math.random() * symbols.length)],
    color: colors[Math.floor(Math.random() * colors.length)],
  }));
};
</script>

<style>
@import "@/assets/operators.css";
</style>

<template>
  <div class="max-w-[1050px] w-full mx-auto mt-[50px] lg:mt-0 lg:absolute lg:left-0 lg:bottom-0">
    <div class="flex justify-center items-center">
      <button v-if="userWithRelations" :class="getNavButtonClass('my')" @click="betsSetTab('my')">
        MY BETS
        <span :class="getNavUnderlineClass('my')"></span>
      </button>
      <button :class="getNavButtonClass('all')" @click="betsSetTab('all')">
        ALL
        <span :class="getNavUnderlineClass('all')"></span>
      </button>
      <button :class="getNavButtonClass('whale')" @click="betsSetTab('whale')">
        WHALE WINS
        <span :class="getNavUnderlineClass('whale')"></span>
      </button>
      <button :class="getNavButtonClass('lucky')" @click="betsSetTab('lucky')">
        LUCKY WINS
        <span :class="getNavUnderlineClass('lucky')"></span>
      </button>
    </div>

    <div class="relative rounded-t-[15px] lg:rounded-none overflow-hidden h-[440px] lg:h-[388px]">
      <div
        class="hidden lg:flex justify-between items-center px-[35px] h-[52px] bg-[#082842] text-[#8bacc8] text-sm font-bold"
      >
        <div class="w-1/5">GAME</div>
        <div class="w-1/5">USER</div>
        <div class="w-1/5">TIME</div>
        <div class="w-[15%]">WAGER</div>
        <div class="w-[10%]">MULTIPLIER</div>
        <div class="w-[15%] text-right">PAYOUT</div>
      </div>

      <div class="h-full lg:h-[calc(100%-52px)] overflow-hidden">
        <div v-if="betsGetList.length > 0" key="data" class="w-full">
          <BetsElement
            v-for="(bet, index) in betsGetList"
            :key="bet._id + betsTab"
            :bet="bet"
            :class="(index as number) % 2 === 0 ? 'bg-[#031b2e]' : 'bg-[#051e33]'"
          />
        </div>
        <div
          v-else-if="!isAppLoading"
          key="empty"
          class="w-full h-full flex justify-center items-center uppercase text-xs font-semibold text-[#5e768e]"
        >
          No bets found.
        </div>
      </div>

      <div
        class="absolute bottom-0 left-0 w-full h-7 bg-gradient-to-t from-[rgba(1,22,39,0.75)] to-transparent z-10"
      ></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { User } from "@cashflow/api";
import { storeToRefs } from "pinia";
import type { Ref } from "vue";
import { computed, onMounted, ref } from "vue";
import BetsElement from "@/components/bets/BetsElement.vue";
import { useAuthStore } from "@/stores/auth.store";
import { useGameStore } from "@/stores/game.store";

type BetTab = "all" | "my" | "whale" | "lucky";

export interface Bet {
  _id: string;
  method:
    | "crash"
    | "roll"
    | "blackjack"
    | "duels"
    | "mines"
    | "towers"
    | "unbox"
    | "battles"
    | string;
  users: User | null;
  updatedAt: string | Date;
  amount: number | { main: number; sideLeft: number; sideRight: number }; // Handle complex amount for blackjack
  payout: number;
  multiplier: number;
  actions?: string[]; // Optional property for games like blackjack
}

// --- Store Setup ---
const authStore = useAuthStore();
const gameStore = useGameStore();
const { userWithRelations, isAppLoading } = storeToRefs(authStore);
const { bets } = storeToRefs(gameStore);

// --- Local State ---
const betsTab: Ref<BetTab> = ref("all");

// --- Methods ---
const betsSetTab = (tab: BetTab): void => {
  betsTab.value = tab;
};

// --- Dynamic Classes for Template ---
const getNavButtonClass = (tab: BetTab): string => {
  const baseClasses =
    "relative sm:mr-4 mr-10 last:mr-0 pb-[23px] lg:pb-2 text-sm sm:text-xs font-bold transition-colors duration-300";
  const activeColor = "text-white";
  const inactiveColor = "text-[#bbbfd0]";
  return `${baseClasses} ${betsTab.value === tab ? activeColor : inactiveColor}`;
};

const getNavUnderlineClass = (tab: BetTab): string => {
  const baseClasses = "absolute bottom-0 left-0 h-px w-full bg-white transition-opacity";
  const activeOpacity = "opacity-100";
  const inactiveOpacity = "opacity-0";
  return `${baseClasses} ${betsTab.value === tab ? activeOpacity : inactiveOpacity}`;
};

// --- Computed & Lifecycle ---
const betsGetList = computed(() => {
  if (bets.value && bets.value[betsTab.value]) {
    return (bets.value[betsTab.value] as any[]).slice(0, 12);
  }
  return [];
});

onMounted(() => {
  if (bets.value.all.length === 0) {
    gameStore.getBetsData({});
  }
});
</script>

<style scoped>
/* Scoped styles are no longer needed! Tailwind handles it all. */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

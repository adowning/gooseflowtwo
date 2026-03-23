<template>
  <Teleport to="body">
    <Transition name="sheet-fade">
      <div
        v-if="rewardsStore.isSheetOpen"
        class="fixed inset-0 bg-black/70 z-[998]"
        @click="rewardsStore.closeSheet()"
      ></div>
    </Transition>
    <Transition name="sheet-slide">
      <div
        v-if="rewardsStore.isSheetOpen"
        class="fixed bottom-0 left-0 right-0 max-w-md mx-auto z-[1000] flex flex-col rewards-sheet-content"
        style="max-height: 90vh; padding-bottom: env(safe-area-inset-bottom)"
      >
        <div
          class="flex items-center justify-between p-5 border-b border-white/5 shrink-0 text-white"
        >
          <div class="flex items-center gap-2">
            <h2 class="game-title text-2xl tracking-wide">Available Rewards</h2>
            <span
              class="bg-[#f9008d] text-white text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full"
              >{{ (rewardsStore.rewardsData?.rewardsList.length || 0) + 1 }}</span
            >
          </div>
          <button
            @click="rewardsStore.closeSheet()"
            class="text-gray-400 hover:text-white transition-colors p-1"
          >
            <!-- <span class="material-symbols-outlined">close</span> -->
            <img
              src="/images/common/close.webp"
              style="z-index: 999; width: 40px; height: 40px; right: -20px; top: 0px"
            />
          </button>
        </div>
        <div class="overflow-y-auto custom-scrollbar flex-1 pb-6 text-white px-3">
          <!-- Lucky Reels Special Item -->
          <div
            class="flex items-center justify-between p-4 py-3 mb-3 rounded-xl bg-gradient-to-r from-white/[0.06] via-white/[0.03] to-transparent border border-white/5 hover:border-white/10 transition-all duration-300"
          >
            <div class="flex items-center gap-4 w-full pr-4">
              <div class="w-12 h-12 relative flex items-center justify-center shrink-0">
                <div
                  class="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-700 rounded-lg flex items-center justify-center border border-blue-300/50 shadow-lg relative overflow-hidden"
                >
                  <div class="flex gap-0.5 z-10">
                    <span class="bg-white text-blue-800 text-[10px] font-black px-1 rounded-sm"
                      >%</span
                    >
                    <span class="bg-white text-blue-800 text-[10px] font-black px-1 rounded-sm"
                      >%</span
                    >
                  </div>
                </div>
                <div class="absolute -bottom-1 -right-1 text-[22px] drop-shadow-md">🪙</div>
              </div>
              <div class="flex-1 w-full">
                <div class="font-bold text-[15px] text-white">Lucky Reels</div>
                <div class="text-[#8c92a6] text-[13px] font-medium mb-2">
                  Get reward on {{ rewardsStore.rewardsData?.luckyReels?.progressTotal || 5 }}th
                  deposit
                </div>
                <!-- Progress bar -->
                <div class="w-full flex py-1 gap-1 mb-1.5">
                  <div
                    v-for="i in rewardsStore.rewardsData?.luckyReels?.progressTotal || 5"
                    :key="i"
                    class="h-2 flex-1 rounded-full border border-white/10"
                    :class="
                      i <= (rewardsStore.rewardsData?.luckyReels?.progressDone || 0)
                        ? 'bg-[#f9008d]'
                        : 'bg-[#1e1a34]'
                    "
                  ></div>
                </div>
                <div class="flex justify-between items-center w-full">
                  <span class="text-blue-400 font-black text-[11px] uppercase">{{
                    rewardsStore.rewardsData?.luckyReels?.progressStatusLabel || "Done 0/5"
                  }}</span>
                  <span class="text-orange-300 font-black italic text-[11px] uppercase">{{
                    rewardsStore.rewardsData?.luckyReels?.lockedLabel || "Reels Locked"
                  }}</span>
                </div>
              </div>
            </div>
            <button
              id="luckyReelsStoreBtn"
              @click="handleAction('luckyReels')"
              class="bg-[#f9008d] hover:bg-[#d60079] text-white font-bebas font-black px-3 rounded-full text-2xl h-9 flex items-center justify-center min-w-[90px] shadow-lg shadow-pink-500/30 active:scale-95 transition-all duration-200"
              style="text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3); -webkit-text-stroke: 0.6px white"
            >
              VIEW
            </button>
          </div>

          <div
            v-for="item in rewardsStore.rewardsData?.rewardsList"
            :key="item.id"
            class="flex items-center justify-between p-4 py-3 mb-2 rounded-xl bg-gradient-to-r from-white/[0.06] via-white/[0.03] to-transparent border border-white/5 hover:border-white/10 hover:from-white/[0.08] transition-all duration-300"
          >
            <div class="flex items-center gap-4">
              <div
                class="w-12 h-12 text-3xl flex items-center justify-center drop-shadow-lg bg-white/5 rounded-lg border border-white/5 overflow-hidden"
              >
                <img
                  v-if="item.badge?.text === 'Game of the week' && gameOfWeek"
                  :src="getGameImageUrl(gameOfWeek)"
                  class="w-full h-full object-cover"
                />
                <img
                  v-else-if="item.icon?.startsWith('/')"
                  :src="item.icon"
                  class="w-8 h-8 object-contain"
                />
                <template v-else>{{ item.icon }}</template>
              </div>
              <div class="flex-1">
                <span
                  v-if="item.badge"
                  :class="item.badge.bgClass"
                  class="text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider mb-1 inline-block shadow-sm"
                  >{{ item.badge.text }}</span
                >
                <div
                  v-if="item.badge?.text === 'Game of the week' && gameOfWeek"
                  class="font-bold text-[15px] leading-tight text-white/90"
                >
                  {{ gameOfWeek.name.replace(/_/g, " ") }}
                </div>
                <div
                  v-else-if="item.title"
                  class="font-bold text-[15px] leading-tight text-white/90"
                  v-html="item.title"
                ></div>
                <div
                  v-if="item.subtitleHtml"
                  class="text-[#8c92a6] text-[13px] font-medium mt-0.5"
                  v-html="item.subtitleHtml"
                ></div>
              </div>
            </div>
            <button
              @click="handleAction(item.actionId, item)"
              :disabled="
                item.actionId === 'claimDailyBtn' && !rewardsStore.rewardsData?.canClaimToday
              "
              :class="[
                item.actionId === 'claimDailyBtn' && !rewardsStore.rewardsData?.canClaimToday
                  ? 'bg-gray-600 opacity-80 cursor-not-allowed'
                  : 'bg-[#f9008d] hover:bg-[#d60079] active:scale-95 shadow-pink-500/30',
              ]"
              class="text-white font-bebas font-black px-3 rounded-full text-2xl h-9 flex items-center justify-center min-w-[90px] shadow-lg transition-all duration-200"
              style="text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3); -webkit-text-stroke: 0.6px white"
            >
              <template
                v-if="item.actionId === 'claimDailyBtn' && !rewardsStore.rewardsData?.canClaimToday"
              >
                {{ countdownText || "LOCKED" }}
              </template>
              <template v-else>
                {{ item.actionText }}
              </template>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useMonitor } from "@/composables/useMonitor";
import { useGameStore } from "@/stores/game.store";
import { type ModalName, useModalsStore } from "@/stores/modal.store";
import { useVipStore } from "@/stores/vip.store";

const rewardsStore = useVipStore();
const gameStore = useGameStore();
const globalModals = useModalsStore();
const { isMobile } = useMonitor();
const router = useRouter();

const IMAGE_BASE_URL = "https://images.cashflowcasino.com";

const timeRemaining = ref(0);
const countdownText = computed(() => {
  if (timeRemaining.value <= 0) return null;
  const h = Math.floor(timeRemaining.value / (1000 * 60 * 60));
  const m = Math.floor((timeRemaining.value % (1000 * 60 * 60)) / (1000 * 60));
  const s = Math.floor((timeRemaining.value % (1000 * 60)) / 1000);
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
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
  (newVal) => {
    if (newVal) {
      timeRemaining.value = newVal;
      startTimer();
    } else {
      timeRemaining.value = 0;
    }
  },
  { immediate: true },
);

onMounted(() => {
  console.log(rewardsStore.rewardsData);
  if (!rewardsStore.rewardsData || rewardsStore.rewardsData == null) {
    rewardsStore.dispatchVipInfo();
  }
  if (gameStore.allGames.length === 0) {
    gameStore.dispatchGetAllGames(1, 100);
  }
});

onUnmounted(() => {
  if (timer) clearInterval(timer);
});

const gameOfWeek = computed(() => {
  if (gameStore.allGames.length === 0) return null;
  return (
    gameStore.allGames.find(
      (g) =>
        g.name.toLowerCase().includes("burning_wins_20") ||
        g.name.toLowerCase().includes("burning_wins"),
    ) || gameStore.allGames[0]
  );
});

function getGameImageUrl(game: any): string {
  if (!game) return "";
  // Use isMobile to potentially serve smaller images or adjust fitting
  const suffix = isMobile.value ? "" : "";
  if (game.developer === "redtiger") {
    return `${IMAGE_BASE_URL}/redtiger/${game.name.toLowerCase()}.avif${suffix}`;
  } else {
    return `${IMAGE_BASE_URL}/${game.name}.webp${suffix}`;
  }
}

const handleAction = (actionId?: string, item?: any) => {
  if (!actionId && item?.badge?.text !== "Game of the week") return;

  // Handle Game of the Week special case
  if (item?.badge?.text === "Game of the week" && gameOfWeek.value) {
    rewardsStore.closeSheet();
    router.push({
      path: `/game/enter/${gameOfWeek.value.developer}/${gameOfWeek.value.name}/${gameOfWeek.value.version}`,
    });
    return;
  }

  // List of global modal names to check against
  const globalModalNames: ModalName[] = [
    "shop",
    "wheel",
    "leaderboard",
    "rewards",
    "vip",
    "settings",
    "auth",
    "deposit",
    "withdraw",
    "cash",
    "account",
    "referral",
    "bonus",
    "races",
    "battles",
  ];

  if (globalModalNames.includes(actionId as ModalName)) {
    rewardsStore.closeSheet();
    globalModals.open(actionId as Exclude<ModalName, null>);
  } else {
    // Map old actionIds to new ModalName values for migrated modals
    const modalMap: Record<string, ModalName> = {
      claimDailyBtn: "dailyRewards",
      mainCopyLinkBtn: "inviteFriends",
      playbackInfoBtn: "dailyPlayback",
      verifyPhone: "verifyPhone",
      luckyReels: "luckyReels",
      joinTeamRaceBtn: "teamRace",
    };
    const modalName = modalMap[actionId!];
    if (modalName) {
      rewardsStore.closeSheet();
      globalModals.open(modalName);
    }
  }
};
</script>
<style scoped>
@import url("https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap");

.font-bebas {
  font-family: "Bebas Neue", cursive;
}

@font-face {
  font-family: "Onacona";
  src: url("https://gameui.cashflowcasino.com/Onacona.ttf") format("truetype");
}

.game-title {
  font-family: "Onacona", sans-serif;
  /* -webkit-text-stroke: 1px #fff; */
  color: #ffc700;
  background: linear-gradient(180deg, #ffd700, #ffa700);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  position: relative;
  padding-left: 3px;
  overflow: hidden;
  /* animation: titleGlow 2s ease-in-out infinite alternate; */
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

/* Sheet slide transition */
.sheet-slide-enter-active,
.sheet-slide-leave-active {
  transition: transform 0.3s ease-out;
}

.rewards-sheet-content {
  background-repeat: no-repeat;
  background-size: 100% 100%;
  border-image: url("/images/common/cell-3.webp") 20 20 20 20 fill / 20px 20px 20px 20px;
}

.sheet-slide-enter-from,
.sheet-slide-leave-to {
  transform: translateY(100%);
}

.sheet-slide-enter-to,
.sheet-slide-leave-from {
  transform: translateY(0);
}

/* Fade transition for overlay */
.sheet-fade-enter-active,
.sheet-fade-leave-active {
  transition: opacity 0.3s ease;
}

.sheet-fade-enter-from,
.sheet-fade-leave-to {
  opacity: 0;
}

.sheet-fade-enter-to,
.sheet-fade-leave-from {
  opacity: 1;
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
</style>

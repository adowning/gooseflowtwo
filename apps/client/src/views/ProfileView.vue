<script setup lang="ts">
import { storeToRefs } from "pinia";
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import ProfileAvatar from "@/components/profile/ProfileAvatar.vue";
import ProfileEditor from "@/components/profile/ProfileEditor.vue";
import { apiClient } from "@/libs/orpc";
import { router } from "@/router";
import { useAuthStore } from "@/stores/auth.store";

const authStore = useAuthStore();
const { userWithRelations } = storeToRefs(authStore);
const RECENT_GAMES = [
  {
    id: 1,
    name: "Neon Stalker",
    level: 42,
    power: "8.4k",
    rank: "S",
    wins: 124,
    avatar: 10,
  },
  {
    id: 2,
    name: "Cypher Ghost",
    level: 38,
    power: "7.2k",
    rank: "A",
    wins: 98,
    avatar: 11,
  },
  {
    id: 3,
    name: "Void Runner",
    level: 55,
    power: "12k",
    rank: "EX",
    wins: 210,
    avatar: 12,
  },
  {
    id: 4,
    name: "Bit Raider",
    level: 29,
    power: "5.1k",
    rank: "B",
    wins: 45,
    avatar: 13,
  },
  {
    id: 5,
    name: "Data Wraith",
    level: 12,
    power: "2.1k",
    rank: "C",
    wins: 12,
    avatar: 14,
  },
];

const BIGGEST_WINS = [
  {
    id: 6,
    name: "Proxy Zero",
    level: 60,
    power: "15k",
    rank: "S+",
    wins: 342,
    avatar: 15,
  },
  {
    id: 7,
    name: "Silic-On",
    level: 19,
    power: "3.4k",
    rank: "B+",
    wins: 56,
    avatar: 16,
  },
  {
    id: 8,
    name: "Zenith Prime",
    level: 88,
    power: "42k",
    rank: "SSS",
    wins: 890,
    avatar: 17,
  },
  {
    id: 9,
    name: "Nova Core",
    level: 72,
    power: "28k",
    rank: "SS",
    wins: 512,
    avatar: 18,
  },
];

const closePressed = ref(false);
const target = ref();
const modalsStore = useModalsStore();
const eventBus = useEventManager();

async function close() {
  // await depositStore.dispatchUserTransactionHistory()
  target.value?.classList.add(`animate__animated`, "animate__fadeOut");
  setTimeout(() => {
    modalsStore.close();
    eventBus.emit("profileOpen", false);
    router.push("/home");
  }, 500);
}
const recentItems = ref([...RECENT_GAMES]);
const winItems = ref([...BIGGEST_WINS]);

const currentItems = computed(() =>
  activeTab.value === "recent" ? recentItems.value : winItems.value,
);

const refreshIcons = () => {
  // if (window.lucide) {
  //   nextTick(() => window.lucide.createIcons())
  // }
};
const isSignUpMode = ref(false);

function toggleMode() {
  isSignUpMode.value = !isSignUpMode.value;
}

// Transform is now handled by CSS class for better performance and clarity
watch(isSignUpMode, () => {
  // We keep the ref check just in case, but the class on the parent is preferred
});

const gameHistory = ref<any[]>([]);
const recentGames = ref<any[]>([]);
const currentPage = ref(1);
const hasMore = ref(true);
const isLoading = ref(false);
const isRGLoading = ref(false);
const limit = 8;
const scrollContainer = ref<HTMLElement>();
const vipStore = useVipStore();
const { vipInfo } = storeToRefs(vipStore);
const vipLevel = computed(() => vipInfo.value?.level);
const activeTab = ref("recent");
const showProfileEditor = ref(false);

// Function to fetch game history
const fetchGameHistory = async (page: number = 1, append: boolean = false) => {
  console.log("fetchGameHistory called:", {
    page,
    append,
    userId: userWithRelations.value?.id,
    isLoading: isLoading.value,
  });
  if (!userWithRelations.value?.id || isLoading.value) return;

  isLoading.value = true;
  try {
    console.log("Fetching game history for player:", userWithRelations.value.id);
    const response = await apiClient.dashboard.getGameHistory({
      playerId: userWithRelations.value.id,
      page,
      limit,
    });
    console.log("Game history response:", response);

    if (append) {
      gameHistory.value.push(...response.gameHistory);
    } else {
      gameHistory.value = response.gameHistory;
    }

    hasMore.value = response.pagination.hasMore;
    currentPage.value = page;
  } catch (error) {
    console.error("Error fetching game history:", error);
  } finally {
    isLoading.value = false;
  }
};
const fetchRecentGames = async (page: number = 1, append: boolean = false) => {
  console.log("fetchRecentGames called:", {
    page,
    append,
    userId: userWithRelations.value?.id,
    isLoading: isRGLoading.value,
  });
  if (!userWithRelations.value?.id || isRGLoading.value) return;

  isRGLoading.value = true;
  try {
    console.log("Fetching game history for player:", userWithRelations.value.id);
    const response = await apiClient.users.getRecentGames({
      id: userWithRelations.value.id,
      page,
      limit,
    });
    console.log("Recent games response:", response);

    if (append) {
      recentGames.value.push(...response.gameHistory);
    } else {
      recentGames.value = response.gameHistory;
    }

    hasMore.value = response.pagination.hasMore;
    currentPage.value = page;
  } catch (error) {
    console.error("Error fetching game history:", error);
  } finally {
    isLoading.value = false;
  }
};
// Load more function for infinite scroll
const loadMore = () => {
  if (!hasMore.value || isLoading.value) return;
  fetchGameHistory(currentPage.value + 1, true);
};

// Initialize on mount
onMounted(async () => {
  console.log("Profile component mounted");

  if (scrollContainer.value) {
    scrollContainer.value.addEventListener("scroll", handleScroll);
    console.log("Scroll listener added");
  } else {
    console.warn("scrollContainer not found in onMounted");
  }
  // If user is already available, fetch immediately
  if (userWithRelations.value?.id) {
    console.log("User already present on mount, fetching history");
    await fetchGameHistory(1, false);
    await fetchRecentGames(1, false);
  }
  refreshIcons();
});

onUnmounted(() => {
  console.log("Profile component unmounting");
  if (scrollContainer.value) {
    scrollContainer.value.removeEventListener("scroll", handleScroll);
  }
});

// Watch for user availability to fetch history
watch(
  () => userWithRelations.value?.id,
  (newId) => {
    console.log("userWithRelations.id changed:", newId);
    if (newId && gameHistory.value.length === 0) {
      console.log("Triggering fetchGameHistory from watch");
      fetchGameHistory(1, false);
    }
  },
  { immediate: true },
);

// Set up infinite scroll

// Simple infinite scroll implementation
const handleScroll = () => {
  if (!scrollContainer.value || !hasMore.value || isLoading.value) return;

  const { scrollTop, scrollHeight, clientHeight } = scrollContainer.value;
  if (scrollTop + clientHeight >= scrollHeight - 100) {
    loadMore();
  }
};
</script>

<template>
  <div ref="target" class="shop-modal-container animate__animated animate__fadeIn w-full h-full">
    <div class="shop-modal-content flex flex-col items-center justify-start overflow-hidden h-full">
      <div
        class="mt-0 flex w-full h-full flex-col items-center justify-start"
        style="margin-bottom: 0px; padding: 0px; background-color: transparent"
      >
        <div class="absolute right-0 top-1 flex">
          <img
            :src="`${closePressed ? '/images/common/close.webp' : '/images/common/close.webp'}`"
            style="z-index: 999; width: 40px; height: 40px; right: 5px; top: 3px"
            @click="close()"
          />
        </div>
        <div
          class="h-full w-full px-1 flex flex-col justify-start gap-1 relative overflow-y-auto overflow-x-hidden bg-palette-deep z-1"
        >
          <!-- Background Image - Fixed to cover entire screen -->
          <div class="absolute inset-0 pointer-events-none">
            <img
              src="/images/profile/profile_bg.webp"
              class="w-[100%] h-[100%] object-cover opacity-60"
            />
            <div
              class="absolute inset-0 bg-gradient-to-t from-palette-deep via-palette-deep/70 to-transparent"
            ></div>
            <div
              class="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-palette-deep"
            ></div>
          </div>
          <!-- Status Bar -->
          <!-- <div class="h-8 w-full flex items-center justify-between px-8 pt-2 z-50"></div> -->

          <!-- Centered & Scaled Avatar -->
          <div class="flex justify-center items-center pt-22 mb-12">
            <ProfileAvatar editable class="!ml-0" @edit="showProfileEditor = true" />
          </div>
          <div class="flex py-6 gap-2 flex-col mt-2 justify-center">
            <!-- Vertical Spacer to push content to bottom -->
            <!-- Large Stats Section -->
            <!-- Large Stats Section -->
            <div class="min-h-[28px]"></div>
            <div class="flex justify-center gap-4 z-20 mt-9 px-4">
              <div
                class="flex-1 flex items-center justify-center gap-3 bg-palette-navy/40 backdrop-blur-md rounded-2xl border border-white/5 hover:bg-palette-navy/60 transition-colors shadow-lg group cursor-default"
              >
                <img
                  src="/images/shop/shopcoin.avif"
                  class="w-10 h-10 object-contain drop-shadow-[0_0_8px_rgba(255,215,0,0.6)] group-hover:scale-110 transition-transform duration-300"
                />
                <div class="flex flex-col justify-center">
                  <span class="text-2xl font-black text-white drop-shadow-md leading-none"
                    >${{ userWithRelations?.activeWallet.creditBalance! / 100 }}</span
                  >
                  <span
                    class="text-[10px] uppercase tracking-widest text-palette-green font-bold group-hover:text-palette-green/80 transition-colors"
                    >Credits</span
                  >
                </div>
              </div>
              <div
                class="flex-1 flex items-center justify-center gap-3 bg-palette-navy/40 backdrop-blur-md p-3 rounded-2xl border border-white/5 hover:bg-palette-navy/60 transition-colors shadow-lg group cursor-default"
              >
                <img
                  src="/images/vip/Bronze.webp"
                  class="w-10 h-10 object-contain drop-shadow-[0_0_8px_rgba(205,127,50,0.6)] group-hover:scale-110 transition-transform duration-300"
                />
                <div class="flex flex-col justify-center">
                  <span class="text-2xl font-black text-white drop-shadow-md leading-none">{{
                    vipLevel
                  }}</span>
                  <span
                    class="text-[10px] uppercase tracking-widest text-palette-pink font-bold group-hover:text-palette-pink/80 transition-colors"
                    >VIP Rank</span
                  >
                </div>
              </div>
            </div>

            <!-- Bio Input Section -->
            <!-- <div class="flex-1 flex items-center px-4 z-20">
              <textarea
                class="w-full h-24 bg-palette-navy/30 backdrop-blur-md rounded-2xl p-4 text-white shadow-xl border border-white/5 resize-none transition-all placeholder:text-slate-500 hover:bg-palette-navy/50 focus:bg-palette-navy/60 focus:ring-1 focus:ring-palette-green/50 outline-none"
                placeholder="Whats on your mind?..."
              ></textarea>
            </div> -->
          </div>

          <!-- Summary Global Stats (Pushed to bottom section) -->
          <!-- <div class="px-4 mb-4 z-20">
            <div class="flex justify-between items-center bg-palette-navy/50 backdrop-blur-md p-4 rounded-xl border border-palette-panel/70 shadow-2xl">
              <ProfileStats label="GLOBAL LVL" value="88" color="text-palette-green" />
              <div class="w-[1px] h-8 bg-palette-panel"></div>
              <ProfileStats label="BATTLES" value="1,240" color="text-palette-purple" />
              <div class="w-[1px] h-8 bg-palette-panel"></div>
              <ProfileStats label="RANK" value="SSS" color="text-palette-pink" />
            </div>
          </div> -->
          <div class="grid grid-cols-3 gap-2 px-3 mb-2">
            <div class="casino-panel flex flex-col items-center justify-center rounded-xl p-3">
              <span class="text-[10px] font-bold text-slate-100 mb-1 uppercase tracking-wider"
                >Balance</span
              >
              <span class="text-base font-extrabold gold-text">$12,450</span>
            </div>
            <div class="casino-panel flex flex-col items-center justify-center rounded-xl p-3">
              <span class="text-[10px] font-bold text-slate-100 mb-1 uppercase tracking-wider"
                >Total Wins</span
              >
              <span class="text-base font-bold text-white">$45.2k</span>
            </div>
            <div class="casino-panel flex flex-col items-center justify-center rounded-xl p-3">
              <span class="text-[10px] font-bold text-slate-100 mb-1 uppercase tracking-wider"
                >Rank</span
              >
              <span class="text-base font-bold text-primary">#128</span>
            </div>
          </div>
          <!-- Tab Bar -->
          <div class="px-3 z-20">
            <div class="flex justify-center items-center gap-4">
              <span
                :class="[
                  'text-sm my-4 font-black tracking-widest transition-all duration-300',
                  !isSignUpMode ? 'text-white scale-110' : 'text-slate-400 opacity-70',
                ]"
                style="font-family: &quot;Onacona&quot;, sans-serif"
                >RECENT</span
              >
              <button
                class="relative my-5 w-20 h-8 rounded-full bg-[#0a0212] border border-purple-500/30 shadow-[0_0_15px_rgba(168,85,247,0.2)] transition-all duration-300 hover:border-purple-400 group"
                @click="toggleMode"
              >
                <div
                  :class="[
                    'absolute top-0.5 w-8 min-w-8 h-7 rounded-full bg-gradient-to-tr from-purple-500 to-blue-400 shadow-[0_0_10px_rgba(168,85,247,0.5)] transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] flex items-center justify-center',
                    isSignUpMode ? 'left-[46px]' : 'left-[2px]',
                  ]"
                >
                  <div class="w-2 h-2 rounded-full bg-white/60 blur-[0.5px]"></div>
                </div>
              </button>
              <span
                :class="[
                  'text-sm font-black tracking-widest transition-all duration-300',
                  isSignUpMode ? 'text-white scale-110' : 'text-slate-400 opacity-70',
                ]"
                style="font-family: &quot;Onacona&quot;, sans-serif"
                >TOP WINS</span
              >
            </div>
          </div>
          <div class="flip-card-perspective">
            <div class="flip-card__inner" :class="{ 'is-flipped': isSignUpMode }">
              <div class="flip-card__front">
                <CashflowContainer title="RECENT GAMES" class="mt-4">
                  <div class="rounded-3xl overflow-hidden">
                    <div
                      ref="scrollContainer"
                      class="flex flex-col max-h-[400px] overflow-y-auto [&::-webkit-scrollbar]:hidden"
                      style="scrollbar-width: none; -ms-overflow-style: none"
                    >
                      <!-- Display first 8 items initially, then load more via infinite scroll -->
                      <template v-if="recentGames.length > 0">
                        <div
                          v-for="(game, index) in recentGames"
                          :key="game.id"
                          class="grid grid-cols-6 onacona p-1 border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition-colors w-full items-center group"
                          :class="{
                            'opacity-50': isLoading && index >= recentGames.length - limit,
                          }"
                        >
                          <!-- Game Info -->
                          <div class="col-span-3 flex items-center gap-4">
                            <div
                              class="w-12 h-12 rounded-xl overflow-hidden shadow-md border border-white/5 shrink-0"
                            >
                              <img
                                :src="game.gameImage"
                                :alt="game.gameName"
                                class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                              />
                            </div>
                            <div class="min-w-0 justify-center align-center flex-col">
                              <h4 class="text-white justify-center font-bold text-sm truncate">
                                {{ game.gameName }}
                              </h4>
                              <span class="text-xs text-slate-500 font-medium">Casino</span>
                            </div>
                          </div>

                          <!-- Date -->
                          <div class="text-center col-span-2">
                            <div class="text-xs font-bold text-slate-300 font-body">
                              {{ game.date }}
                            </div>
                            <div class="text-[10px] text-slate-500 font-bold font-body">
                              {{ game.time }}
                            </div>
                          </div>

                          <!-- Payout -->
                          <div class="col-span-1 text-right flex justify-end items-center gap-2">
                            <span
                              class="text-sm font-bold font-body"
                              :class="game.status === 'win' ? 'text-green-400' : 'text-slate-500'"
                            >
                              {{ game.payout }}
                            </span>
                            <span
                              v-if="game.status === 'win'"
                              name="i-lucide-arrow-up-right"
                              class="w-4 h-4 text-green-400"
                            />
                            <span
                              v-else
                              name="i-lucide-arrow-down-right"
                              class="w-4 h-4 text-slate-500"
                            />
                          </div>
                        </div>
                      </template>

                      <!-- Loading state -->
                      <div v-if="isLoading" class="p-5 pt-8 text-center">
                        <div class="flex flex-col items-center gap-3">
                          <div
                            class="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"
                          ></div>
                          <span class="text-slate-400 text-xs font-medium"
                            >Loading more games...</span
                          >
                        </div>
                      </div>

                      <!-- End of results -->
                      <div
                        v-if="!hasMore && gameHistory.length > 0"
                        class="p-4 text-center border-t border-white/5"
                      >
                        <span class="text-slate-500 text-xs font-medium"
                          >You've reached the end of the game history</span
                        >
                      </div>

                      <!-- Empty state -->
                      <div
                        v-if="!isLoading && gameHistory.length === 0"
                        class="p-10 text-center text-slate-500 text-xs font-medium"
                      >
                        No games found.
                      </div>
                    </div>
                  </div>
                </CashflowContainer>
              </div>
              <div class="flip-card__back">
                <CashflowContainer title="TOP WINS" class="mt-4">
                  <div class="rounded-3xl overflow-hidden">
                    <!-- <div class="grid grid-cols-5 p-6 border-b border-white/5 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      <div class="col-span-2">Game</div>
                      <div class="text-center">Date & Time</div>
                      <div class="text-center">Bet Amount</div>
                      <div class="text-right">Payout</div>
                    </div> -->
                    <div
                      ref="scrollContainer"
                      class="flex flex-col max-h-[400px] overflow-y-auto [&::-webkit-scrollbar]:hidden"
                      style="scrollbar-width: none; -ms-overflow-style: none"
                    >
                      <!-- Display first 8 items initially, then load more via infinite scroll -->
                      <template v-if="gameHistory.length > 0">
                        <div
                          v-for="(game, index) in gameHistory"
                          :key="game.id"
                          class="grid grid-cols-6 onacona p-1 border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition-colors w-full items-center group"
                          :class="{
                            'opacity-50': isLoading && index >= gameHistory.length - limit,
                          }"
                        >
                          <!-- Game Info -->
                          <div class="col-span-3 flex items-center gap-4">
                            <div
                              class="w-12 h-12 rounded-xl overflow-hidden shadow-md border border-white/5 shrink-0"
                            >
                              <img
                                :src="game.gameImage"
                                :alt="game.gameName"
                                class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                              />
                            </div>
                            <div class="min-w-0 justify-center align-center flex-col">
                              <h4 class="text-white justify-center font-bold text-sm truncate">
                                {{ game.gameName }}
                              </h4>
                              <span class="text-xs text-slate-500 font-medium">Casino</span>
                            </div>
                          </div>

                          <!-- Date -->
                          <div class="text-center col-span-2">
                            <div class="text-xs font-bold text-slate-300 font-body">
                              {{ game.date }}
                            </div>
                            <div class="text-[10px] text-slate-500 font-bold font-body">
                              {{ game.time }}
                            </div>
                          </div>

                          <!-- Bet -->
                          <!-- <div class="text-center col-span-1">
                            <div class="text-xs font-bold text-slate-300 font-body">{{ game.betAmount }}</div>
                            <div v-if="game.status === 'win'" class="text-[10px] text-purple-400 font-bold">
                              {{ game.multiplier }}
                            </div>
                          </div> -->

                          <!-- Payout -->
                          <div class="col-span-1 text-right flex justify-end items-center gap-2">
                            <span
                              class="text-sm font-bold font-body"
                              :class="game.status === 'win' ? 'text-green-400' : 'text-slate-500'"
                            >
                              {{ game.payout }}
                            </span>
                            <span
                              v-if="game.status === 'win'"
                              name="i-lucide-arrow-up-right"
                              class="w-4 h-4 text-green-400"
                            />
                            <span
                              v-else
                              name="i-lucide-arrow-down-right"
                              class="w-4 h-4 text-slate-500"
                            />
                          </div>
                        </div>
                      </template>

                      <!-- Loading state -->
                      <div v-if="isLoading" class="p-5 pt-8 text-center">
                        <div class="flex flex-col items-center gap-3">
                          <div
                            class="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"
                          ></div>
                          <span class="text-slate-400 text-xs font-medium"
                            >Loading more games...</span
                          >
                        </div>
                      </div>

                      <!-- End of results -->
                      <div
                        v-if="!hasMore && gameHistory.length > 0"
                        class="p-4 text-center border-t border-white/5"
                      >
                        <span class="text-slate-500 text-xs font-medium"
                          >You've reached the end of the game history</span
                        >
                      </div>

                      <!-- Empty state -->
                      <div
                        v-if="!isLoading && gameHistory.length === 0"
                        class="p-10 text-center text-slate-500 text-xs font-medium"
                      >
                        No games found.
                      </div>
                    </div>
                  </div>
                </CashflowContainer>
              </div>
              <div v-if="currentItems.length === 0" class="text-center py-10">
                <p class="text-[#64748B] text-[9px] uppercase tracking-widest">No data available</p>
              </div>
            </div>
          </div>

          <!-- Bottom Footer Section -->
          <div class="px-4 pb-4">
            <!-- Footer Bar -->
            <div class="w-full flex items-center justify-center pt-2">
              <div class="w-24 h-1.5 bg-palette-panel rounded-full shadow-inner opacity-40"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Profile Editor Overlay -->
    <Transition
      enter-active-class="animate__animated animate__fadeInRight"
      leave-active-class="animate__animated animate__fadeOutRight"
    >
      <div v-if="showProfileEditor" class="fixed inset-0 z-1000">
        <ProfileEditor @close="showProfileEditor = false" />
      </div>
    </Transition>
  </div>
</template>

<style>
.casino-panel {
  background: linear-gradient(145deg, #1e133d 0%, #120b29 100%);
  border: 1px solid #4a2b82;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
}

.gold-text {
  background: linear-gradient(to bottom right, #fff3b0, #d4af37, #aa771c);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.custom-scrollbar::-webkit-scrollbar {
  width: 2px;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #1e293b;
  border-radius: 10px;
}

.list-enter-active,
.list-leave-active {
  transition: all 0.3s ease;
}

.list-enter-from {
  opacity: 0;
  transform: translateX(-15px);
}

.list-leave-to {
  opacity: 0;
  transform: scale(0.95);
}

@keyframes slide-up {
  0% {
    opacity: 0;
    transform: translateY(30px) scale(0.98);
    filter: blur(4px);
  }

  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: blur(0);
  }
}

.animate-slide-up {
  animation: slide-up 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}

/* Flip card styles */
.flip-card-perspective {
  /* perspective: 2000px; */
  width: 100%;
  min-height: 240px;
  position: relative;
  /* Key fix: prevent sub-pixel rendering issues */
  transform: translate3d(0, 0, 0);
}

.flip-card__inner {
  width: 100%;
  height: 100%;
  position: relative;
  transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  transform-style: preserve-3d;
  /* Removing will-change as it can cause permanent blur in some browsers */
}

.flip-card__inner.is-flipped {
  transform: rotateY(180deg);
}

.flip-card__front,
.flip-card__back {
  width: 100%;
  height: 100%;
  position: absolute;
  top: 0;
  left: 0;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  display: flex;
  flex-direction: column;
  /* Nudge the browser to render accurately */
  transform: rotateY(0deg) translateZ(0);
  -webkit-font-smoothing: subpixel-antialiased;
}

.flip-card__back {
  transform: rotateY(180deg) translateZ(0);
}

/* Hide the inactive side completely once flipped to avoid any rendering overhead/blur */
.flip-card__inner:not(.is-flipped) .flip-card__back {
  visibility: hidden;
  transition: visibility 0s 0.6s;
}

.flip-card__inner.is-flipped .flip-card__front {
  visibility: hidden;
  transition: visibility 0s 0.6s;
}

.flip-card__inner.is-flipped .flip-card__back {
  visibility: visible;
}

.flip-card__inner:not(.is-flipped) .flip-card__front {
  visibility: visible;
}
</style>

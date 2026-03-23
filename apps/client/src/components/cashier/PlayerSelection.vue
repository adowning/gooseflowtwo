<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { type CashierPlayer, useCashierStore } from "@/stores/cashier";

const store = useCashierStore();
const searchQuery = ref("");
const isLoading = ref(false);

// Load players on mount
onMounted(async () => {
  isLoading.value = true;
  try {
    await store.fetchPlayers();
  } finally {
    isLoading.value = false;
  }
});

// Use players from store
const players = computed(() => store.players);

const filteredPlayers = computed(() => {
  if (!searchQuery.value) return players.value;
  const query = searchQuery.value.toLowerCase();
  return players.value.filter(
    (p: CashierPlayer) =>
      (p.name?.toLowerCase() || "").includes(query) ||
      p.id.toLowerCase().includes(query) ||
      p.username.toLowerCase().includes(query),
  );
});

async function handleSearch() {
  isLoading.value = true;
  try {
    await store.searchPlayers(searchQuery.value);
  } finally {
    isLoading.value = false;
  }
}

function selectPlayer(player: (typeof players.value)[0]) {
  store.selectedPlayer = player;
  store.navigateTo("bundle");
}

function formatCurrency(value: number): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function truncateId(id: string): string {
  if (id.length <= 8) return id;
  return id.slice(0, 8) + "...";
}
</script>

<template>
  <div class="flex flex-col h-full overflow-hidden relative">
    <div class="px-6 mb-6 shrink-0 pt-4">
      <h1 class="text-2xl font-bold onacona text-white mb-1">Identify Player</h1>
      <p class="text-sm text-text-muted py-2">Select a player to begin transaction</p>
    </div>

    <div class="px-6 mb-8 pb-4 z-20">
      <div class="relative group">
        <div class="absolute inset-y-0 left-4 flex items-center pointer-events-none">
          <span class="material-symbols-outlined text-primary">search</span>
        </div>
        <input
          v-model="searchQuery"
          class="w-full bg-slate-900/60 border border-white/10 rounded-2xl py-2 pl-12 pr-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all font-medium backdrop-blur-sm"
          placeholder="Search ID or name..."
          type="text"
          @input="handleSearch"
        />
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="flex-1 flex items-center justify-center">
      <div class="flex flex-col items-center gap-4">
        <div
          class="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"
        ></div>
        <p class="text-text-muted text-sm">Loading players...</p>
      </div>
    </div>

    <!-- Empty State -->
    <div
      v-else-if="filteredPlayers.length === 0"
      class="flex-1 flex items-center justify-center px-6"
    >
      <div class="text-center">
        <span class="material-symbols-outlined text-4xl text-text-muted mb-2">person_off</span>
        <p class="text-text-muted">No players found</p>
      </div>
    </div>

    <!-- Player List -->
    <div v-else class="flex-1 px-6 overflow-y-auto flex flex-col gap-2.5 custom-scrollbar pb-4">
      <div
        v-for="(player, index) in filteredPlayers"
        :key="player.id"
        class="player-card"
        :style="{
          animationDelay: `${(typeof index === 'number' ? index : parseInt(index, 10)) * 100}ms`,
        }"
        @click="selectPlayer(player)"
      >
        <div class="player-card-inner">
          <div class="flex items-center gap-3">
            <div class="relative">
              <img
                :src="player.avatar || '/images/avatars/default.webp'"
                class="size-16 rounded-xl object-cover border border-white/10"
                :alt="player.name || undefined"
              />
              <div
                class="absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-[#1a0f2e]"
                :class="player.status === 'online' ? 'bg-accent-green' : 'bg-accent-pink'"
              ></div>
            </div>
            <div class="flex flex-col justify-center items-start">
              <h3 class="font-bold text-white text-base leading-tight text-left">
                {{ player.name }}
              </h3>
              <span class="text-[10px] text-[#7c6fa8] font-mono text-left"
                >ID: {{ truncateId(player.id) }}</span
              >
            </div>
          </div>
          <div class="text-right">
            <span class="block text-[10px] text-[#7c6fa8] font-bold uppercase mb-0.5">Balance</span>
            <div class="flex items-center justify-end gap-1">
              <img src="@/assets/img/icons/coin.svg" alt="coin" class="w-4 h-4" />
              <span class="text-white font-bold text-base">{{
                formatCurrency(player.balance).split(".")[0]
              }}</span>
              <span class="text-[#c1c1c1] text-sm"
                >.{{ formatCurrency(player.balance).split(".")[1] || "00" }}</span
              >
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.player-card {
  width: 100%;
  height: 80px;
  position: relative;
  padding: 1px;
  z-index: 1;
  cursor: pointer;
  opacity: 0;
  border-radius: 15px;
  transition:
    transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1),
    box-shadow 0.3s ease;
  animation: slide-up 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;

  /* 3D Depth Shadows with Blue Glow */
  box-shadow:
    0 10px 15px -3px rgba(0, 0, 0, 0.4),
    0 4px 6px -2px rgba(0, 0, 0, 0.2),
    0 0 20px rgba(59, 130, 246, 0.3),
    inset 0 0 10px rgba(59, 130, 246, 0.1);
}

.player-card:hover {
  transform: translateY(-4px) scale(1.005);
  /* Enhanced shadow and bright blue glow */
  box-shadow:
    0 20px 25px -5px rgba(0, 0, 0, 0.5),
    0 0 40px rgba(59, 130, 246, 0.6),
    0 0 60px rgba(59, 130, 246, 0.3),
    inset 0 0 20px rgba(59, 130, 246, 0.15);
}

.player-card::before {
  content: "";
  width: 100%;
  height: 100%;
  position: absolute;
  top: 0;
  left: 0;
  border-radius: 15px;
  /* Bright Blue Border Gradient - More Pronounced */
  background: linear-gradient(180deg, rgba(59, 130, 246, 0.3) 0%, #60a5fa 50%, #3b82f6 100%);
  z-index: -1;
}

.player-card-inner {
  width: 100%;
  height: 100%;
  border-radius: 14px;
  /* Deep Blue/Purple Gradient */
  background: linear-gradient(180deg, #2a1f45 0%, #150f25 100%);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 12px 0 0;

  /* Tactile Inner Highlights */
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.15),
    inset 0 -1px 0 rgba(0, 0, 0, 0.3);
}

@keyframes slide-up {
  from {
    opacity: 0;
    transform: translateY(30px) perspective(500px) rotateX(10deg);
  }
  to {
    opacity: 1;
    transform: translateY(0) perspective(500px) rotateX(0deg);
  }
}
</style>

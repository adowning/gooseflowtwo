<template>
  <div class="w-full h-full flex flex-col relative z-20">
    <!-- Header with Logo -->
    <div class="px-5 pt-3 pb-2 flex items-center justify-between shrink-0">
      <button
        class="w-9 h-9 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
        @click="handleBack"
      >
        <ChevronLeft class="w-5 h-5 text-white/70" />
      </button>
      <img
        alt="Cash Flow Casino"
        class="h-7 w-auto object-contain opacity-90"
        src="/images/logo.webp"
      />
      <div class="w-9"></div>
    </div>

    <!-- Loading State -->
    <div v-if="store.isPlayerDetailLoading" class="flex-1 flex items-center justify-center">
      <div class="flex items-center gap-3">
        <div
          class="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"
        ></div>
        <span class="text-slate-400 text-sm">Loading player...</span>
      </div>
    </div>

    <template v-else-if="store.playerDetail">
      <!-- Compact Profile Card -->
      <div class="px-5 shrink-0">
        <div class="bg-surface rounded-3xl p-5 border border-white/5 shadow-xl">
          <div class="flex items-center gap-4">
            <!-- Small Avatar -->
            <div class="relative shrink-0">
              <div
                class="w-16 h-16 rounded-2xl border-2 border-white/10 overflow-hidden bg-gradient-to-br from-purple-900 to-blue-900 shadow-lg flex items-center justify-center"
              >
                <img
                  v-if="store.playerDetail.avatar"
                  :src="store.playerDetail.avatar"
                  alt="Player"
                  class="w-full h-full object-cover"
                  @error="($event.target as HTMLImageElement).style.display = 'none'"
                />
                <span v-else class="text-lg font-bold text-white">{{ initials }}</span>
              </div>
              <div
                class="absolute -bottom-1 -right-1 w-5 h-5 bg-surface rounded-full flex items-center justify-center"
              >
                <div
                  class="w-3.5 h-3.5 rounded-full"
                  :class="store.playerDetail.status === 'ONLINE' ? 'bg-green-500' : 'bg-slate-500'"
                ></div>
              </div>
            </div>

            <!-- Player Info -->
            <div class="flex-1 min-w-0">
              <h2 class="text-lg font-bold text-white truncate">
                {{ store.playerDetail.displayName }}
              </h2>
              <p class="text-xs text-slate-500 font-medium">
                ID: #{{ store.playerDetail.id.slice(-8) }}
              </p>
              <div class="flex items-center gap-2 mt-1.5">
                <span
                  class="text-[10px] font-bold text-purple-400 bg-purple-400/10 px-2 py-0.5 rounded-full"
                >
                  VIP {{ store.playerDetail.vipLevel }}
                </span>
                <span class="text-[10px] text-slate-500">{{ store.playerDetail.status }}</span>
              </div>
            </div>

            <!-- Balance -->
            <div class="text-right shrink-0">
              <div class="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-0.5">
                Balance
              </div>
              <div class="text-xl font-bold text-green-400">
                ${{ formatCredits(store.playerDetail.creditBalance) }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Stats Row -->
      <div class="px-5 mt-4 shrink-0">
        <div class="grid grid-cols-3 gap-3">
          <div class="bg-surface rounded-2xl p-3 border border-white/5 text-center">
            <div class="text-xs text-slate-500 font-bold uppercase mb-1">Total Bets</div>
            <div class="text-sm font-bold text-white">{{ totalBets }}</div>
          </div>
          <div class="bg-surface rounded-2xl p-3 border border-white/5 text-center">
            <div class="text-xs text-slate-500 font-bold uppercase mb-1">Total Won</div>
            <div class="text-sm font-bold text-green-400">${{ totalWon }}</div>
          </div>
          <div class="bg-surface rounded-2xl p-3 border border-white/5 text-center">
            <div class="text-xs text-slate-500 font-bold uppercase mb-1">Wagered</div>
            <div class="text-sm font-bold text-white">${{ totalWagered }}</div>
          </div>
        </div>
      </div>

      <!-- Wagering Progress -->
      <div class="px-5 mt-4 shrink-0">
        <div class="bg-surface rounded-2xl p-4 border border-white/5">
          <div class="flex justify-between items-center mb-2">
            <span class="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Wagering Progress
            </span>
            <span class="text-sm font-bold text-blue-400">{{ wageringPercentage }}%</span>
          </div>
          <div class="h-2.5 bg-black/40 rounded-full overflow-hidden border border-white/5 p-0.5">
            <div
              class="h-full bg-gradient-to-r from-blue-600 to-cyan-400 rounded-full shadow-[0_0_10px_rgba(59,130,246,0.4)]"
              :style="{ width: `${wageringPercentage}%` }"
            ></div>
          </div>
          <div class="flex justify-between mt-2 text-[10px] text-slate-500 font-medium">
            <span>${{ totalWagered }} wagered</span>
            <span>Target: ${{ wageringTarget }}</span>
          </div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="px-5 mt-4 grid grid-cols-2 gap-3 shrink-0">
        <button
          class="bg-green-500/10 hover:bg-green-500/20 text-green-400 font-bold py-3 rounded-2xl flex items-center justify-center gap-2 border border-green-500/20 transition-all active:scale-95 text-sm"
        >
          <PlusCircle class="w-4 h-4" />
          Deposit
        </button>
        <button
          class="bg-pink-500/10 hover:bg-pink-500/20 text-pink-400 font-bold py-3 rounded-2xl flex items-center justify-center gap-2 border border-pink-500/20 transition-all active:scale-95 text-sm"
        >
          <Banknote class="w-4 h-4" />
          Withdraw
        </button>
      </div>

      <!-- Tabs -->
      <div class="mt-5 flex-1 flex flex-col overflow-hidden">
        <div class="flex px-5 border-b border-white/10 shrink-0">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            :class="[
              'flex-1 py-3 text-[11px] font-bold uppercase tracking-wider transition-colors',
              activeTab === tab.id
                ? 'text-white border-b-2 border-blue-500'
                : 'text-slate-500 hover:text-white/70',
            ]"
            @click="activeTab = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>

        <!-- Tab Content -->
        <div class="flex-1 overflow-y-auto px-5 py-4 space-y-3 pb-24">
          <!-- Highest Wins Tab -->
          <template v-if="activeTab === 'wins'">
            <div
              v-for="game in store.playerDetail.gameHistory.slice(0, 10)"
              :key="game.id"
              class="bg-surface rounded-2xl p-4 border border-white/5 flex items-center justify-between"
            >
              <div class="flex items-center gap-3">
                <div
                  class="w-10 h-10 rounded-xl flex items-center justify-center"
                  :class="game.status === 'win' ? 'bg-green-500/10' : 'bg-slate-500/10'"
                >
                  <Medal
                    class="w-5 h-5"
                    :class="game.status === 'win' ? 'text-green-400' : 'text-slate-400'"
                  />
                </div>
                <div>
                  <h4 class="text-sm font-bold text-white">{{ game.gameName }}</h4>
                  <p class="text-[10px] text-slate-500">{{ game.time }}</p>
                </div>
              </div>
              <div class="text-right">
                <span
                  class="text-sm font-bold"
                  :class="game.status === 'win' ? 'text-green-400' : 'text-slate-400'"
                >
                  {{ game.result }}
                </span>
                <p class="text-[10px] text-slate-500">Bet: {{ game.wager }}</p>
              </div>
            </div>
          </template>

          <!-- Deposits Tab -->
          <template v-if="activeTab === 'deposits'">
            <div
              v-for="tx in depositTransactions"
              :key="tx.id"
              class="bg-surface rounded-2xl p-4 border border-white/5 flex items-center justify-between"
            >
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                  <Wallet class="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <h4 class="text-sm font-bold text-white">{{ tx.method }} Deposit</h4>
                  <p class="text-[10px] text-slate-500">{{ tx.date }}</p>
                </div>
              </div>
              <div class="text-right">
                <span class="text-sm font-bold text-white">{{ tx.amount }}</span>
                <p
                  class="text-[10px]"
                  :class="
                    tx.status === 'Completed'
                      ? 'text-green-400'
                      : tx.status === 'Processing'
                        ? 'text-yellow-400'
                        : 'text-red-400'
                  "
                >
                  {{ tx.status }}
                </p>
              </div>
            </div>
          </template>

          <!-- Withdrawals Tab -->
          <template v-if="activeTab === 'withdrawals'">
            <div
              v-for="tx in withdrawalTransactions"
              :key="tx.id"
              class="bg-surface rounded-2xl p-4 border border-white/5 flex items-center justify-between"
            >
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-pink-500/10 flex items-center justify-center">
                  <Banknote class="w-5 h-5 text-pink-400" />
                </div>
                <div>
                  <h4 class="text-sm font-bold text-white">Withdrawal</h4>
                  <p class="text-[10px] text-slate-500">{{ tx.date }}</p>
                </div>
              </div>
              <div class="text-right">
                <span class="text-sm font-bold text-white">{{ tx.amount }}</span>
                <p
                  class="text-[10px]"
                  :class="
                    tx.status === 'Completed'
                      ? 'text-green-400'
                      : tx.status === 'Processing'
                        ? 'text-yellow-400'
                        : 'text-red-400'
                  "
                >
                  {{ tx.status }}
                </p>
              </div>
            </div>
          </template>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { Banknote, ChevronLeft, Medal, PlusCircle, Wallet } from "lucide-vue-next";
import { computed, onMounted, ref, watch } from "vue";
import { useOperatorStore } from "@/stores/operator.store";

const store = useOperatorStore();

const tabs = [
  { id: "wins", label: "Highest Wins" },
  { id: "deposits", label: "Deposits" },
  { id: "withdrawals", label: "Withdrawals" },
];

const activeTab = ref("wins");

// Fetch player detail when component mounts or selected player changes
onMounted(() => {
  if (store.selectedPlayer?.id) {
    store.fetchPlayerDetail(store.selectedPlayer.id);
  }
});

watch(
  () => store.selectedPlayer?.id,
  (newPlayerId) => {
    if (newPlayerId) {
      store.fetchPlayerDetail(newPlayerId);
    }
  },
);

const handleBack = () => {
  store.clearSelectedPlayer();
  store.clearPlayerDetail();
};

const initials = computed(() => {
  return store.playerDetail?.displayName?.substring(0, 2).toUpperCase() || "??";
});

const formatCredits = (cents: number | undefined): string => {
  if (!cents) return "0.00";
  return (cents / 100).toFixed(2);
};

const totalBets = computed(() => {
  const stat = store.playerDetail?.playerStats?.find((s) => s.label === "Total Bets");
  return stat?.value || "0";
});

const totalWon = computed(() => {
  const stat = store.playerDetail?.playerStats?.find((s) => s.label === "Total Won");
  return stat?.value?.replace("$", "") || "0.00";
});

const totalWagered = computed(() => {
  const stat = store.playerDetail?.playerStats?.find((s) => s.label === "Total Wagered");
  return stat?.value?.replace("$", "") || "0.00";
});

const wageringPercentage = computed(() => {
  return store.playerDetail?.wageringProgress || 0;
});

const wageringTarget = computed(() => {
  const wagered = parseFloat(totalWagered.value) || 0;
  const percentage = wageringPercentage.value || 0;
  if (percentage === 0) return "0.00";
  return ((wagered / percentage) * 100).toFixed(2);
});

const depositTransactions = computed(() => {
  return store.playerDetail?.transactions?.filter((t) => t.type === "deposit") || [];
});

const withdrawalTransactions = computed(() => {
  return store.playerDetail?.transactions?.filter((t) => t.type === "withdrawal") || [];
});
</script>

<!-- Styles in @/assets/operators.css -->

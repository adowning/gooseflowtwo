<template>
  <div class="space-y-3">
    <div class="flex justify-between items-center">
      <h2 class="text-[10px] font-bold uppercase tracking-widest text-white/50">Recent Activity</h2>
      <button class="text-[9px] text-accent-blue font-bold hover:text-white transition-colors">
        View All
      </button>
    </div>

    <div class="flex gap-2 overflow-x-auto no-scrollbar pb-2">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        @click="activeTab = tab.id"
        :class="[
          'px-3 py-1.5 rounded-full text-[10px] font-bold whitespace-nowrap transition-all',
          activeTab === tab.id
            ? 'bg-accent-blue text-white'
            : 'bg-white/5 text-white/60 hover:bg-white/10',
        ]"
      >
        {{ tab.label }}
      </button>
    </div>

    <div v-if="activeTab === 'activity'">
      <ActivityItem
        v-for="activity in store.recentActivity"
        :key="activity.id"
        :item="activity"
        :type="activity.type"
      />
    </div>

    <div v-else-if="activeTab === 'withdrawals'">
      <ActivityItem v-for="w in store.withdrawals" :key="w.id" :item="w" type="withdrawal" />
      <div v-if="store.withdrawals.length === 0" class="text-center text-white/40 text-xs py-4">
        No withdrawals yet
      </div>
    </div>

    <div v-else-if="activeTab === 'deposits'">
      <ActivityItem v-for="d in store.deposits" :key="d.id" :item="d" type="deposit" />
      <div v-if="store.deposits.length === 0" class="text-center text-white/40 text-xs py-4">
        No deposits yet
      </div>
    </div>

    <div v-else-if="activeTab === 'biggest'">
      <WinItem v-for="w in store.biggestWins" :key="w.id" :item="w" />
      <div v-if="store.biggestWins.length === 0" class="text-center text-white/40 text-xs py-4">
        No wins recorded yet
      </div>
    </div>

    <div v-else-if="activeTab === 'luckiest'">
      <WinItem v-for="w in store.luckiestWins" :key="w.id" :item="w" :showMultiplier="true" />
      <div v-if="store.luckiestWins.length === 0" class="text-center text-white/40 text-xs py-4">
        No wins recorded yet
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useOperatorStore } from "@/stores/operator.store";
import ActivityItem from "./ActivityItem.vue";
import WinItem from "./WinItem.vue";

const store = useOperatorStore();
const activeTab = ref("activity");

const tabs = [
  { id: "activity", label: "Recent" },
  { id: "withdrawals", label: "Withdrawals" },
  { id: "deposits", label: "Deposits" },
  { id: "biggest", label: "Biggest Wins" },
  { id: "luckiest", label: "Luckiest Wins" },
];

onMounted(() => {
  store.fetchWithdrawals();
  store.fetchDeposits();
  store.fetchBiggestWins();
  store.fetchLuckiestWins();
});
</script>

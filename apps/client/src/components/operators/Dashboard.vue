<template>
  <!-- Header -->
  <div class="px-6 pb-4 flex items-center justify-between mr-8 gap-4 shrink-0 relative z-10">
    <div>
      <h1 class="text-xl font-black tracking-tight onacona uppercase">Operator Panel</h1>
      <p
        class="text-[10px] text-accent-blue font-bold uppercase tracking-widest flex items-center gap-1"
      >
        <span class="w-1.5 h-1.5 rounded-full bg-accent-green animate-pulse"></span>
        Live Dashboard
      </p>
    </div>
    <!-- <div class="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center bg-white/5 relative">
      <Bell class="w-5 h-5 text-white/70" />
      <div class="absolute top-2 right-2 w-2 h-2 bg-accent-pink rounded-full border border-brand-navy"></div>
    </div> -->
  </div>

  <!-- Scroll Area -->
  <div class="flex-1 overflow-y-auto px-5 space-y-6 pb-28 no-scrollbar relative z-10">
    <!-- KPI Cards -->
    <div class="grid grid-cols-3 gap-3">
      <div
        v-for="metric in store.metrics"
        :key="metric.label"
        :class="['glass-card rounded-2xl p-3 flex flex-col gap-1', metric.cardClass]"
      >
        <span :class="['text-[9px] font-bold uppercase', metric.textClass]">{{
          metric.label
        }}</span>
        <span class="text-lg font-black">{{ metric.value }}</span>
        <span :class="['text-[8px] font-bold', metric.trendColor]">{{ metric.trend }}</span>
      </div>
    </div>

    <!-- Revenue Flow Chart -->
    <div class="glass-card rounded-3xl p-5 relative overflow-hidden">
      <div class="flex justify-between items-center mb-6">
        <div>
          <h2 class="text-sm font-bold">Revenue Flow</h2>
          <p class="text-[10px] text-white/40">Last 24 Hours</p>
        </div>
        <div class="flex gap-3">
          <div class="flex items-center gap-1.5">
            <div class="w-2 h-2 rounded-full bg-accent-pink"></div>
            <span class="text-[9px] font-bold text-white/60">Rev</span>
          </div>
          <div class="flex items-center gap-1.5">
            <div class="w-2 h-2 rounded-full bg-accent-green"></div>
            <span class="text-[9px] font-bold text-white/60">With</span>
          </div>
        </div>
      </div>
      <div class="h-40 w-full relative flex items-end justify-between px-1">
        <svg
          class="absolute inset-0 w-full h-full overflow-visible"
          preserveAspectRatio="none"
          viewBox="0 0 100 100"
        >
          <path
            v-if="revenuePath"
            class="neon-line"
            :d="revenuePath"
            fill="none"
            stroke="#ec4899"
            stroke-width="2.5"
          ></path>
          <path
            v-if="winningsPath"
            class="neon-line"
            :d="winningsPath"
            fill="none"
            stroke="#22c55e"
            stroke-width="2.5"
          ></path>
        </svg>
        <div class="absolute inset-0 flex flex-col justify-between opacity-5 pointer-events-none">
          <div class="w-full h-[1px] bg-white"></div>
          <div class="w-full h-[1px] bg-white"></div>
          <div class="w-full h-[1px] bg-white"></div>
          <div class="w-full h-[1px] bg-white"></div>
        </div>
      </div>
      <div class="flex justify-between mt-4 px-1">
        <span
          v-for="time in ['04:00', '08:00', '12:00', '16:00', '20:00', '00:00']"
          :key="time"
          class="text-[8px] font-bold text-white/30 tracking-tighter"
          >{{ time }}</span
        >
      </div>
    </div>

    <!-- Secondary Stats Grid -->
    <div class="grid grid-cols-2 gap-4">
      <div class="glass-card rounded-2xl p-4 flex flex-col items-center">
        <h3
          class="text-[10px] font-bold uppercase tracking-wider text-white/60 mb-4 w-full text-left"
        >
          Popular Games
        </h3>
        <div class="relative w-24 h-24 flex items-center justify-center">
          <svg class="w-full h-full -rotate-90" viewBox="0 0 36 36">
            <circle
              cx="18"
              cy="18"
              fill="none"
              r="16"
              stroke="rgba(255,255,255,0.05)"
              stroke-width="3"
            ></circle>
            <circle
              class="neon-line"
              cx="18"
              cy="18"
              fill="none"
              r="16"
              stroke="#ec4899"
              stroke-dasharray="40 100"
              stroke-width="3"
            ></circle>
            <circle
              class="neon-line"
              cx="18"
              cy="18"
              fill="none"
              r="16"
              stroke="#22c55e"
              stroke-dasharray="25 100"
              stroke-dashoffset="-40"
              stroke-width="3"
            ></circle>
            <circle
              class="neon-line"
              cx="18"
              cy="18"
              fill="none"
              r="16"
              stroke="#eab308"
              stroke-dasharray="20 100"
              stroke-dashoffset="-65"
              stroke-width="3"
            ></circle>
          </svg>
          <div class="absolute flex flex-col items-center">
            <span class="text-xs font-black">Top 3</span>
          </div>
        </div>
        <div class="mt-4 space-y-1 w-full">
          <div
            v-for="game in store.gameStats"
            :key="game.name"
            class="flex justify-between items-center text-[8px] font-bold"
          >
            <span :class="game.colorClass">{{ game.name }}</span>
            <span>{{ game.value }}%</span>
          </div>
        </div>
      </div>
      <div class="glass-card rounded-2xl p-4">
        <h3 class="text-[10px] font-bold uppercase tracking-wider text-white/60 mb-4">
          Hourly Traffic
        </h3>
        <div class="h-24 flex items-end justify-between gap-1">
          <div
            v-for="(bar, index) in store.trafficData"
            :key="index"
            :class="[
              'w-full rounded-t-sm transition-all duration-500',
              bar.highlight
                ? 'bg-accent-blue/80 shadow-[0_0_8px_rgba(59,130,246,0.5)]'
                : 'bg-accent-blue/30',
            ]"
            :style="{ height: bar.height }"
          ></div>
        </div>
        <div class="flex justify-between mt-3 text-[8px] font-bold text-white/30">
          <span>12p</span>
          <span>3p</span>
          <span>6p</span>
          <span>9p</span>
          <span>12a</span>
        </div>
      </div>
    </div>

    <!-- Recent Activity List -->
    <ActivityTabs />
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useOperatorStore } from "@/stores/operator.store";
import ActivityTabs from "./ActivityTabs.vue";

const store = useOperatorStore();

// Generate SVG path from revenue data
function generateLinePath(data: number[], maxVal: number): string {
  if (!data.length || maxVal === 0) return "";

  const points = data.map((val, i) => {
    const x = (i / (data.length - 1)) * 100;
    const y = 100 - (val / maxVal) * 100;
    return { x, y };
  });

  if (points.length < 2) return "";

  // Build smooth bezier curve
  let path = `M${points[0]!.x},${points[0]!.y}`;

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]!;
    const curr = points[i]!;
    const cpX = (prev.x + curr.x) / 2;
    path += ` Q${cpX},${prev.y} ${curr.x},${curr.y}`;
  }

  return path;
}

const revenuePath = computed(() => {
  const data = store.revenueFlow;
  if (!data.length) return "";
  const revenues = data.map((d) => d.revenue);
  const maxRev = Math.max(...revenues, 1);
  return generateLinePath(revenues, maxRev);
});

const winningsPath = computed(() => {
  const data = store.revenueFlow;
  if (!data.length) return "";
  const winnings = data.map((d) => d.winnings);
  const maxWin = Math.max(...winnings, 1);
  return generateLinePath(winnings, maxWin);
});
</script>

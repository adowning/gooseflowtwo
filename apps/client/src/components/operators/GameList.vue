<template>
  <div class="w-full h-full flex flex-col">
    <!-- Header -->
    <div class="px-6 pb-4 mr-8 flex items-center justify-between shrink-0">
      <div>
        <h1 class="text-xl font-black tracking-tight onacona uppercase">Game Stats</h1>
        <p class="text-[10px] text-accent-blue font-bold uppercase tracking-widest">
          Performance Analytics
        </p>
      </div>
      <!-- <div class="glass-card flex items-center gap-2 px-3 py-1.5 rounded-full border-accent-purple/30">
        <span class="material-symbols-outlined text-accent-purple text-sm">calendar_today</span>
        <span class="text-[10px] font-bold uppercase tracking-wider text-white/70">Last 24h</span>
      </div> -->
    </div>

    <!-- Summary Grid -->
    <div class="px-5 py-4 grid grid-cols-3 gap-3 shrink-0 relative z-10">
      <div class="glass-card neon-purple rounded-2xl p-3 flex flex-col items-center text-center">
        <span class="text-[8px] font-bold text-white/50 uppercase tracking-tighter mb-1"
          >Total GGR</span
        >
        <span class="text-sm font-black text-accent-green">$142.5k</span>
        <div class="mt-1 flex items-center text-[7px] text-accent-green">
          <TrendingUp class="w-2 h-2 mr-0.5" /> 12%
        </div>
      </div>
      <div
        class="glass-card neon-purple rounded-2xl p-3 flex flex-col items-center text-center border-accent-pink/20"
      >
        <span class="text-[8px] font-bold text-white/50 uppercase tracking-tighter mb-1"
          >Top Game</span
        >
        <span class="text-sm font-black text-white">Slots</span>
        <span class="text-[7px] text-white/40 uppercase mt-1">4.2k Play</span>
      </div>
      <div class="glass-card neon-purple rounded-2xl p-3 flex flex-col items-center text-center">
        <span class="text-[8px] font-bold text-white/50 uppercase tracking-tighter mb-1"
          >House Edge</span
        >
        <span class="text-sm font-black text-accent-blue">3.42%</span>
        <div class="mt-1 flex items-center text-[7px] text-white/30">Target: 3.5%</div>
      </div>
    </div>

    <!-- Game List Scroll Area -->
    <div class="flex-1 overflow-y-auto px-5 space-y-3 pb-28 pt-2 no-scrollbar relative z-10">
      <div
        v-for="game in typedGames"
        :key="game.name"
        class="glass-card rounded-2xl p-4 flex flex-col gap-3 relative overflow-hidden active:scale-95 transition-transform !border-2"
        :class="getPerformanceBorderClass(game)"
        @click="operatorStore.selectGame(game)"
      >
        <div
          v-if="game.highlight"
          class="absolute top-0 right-0 px-2 py-1 bg-accent-yellow text-[8px] font-black text-black rounded-bl-lg uppercase tracking-wider"
        >
          Top Performer
        </div>

        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div
              class="w-12 h-12 rounded-xl flex items-center justify-center border overflow-hidden bg-brand-purple-deep"
              :class="`bg-${game.color}/10 border-${game.color}/30`"
            >
              <img
                :src="`https://images.cashflowcasino.com/${game.name}.webp`"
                alt="Game"
                class="w-full h-full object-cover"
                @error="handleImageError"
              />
              <div class="hidden w-full h-full items-center justify-center">
                <component
                  :is="getGameIcon(game.icon)"
                  class="w-6 h-6"
                  :class="`text-${game.color}`"
                />
              </div>
            </div>
            <div>
              <h3 class="text-sm font-black">{{ game.name }}</h3>
              <p class="text-[10px] text-white/40">Active: {{ game.active }} players</p>
            </div>
          </div>
          <div class="w-20 h-10">
            <SparklineChart :data="game.chartData" :color="game.stroke" height="40px" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4 border-t border-white/5 pt-3">
          <div>
            <p class="text-[9px] text-white/40 uppercase font-bold">Total Bet</p>
            <p class="text-xs font-black text-white">{{ game.totalBet }}</p>
          </div>
          <div>
            <p class="text-[9px] text-white/40 uppercase font-bold">Payout</p>
            <p class="text-xs font-black text-accent-green">{{ game.payout }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Dices, Gamepad2, TrendingUp } from "lucide-vue-next";
import { computed } from "vue";
import SparklineChart from "@/components/charts/SparklineChart.vue";
import { type GameItem, useOperatorStore } from "@/stores/operator.store";

const operatorStore = useOperatorStore();

const typedGames = computed(() => operatorStore.gamesList as GameItem[]);

function getGameIcon(icon: string | undefined) {
  switch (icon) {
    case "casino":
      return Dices;
    case "style":
      return Gamepad2;
    default:
      return Gamepad2;
  }
}

function handleImageError(event: Event) {
  const target = event.target as HTMLImageElement;
  if (target) {
    target.style.display = "none";
    const next = target.nextElementSibling as HTMLElement;
    if (next) {
      next.style.display = "flex";
    }
  }
}

function getPerformanceBorderClass(game: GameItem): string {
  const totalBet = parseFloat(game.totalBet.replace(/[^0-9.-]+/g, "")) || 0;
  const payout = parseFloat(game.payout.replace(/[^0-9.-]+/g, "")) || 0;

  if (totalBet === 0) return "!border-white/10";

  const ratio = payout / totalBet;

  // Ratio < 0.5: House winning big (green)
  // Ratio 0.5-0.9: House winning (light green)
  // Ratio 0.9-1.1: Break even (yellow/amber)
  // Ratio > 1.1: House losing (red)
  if (ratio < 0.5) {
    return "!border-accent-green";
  } else if (ratio < 0.9) {
    return "!border-accent-green/60";
  } else if (ratio < 1.1) {
    return "!border-accent-yellow";
  } else {
    return "!border-accent-pink";
  }
}
</script>

<!-- Styles in @/assets/operators.css -->

<template>
  <!-- Feed Header -->
  <div class="px-6 pb-4 flex items-center justify-between mr-8 shrink-0 relative z-10">
    <div>
      <h1 class="text-xl font-black tracking-tight onacona uppercase">Live Feed</h1>
      <p class="text-[10px] text-accent-blue font-bold uppercase tracking-widest">
        Real-time monitoring
      </p>
    </div>
    <div class="glass-card flex items-center gap-2 px-3 py-1.5 rounded-full">
      <div
        class="w-2 h-2 bg-accent-green rounded-full pulse-indicator shadow-[0_0_8px_#22c55e]"
      ></div>
      <span class="text-[11px] font-bold"
        >Players Online:
        <span class="text-accent-green">{{ store.livePlayers.toLocaleString() }}</span></span
      >
    </div>
  </div>

  <!-- Feed Content -->
  <div class="flex-1 overflow-y-auto px-5 space-y-3 pb-24 pt-2 no-scrollbar relative z-10">
    <div
      v-for="item in store.feedItems"
      :key="item.id"
      class="glass-card rounded-2xl p-3 flex items-center justify-between relative overflow-hidden transition-all hover:bg-white/5"
      :class="[
        item.type === 'jackpot' ? 'big-win-border' : '',
        item.type === 'win' ? 'win-glow' : '',
        item.type === 'bet' ? 'opacity-70' : '',
      ]"
    >
      <!-- Jackpot Label -->
      <div
        v-if="item.type === 'jackpot' || item.type === 'big-win'"
        class="absolute top-0 right-0 px-2 py-0.5 bg-accent-yellow text-[8px] font-black text-black rounded-bl-lg uppercase"
      >
        {{ item.label || "Big Win" }}
      </div>

      <div class="flex items-center gap-3">
        <!-- Avatar -->
        <div
          class="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center relative bg-brand-purple-deep border border-white/10 bg-white/5 shrink-0"
          :class="[
            item.type === 'jackpot' || item.type === 'big-win'
              ? 'border-2 border-accent-yellow'
              : item.type === 'win'
                ? 'border border-accent-green/30'
                : '',
          ]"
        >
          <img
            v-if="item.avatar"
            :src="item.avatar"
            alt="Player"
            class="w-full h-full object-cover relative z-10"
            @error="(e) => ((e.target as HTMLImageElement).style.opacity = '0')"
          />
          <span class="text-[10px] font-black absolute">{{
            item.initials || getInitials(item.user)
          }}</span>
        </div>

        <!-- Text Info -->
        <div>
          <div class="flex items-center gap-2">
            <p
              class="text-xs font-bold"
              :class="
                item.type === 'jackpot' || item.type === 'big-win' ? 'text-accent-yellow' : ''
              "
            >
              {{ item.user }}
            </p>
            <span class="text-[8px] text-white/40 font-medium">{{ item.time }}</span>
          </div>
          <p v-if="item.type !== 'bet'" class="text-sm font-black text-white">
            <span v-if="item.game !== ''" class="text-blue-500 font-bold"
              >Playing {{ item.game }}</span
            >
            <span v-else class="text-white/60">Online</span>
          </p>
          <p v-else class="text-[11px] font-medium text-white/80">
            Bet <span class="text-accent-pink font-bold">{{ item.amount }}</span> on {{ item.game }}
          </p>
        </div>
      </div>

      <!-- Icon -->
      <component
        :is="getFeedIcon(item.icon)"
        class="w-5 h-5"
        :class="[
          item.type === 'jackpot'
            ? 'text-accent-yellow'
            : item.type === 'big-win'
              ? 'text-accent-yellow'
              : item.type === 'win'
                ? 'text-accent-green opacity-50'
                : 'text-white/20',
        ]"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { TrendingUp, Trophy } from "lucide-vue-next";
import { useOperatorStore } from "@/stores/operator.store";

const store = useOperatorStore();

function getInitials(name: string) {
  if (!name) return "?";
  return name
    .split(/[ \-_.]/)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function getFeedIcon(icon: string) {
  switch (icon) {
    case "workspace_premium":
      return Trophy;
    case "trending_up":
      return TrendingUp;
    default:
      return TrendingUp;
  }
}
</script>

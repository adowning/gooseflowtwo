<template>
  <div
    class="glass-card rounded-2xl p-3 flex items-center justify-between border-l-4 border-accent-yellow transition-transform active:scale-95"
  >
    <div class="flex items-center gap-3">
      <div
        v-if="item.img"
        class="w-8 h-8 rounded-full overflow-hidden border border-accent-yellow/50"
      >
        <img :src="item.img" alt="Player" class="w-full h-full object-cover" />
      </div>
      <div
        v-else
        class="w-8 h-8 rounded-full overflow-hidden border border-accent-yellow/50 flex items-center justify-center bg-accent-yellow/20"
      >
        <span class="text-[10px] font-bold text-accent-yellow">{{ item.initials }}</span>
      </div>
      <div>
        <p class="text-xs font-bold">{{ item.user }}</p>
        <p class="text-[8px] text-white/40">{{ item.game }} • {{ item.time }}</p>
      </div>
    </div>
    <div class="text-right">
      <p class="text-xs font-black text-accent-yellow">{{ item.win }}</p>
      <p v-if="showMultiplier" class="text-[8px] text-accent-green font-bold">
        {{ item.multiplier }}x
      </p>
      <p v-else class="text-[8px] text-white/40">Wager: ${{ item.wager }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  item: {
    id: number;
    user: string;
    game: string;
    wager: string;
    win: string;
    time: string;
    img: string | null;
    initials: string | null;
    multiplier: string;
  };
  showMultiplier?: boolean;
}>();
</script>

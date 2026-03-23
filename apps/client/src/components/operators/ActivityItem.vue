<template>
  <div
    class="glass-card rounded-2xl p-3 flex items-center justify-between border-l-4 transition-transform active:scale-95"
    :class="type === 'withdrawal' ? 'border-accent-pink' : 'border-accent-green'"
  >
    <div class="flex items-center gap-3">
      <div v-if="item.img" class="w-8 h-8 rounded-full overflow-hidden border border-white/20">
        <img :src="item.img" alt="Player" class="w-full h-full object-cover" />
      </div>
      <div
        v-else
        class="w-8 h-8 rounded-full overflow-hidden border border-white/20 flex items-center justify-center bg-brand-purple-deep"
      >
        <span class="text-[10px] font-bold">{{ item.initials }}</span>
      </div>
      <div>
        <p class="text-xs font-bold">{{ item.user }}</p>
        <p class="text-[8px] text-white/40 uppercase">{{ item.desc }} • {{ item.time }}</p>
      </div>
    </div>
    <span
      :class="[
        'text-xs font-black',
        type === 'withdrawal' ? 'text-accent-pink' : 'text-accent-green',
      ]"
    >
      {{ item.amount }}
    </span>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  item: {
    id: number;
    user: string;
    desc: string;
    time: string;
    amount: string;
    img: string | null;
    initials: string | null;
  };
  type: "withdrawal" | "deposit";
}>();
</script>

<script setup>
defineProps({
  label: String,
  value: [String, Number],
  color: {
    type: String,
    default: "text-[#00F5FF]",
  },
});
</script>

<template>
  <div
    class="group flex flex-col items-center border-r border-[#1E293B]/30 last:border-r-0 px-2 py-1 rounded-lg transition-all duration-300 hover:bg-white/5"
  >
    <span
      :class="[
        'text-2xl font-black tracking-tighter leading-none mb-1 transition-all duration-300 group-hover:scale-110 group-hover:drop-shadow-[0_0_8px_rgba(255,255,255,0.3)]',
        color,
      ]"
    >
      {{ value }}
    </span>
    <div
      class="w-full h-[1px] bg-[#1E293B] mb-1 opacity-50 group-hover:opacity-100 transition-opacity"
    ></div>
    <span
      class="text-[10px] font-bold text-[#64748B] uppercase tracking-widest leading-none group-hover:text-[#94A3B8] transition-colors"
    >
      {{ label }}
    </span>
  </div>
</template>

<template>
  <div
    class="fixed bottom-8 left-1/2 transform -translate-x-1/2 transition-all duration-500 z-[110] pointer-events-none flex items-center gap-2 bg-[#00c950] text-white font-bold py-3 px-8 rounded-full shadow-[0_4px_20px_rgba(0,201,80,0.4)]"
    :class="rewardsStore.toastMessage ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'"
  >
    <span class="material-symbols-outlined text-lg">check_circle</span>
    {{ rewardsStore.toastMessage }}
  </div>
</template>
<script setup lang="ts">
import { useVipStore } from "../../stores/vip.store";

const rewardsStore = useVipStore();
</script>

<template>
  <Transition name="bounce">
    <button
      v-if="hasPendingSpin"
      @click="openLuckyReels"
      class="relative flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#f9008d] to-[#d60079] rounded-full text-white font-bold animate-pulse hover:animate-none hover:scale-105 transition-all"
    >
      <span class="text-xl">🎰</span>
      <span>SPIN READY</span>

      <div class="absolute inset-0 rounded-full bg-[#f9008d] blur-xl opacity-50 -z-10" />
    </button>
  </Transition>
</template>

<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useVipStore } from "@/stores/vip.store";

const vipStore = useVipStore();

const hasPendingSpin = computed(() => vipStore.luckyReelsStatus?.hasEligibleSpin ?? false);

function openLuckyReels() {
  vipStore.openLuckyReelsModal();
}

onMounted(() => {
  vipStore.fetchLuckyReelsStatus();
});
</script>

<style scoped>
.bounce-enter-active {
  animation: bounce-in 0.5s;
}

.bounce-leave-active {
  animation: bounce-in 0.5s reverse;
}

@keyframes bounce-in {
  0% {
    transform: scale(0);
    opacity: 0;
  }
  50% {
    transform: scale(1.1);
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}
</style>

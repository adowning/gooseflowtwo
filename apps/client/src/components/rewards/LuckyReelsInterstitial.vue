<template>
  <Transition name="fade">
    <div
      v-if="showInterstitial"
      class="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-6"
    >
      <div
        class="bg-gradient-to-b from-[#1a0b2e] to-[#0d0618] rounded-3xl border border-[#f9008d]/50 p-8 max-w-md w-full text-center"
      >
        <div class="text-6xl mb-4">🎰</div>

        <h3 class="text-2xl font-black text-white mb-2">Feeling Lucky?</h3>

        <p class="text-white/70 mb-6">
          Your Lucky Reels spin is waiting! Deposit
          {{ vipStore.luckyReelsStatus?.currentProgress || 0 }}/5 toward your next reward.
        </p>

        <div class="flex flex-col gap-3">
          <button
            @click="spinNow"
            class="w-full bg-[#f9008d] hover:bg-[#d60079] text-white font-black py-4 rounded-full transition-all"
          >
            Spin Now
          </button>

          <button
            v-if="!isBlocked"
            @click="continueToDeposit"
            class="w-full bg-white/10 hover:bg-white/20 text-white font-bold py-4 rounded-full transition-all"
          >
            Continue to Deposit
          </button>

          <p v-if="isBlocked" class="text-red-400 text-sm">
            You must complete your spin to continue depositing
          </p>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useVipStore } from "@/stores/vip.store";

const vipStore = useVipStore();
const showInterstitial = ref(false);

const isBlocked = computed(() => vipStore.luckyReelsStatus?.isBlocked ?? false);

watch(
  () => vipStore.luckyReelsStatus,
  (status) => {
    if (status?.hasEligibleSpin && status.currentProgress > 0) {
      showInterstitial.value = true;
    }
  },
  { immediate: true },
);

function spinNow() {
  showInterstitial.value = false;
  vipStore.openLuckyReelsModal();
}

function continueToDeposit() {
  showInterstitial.value = false;
}

function showForDeposit() {
  if (vipStore.luckyReelsStatus?.hasEligibleSpin) {
    showInterstitial.value = true;
  }
}

defineExpose({
  showForDeposit,
});
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

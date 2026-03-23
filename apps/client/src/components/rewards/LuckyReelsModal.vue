<template>
  <div class="lucky-reels-modal-wrapper">
    <Teleport to="body">
      <Transition name="fade">
        <div
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          @click.self="closeModal"
        >
          <div
            class="relative w-full max-w-[500px] bg-gradient-to-b from-[#1a0b2e] to-[#0d0618] rounded-3xl border-2 border-[#f9008d] shadow-[0_0_50px_rgba(249,0,141,0.3)] overflow-hidden"
          >
            <!-- Close Button -->
            <button
              @click="closeModal"
              class="absolute top-4 right-4 z-50 text-white/60 hover:text-white transition-colors"
            >
              <X class="w-8 h-8" />
            </button>

            <!-- Header -->
            <div class="text-center pt-8 pb-4">
              <h2
                class="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-[#ffd700] to-[#ff8c00]"
              >
                🎰 LUCKY REELS 🎰
              </h2>
              <p class="text-white/80 mt-2">Your 5th purchase unlocked a reward!</p>
            </div>

            <!-- Slot Machine Display -->
            <div class="px-6 py-4">
              <div class="bg-black/40 rounded-2xl p-6 border border-white/10">
                <!-- Progress Dots -->
                <div class="flex justify-center gap-3 mb-6">
                  <div
                    v-for="i in 5"
                    :key="i"
                    class="w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold transition-all duration-300"
                    :class="
                      i <= (spinResult?.selectedDepositIndex || 0)
                        ? 'bg-[#f9008d] text-white'
                        : 'bg-white/10 text-white/30'
                    "
                  >
                    {{ i }}
                  </div>
                </div>

                <!-- Reels Container -->
                <div
                  class="relative h-[180px] bg-gradient-to-b from-[#2d1b4e] to-[#1a0f2e] rounded-xl overflow-hidden border-2 border-[#f9008d]/30"
                >
                  <!-- Reel Track -->
                  <div
                    ref="reelRef"
                    class="absolute inset-0 flex items-center justify-center gap-4 transition-transform duration-[3000ms] ease-out"
                    :style="{ transform: reelTransform }"
                  >
                    <div
                      v-for="(_, idx) in 5"
                      :key="idx"
                      class="flex-shrink-0 w-[140px] h-[140px] rounded-xl bg-gradient-to-br from-[#4a148c] to-[#7b1fa2] flex flex-col items-center justify-center border-2"
                      :class="{
                        'border-white/20': spinResult?.selectedDepositIndex !== idx + 1,
                        'border-[#ffd700] ring-4 ring-[#ffd700]/50 shadow-[0_0_30px_rgba(255,215,0,0.5)]':
                          spinResult?.selectedDepositIndex === idx + 1,
                      }"
                    >
                      <span class="text-white/60 text-xs uppercase tracking-wider">
                        Purchase {{ idx + 1 }}
                      </span>
                      <span class="text-white text-2xl font-black mt-1">💰</span>
                    </div>
                  </div>

                  <!-- Center Indicator -->
                  <div
                    class="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-1 bg-[#ffd700] shadow-[0_0_20px_rgba(255,215,0,0.8)]"
                  />
                </div>

                <!-- Percentage Display (Shows after spin) -->
                <div v-if="spinResult" class="mt-6 text-center animate-bounce">
                  <div
                    class="text-6xl font-black text-[#ffd700] drop-shadow-[0_0_20px_rgba(255,215,0,0.8)]"
                  >
                    {{ spinResult.percentage }}%
                  </div>
                  <p class="text-white/80 mt-2">You won {{ formatCents(spinResult.amountWon) }}!</p>
                </div>
              </div>
            </div>

            <!-- Action Button -->
            <div class="p-6 pt-2">
              <button
                v-if="!spinResult"
                @click="pullLever"
                :disabled="vipStore.isSpinning || isAnimating"
                class="w-full bg-gradient-to-r from-[#f9008d] to-[#d60079] hover:from-[#ff1493] hover:to-[#e60085] disabled:opacity-50 disabled:cursor-not-allowed text-white font-black text-xl py-5 rounded-full transition-all shadow-[0_4px_20px_rgba(249,0,141,0.5)] active:scale-95 flex items-center justify-center gap-3"
              >
                <Sparkles class="w-6 h-6" />
                {{ vipStore.isSpinning ? "SPINNING..." : "PULL THE LEVER!" }}
                <Sparkles class="w-6 h-6" />
              </button>

              <button
                v-else
                @click="claimAndClose"
                class="w-full bg-gradient-to-r from-[#00e676] to-[#00c853] text-white font-black text-xl py-5 rounded-full transition-all shadow-[0_4px_20px_rgba(0,230,118,0.5)] active:scale-95"
              >
                CLAIM {{ formatCents(spinResult.amountWon) }}!
              </button>
            </div>

            <!-- Footer Text -->
            <p class="text-center text-white/40 text-sm pb-6 px-6">
              Win 10-50% back on one of your last 5 purchases
            </p>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { Sparkles, X } from "lucide-vue-next";
import { computed, ref } from "vue";
import { useTransactionStore } from "@/stores/transaction.store";
import { useVipStore } from "@/stores/vip.store";

const vipStore = useVipStore();
const transactionStore = useTransactionStore();

const isAnimating = ref(false);
const reelTransform = ref("translateX(0)");

const spinResult = computed(() => vipStore.spinResult);

function closeModal() {
  if (!vipStore.isSpinning && !isAnimating.value) {
    vipStore.closeLuckyReelsModal();
    if (spinResult.value) {
      vipStore.clearSpinResult();
    }
  }
}

async function pullLever() {
  const claimId = vipStore.luckyReelsStatus?.eligibleClaimId;
  if (!claimId) return;

  isAnimating.value = true;

  const cardWidth = 156;
  const randomSpins = 3 + Math.floor(Math.random() * 3);
  const finalOffset = randomSpins * cardWidth * 5;
  reelTransform.value = `translateX(-${finalOffset}px)`;

  try {
    await vipStore.spinLuckyReels(claimId);

    setTimeout(() => {
      if (spinResult.value) {
        const winningIndex = spinResult.value.selectedDepositIndex - 1;
        const centerOffset = 180;
        const targetOffset = winningIndex * cardWidth - centerOffset + 70;
        reelTransform.value = `translateX(-${targetOffset}px)`;
      }
      isAnimating.value = false;
    }, 3000);
  } catch (error) {
    console.error("Spin failed:", error);
    isAnimating.value = false;
    reelTransform.value = "translateX(0)";
  }
}

async function claimAndClose() {
  await transactionStore.dispatchGetBalance();
  vipStore.closeLuckyReelsModal();
  vipStore.clearSpinResult();
}

function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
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

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="modelValue"
        class="slot-machine-app"
        :style="backgroundStyle"
        @click.self="closeModal"
      >
        <button class="close-btn" @click="closeModal" :disabled="store.isSpinning">✕</button>

        <div class="header-overlay">
          <h2>5x DEPOSIT REWARD</h2>
        </div>

        <div class="main-slot-cabinet">
          <div class="reels-glass-frame">
            <div class="reels-wrapper">
              <Reel
                v-for="i in 4"
                :key="`target-${i}`"
                :symbols="reelSymbols"
                :spinning="store.isSpinning"
                :stopSymbol="targetStopSymbol"
                :stopDelay="1000 + i * 700"
                :isWinner="isSpinComplete && store.result?.target !== undefined"
              />

              <Reel
                class="multiplier-reel"
                :symbols="multiplierSymbols"
                :spinning="store.isSpinning"
                :stopSymbol="multiplierStopSymbol"
                :stopDelay="5000"
                :isWinner="isSpinComplete"
                @stopped="handleAllReelsStopped"
              />
            </div>
          </div>
        </div>

        <div class="footer-area">
          <div class="deposits-ticker">
            <h3>DEPOSITS</h3>
            <div class="dep-list">
              <span v-for="(dep, idx) in store.deposits" :key="idx">{{ dep }}</span>
            </div>
          </div>

          <button
            class="spin-button-mobile"
            :disabled="store.isSpinning || !store.canSpin"
            @click="startSpin"
          >
            {{ store.isSpinning ? "..." : "SPIN REWARD" }}
          </button>

          <div v-if="isSpinComplete && store.result" class="payout-overlay">
            <div class="payout-content">
              <h1>+${{ store.result.payout.toFixed(2) }}!</h1>
              <p>{{ store.result.multiplier }} of {{ store.result.target }}</p>
              <button @click="claimReward" class="claim-btn">CLAIM</button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRewardSlotStore } from "@/stores/rewardSlotStore";
import { useTransactionStore } from "@/stores/transaction.store";
import Reel from "./Reel.vue";

const props = defineProps<{
  modelValue: boolean;
  claimId?: string;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
  (e: "claimed"): void;
}>();

const store = useRewardSlotStore();
const transactionStore = useTransactionStore();
const isSpinComplete = ref(false);

const reelSymbols = ["$10", "$25", "$50", "$75", "$100"];
const multiplierSymbols = ["10%", "20%", "30%", "40%", "50%"];

const targetStopSymbol = computed((): string | null => store.result?.target || null);
const multiplierStopSymbol = computed((): string | null => store.result?.multiplier || null);

const backgroundStyle = computed(() => ({
  background: "linear-gradient(135deg, #150A2D 0%, #2D1B4E 50%, #150A2D 100%)",
  backgroundSize: "cover",
}));

watch(
  () => props.modelValue,
  async (showing) => {
    if (showing) {
      isSpinComplete.value = false;
      store.clearResult();
      await store.fetchStatus();
      if (props.claimId) {
        store.setEligibleClaimId(props.claimId);
      }
    }
  },
);

const startSpin = async () => {
  isSpinComplete.value = false;
  await store.triggerSpin();
};

const handleAllReelsStopped = () => {
  store.completeSpin();
  isSpinComplete.value = true;
};

const claimReward = async () => {
  await transactionStore.dispatchGetBalance();
  emit("claimed");
  closeModal();
};

const closeModal = () => {
  if (!store.isSpinning) {
    emit("update:modelValue", false);
    isSpinComplete.value = false;
  }
};
</script>

<style scoped>
.slot-machine-app {
  width: 100vw;
  height: 100vh;
  position: fixed;
  top: 0;
  left: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  font-family: "Montserrat", sans-serif;
  color: #fff;
  z-index: 50;
}

.close-btn {
  position: absolute;
  top: 20px;
  right: 20px;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
  border: 2px solid rgba(255, 255, 255, 0.3);
  color: #fff;
  font-size: 1.5rem;
  cursor: pointer;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.close-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.5);
}

.close-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.header-overlay,
.footer-area {
  z-index: 10;
  position: absolute;
  width: 100%;
}

.header-overlay {
  top: 5vh;
  text-align: center;
}

.header-overlay h2 {
  font-size: 1.8rem;
  font-weight: 800;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
  background: linear-gradient(135deg, #f1bf42, #ffd700);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.main-slot-cabinet {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 15vh;
}

.reels-glass-frame {
  width: 90%;
  max-width: 500px;
  height: 45vh;
  border: 4px solid #f1bf42;
  border-radius: 20px;
  background: rgba(21, 10, 45, 0.9);
  box-shadow:
    0 0 25px rgba(241, 191, 66, 0.4),
    inset 0 0 50px rgba(0, 0, 0, 0.5);
  padding: 1rem;
}

.reels-wrapper {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  height: 100%;
}

:deep(.reel-container) {
  flex: 1;
  max-width: 80px;
  height: 100%;
  border-color: #f1bf42 !important;
  background: rgba(0, 0, 0, 0.3);
}

:deep(.reel-container.multiplier-reel) {
  border-color: #ff6b6b !important;
  background: rgba(255, 107, 107, 0.1);
}

:deep(.reel-container.highlight) {
  border-color: #fff !important;
  box-shadow: 0 0 20px rgba(255, 255, 255, 0.8);
}

:deep(.reel-container.wild-glow) {
  border-color: #5544dd !important;
  box-shadow: 0 0 30px #5544dd;
}

:deep(.symbol) {
  font-size: 1rem;
  font-weight: 700;
}

.footer-area {
  bottom: 0;
  height: 25vh;
  background: linear-gradient(to top, rgba(21, 10, 45, 1), rgba(21, 10, 45, 0));
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding-bottom: 3vh;
}

.deposits-ticker {
  text-align: center;
}

.deposits-ticker h3 {
  font-size: 0.9rem;
  font-weight: 700;
  color: #f1bf42;
  margin-bottom: 0.5rem;
  letter-spacing: 2px;
}

.dep-list {
  display: flex;
  gap: 0.75rem;
  justify-content: center;
  flex-wrap: wrap;
  padding: 0 1rem;
}

.dep-list span {
  background: rgba(241, 191, 66, 0.2);
  border: 1px solid rgba(241, 191, 66, 0.4);
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 600;
  color: #f1bf42;
}

.spin-button-mobile {
  padding: 1rem 3rem;
  font-size: 1.5rem;
  font-weight: 800;
  background: linear-gradient(135deg, #f1bf42, #bf901c);
  color: #150a2d;
  border: none;
  border-radius: 50px;
  cursor: pointer;
  transform: translateY(0);
  transition: all 0.2s ease;
  box-shadow: 0 4px 15px rgba(241, 191, 66, 0.4);
}

.spin-button-mobile:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(241, 191, 66, 0.6);
}

.spin-button-mobile:active:not(:disabled) {
  transform: translateY(0);
}

.spin-button-mobile:disabled {
  opacity: 0.5;
  filter: grayscale(1);
  cursor: not-allowed;
}

.payout-overlay {
  position: absolute;
  top: -60vh;
  left: 0;
  width: 100%;
  height: 80vh;
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 20;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(5px);
}

.payout-content {
  background: rgba(255, 255, 255, 0.98);
  color: #150a2d;
  padding: 2.5rem;
  border-radius: 20px;
  text-align: center;
  border: 5px solid #f1bf42;
  box-shadow: 0 0 40px rgba(241, 191, 66, 0.6);
  animation: popIn 0.3s ease;
}

@keyframes popIn {
  from {
    transform: scale(0.8);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}

.payout-content h1 {
  font-size: 3rem;
  font-weight: 900;
  color: #00c853;
  margin-bottom: 0.5rem;
  text-shadow: 0 2px 10px rgba(0, 200, 83, 0.3);
}

.payout-content p {
  font-size: 1.1rem;
  color: #666;
  margin-bottom: 1.5rem;
}

.claim-btn {
  padding: 0.75rem 2.5rem;
  background: linear-gradient(135deg, #150a2d, #2d1b4e);
  color: #fff;
  border: none;
  border-radius: 30px;
  font-size: 1.1rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
}

.claim-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 480px) {
  .reels-glass-frame {
    width: 95%;
    height: 40vh;
  }

  .header-overlay h2 {
    font-size: 1.4rem;
  }

  .spin-button-mobile {
    padding: 0.875rem 2.5rem;
    font-size: 1.25rem;
  }

  :deep(.symbol) {
    font-size: 0.85rem;
  }
}
</style>

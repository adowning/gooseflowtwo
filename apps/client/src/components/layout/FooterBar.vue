<script setup lang="ts">
import { storeToRefs } from "pinia";
import { computed, onMounted, onUnmounted, ref } from "vue";

// Animation JSON imports
import LeaderJson from "@/assets/anim/leadernew.json";
import RewardsJson from "@/assets/anim/rewards.json";
import VaultJson from "@/assets/anim/vault.json";

// Composables
import { transformRawSpriteJsonToSpriteData } from "@/components/common/transformSpriteData";
import { useMonitor } from "@/composables/useMonitor";

// Stores

import { useAuthStore } from "@/stores/auth.store";
import { useGameStore } from "@/stores/game.store";
import { useModalsStore } from "@/stores/modal.store";
import { DepositScreenName, useTransactionStore } from "@/stores/transaction.store";
import { useVipStore } from "@/stores/vip.store";

// Constants

// Composables
const { isMobile } = useMonitor();
const eventBus = useEventManager();

// Stores
const authStore = useAuthStore();
const gameStore = useGameStore();
const depositStore = useTransactionStore();
const vipStore = useVipStore();

const modalsStore = useModalsStore();

// Store State
const { userWithRelations } = storeToRefs(authStore);
const { isPlaying } = storeToRefs(gameStore);
const { dailyWheelStatus } = storeToRefs(vipStore);

// Local Reactive State

const showBottomBar = ref(true);
const pressed = ref(false);
const countdownText = ref("");
let timerInterval: ReturnType<typeof setInterval> | null = null;

const rewardsSpriteData = computed(() => {
  return transformRawSpriteJsonToSpriteData(RewardsJson, "/images/bottom/rewards.webp");
});

// Daily Wheel computed state
const canSpin = computed(() => dailyWheelStatus.value?.canSpin ?? false);
const timeUntilNextSpin = computed(() => dailyWheelStatus.value?.timeUntilNextSpin ?? 0);

// Format time remaining into readable string
function formatTime(ms: number): string {
  if (ms <= 0) return "";
  
  const hours = Math.floor(ms / (1000 * 60 * 60));
  const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((ms % (1000 * 60)) / 1000);
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}

// Start the countdown timer for daily wheel
function startCountdownTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
  }
  
  // Initial update
  if (canSpin.value) {
    countdownText.value = "";
  } else {
    countdownText.value = formatTime(timeUntilNextSpin.value);
  }
  
  timerInterval = setInterval(() => {
    if (canSpin.value) {
      countdownText.value = "";
      // Optionally stop interval when ready - keeping running for UI updates
    } else if (timeUntilNextSpin.value > 0) {
      // Decrement locally for smooth countdown
      const newTime = timeUntilNextSpin.value - 1000;
      if (newTime <= 0) {
        // Time's up! Refresh status to get accurate server time
        vipStore.fetchDailyWheelStatus();
        countdownText.value = "";
      } else {
        countdownText.value = formatTime(newTime);
        // Update the ref locally for smooth UX (will be corrected on next server fetch)
        if (dailyWheelStatus.value) {
          dailyWheelStatus.value = {
            ...dailyWheelStatus.value,
            timeUntilNextSpin: newTime,
          };
        }
      }
    }
  }, 1000);
}

// Stop the countdown timer
function stopCountdownTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

// Event Handlers
function handleHideBottomBar() {
  console.log("Hiding bottom bar...");
  showBottomBar.value = false;
}

function handleShowBottomBar() {
  console.log("Showing bottom bar...");
  showBottomBar.value = true;
}

// Action Functions

function toggleShopOpen() {
  if (modalsStore.show === "shop") {
    modalsStore.close();
  } else {
    modalsStore.open("shop");
    depositStore.setDepositScreenName(DepositScreenName.SELECT_PRODUCT);
  }
}

function changeLeaderBoardOpen() {
  pressed.value = !pressed.value;
  if (modalsStore.show === "races") {
    modalsStore.close();
  } else {
    modalsStore.open("races");
  }
}

function changeWheelPageOpen() {
  pressed.value = !pressed.value;
  if (modalsStore.show === "wheel") {
    modalsStore.close();
  } else {
    modalsStore.open("wheel");
  }
}

function toggleRewardsOpen() {
  pressed.value = !pressed.value;
  if (vipStore.isSheetOpen) {
    vipStore.closeSheet();
  } else {
    vipStore.openSheet();
  }
}

// Lifecycle Hooks
onMounted(() => {
  eventBus.on("hideBottomBar", handleHideBottomBar);
  eventBus.on("showBottomBar", handleShowBottomBar);
  
  // Fetch daily wheel status and start countdown
  vipStore.fetchDailyWheelStatus();
  startCountdownTimer();
});

onUnmounted(() => {
  eventBus.off("hideBottomBar", () => {});
  eventBus.off("showBottomBar", () => {});
  stopCountdownTimer();
});
</script>

<template>
  <div
    v-if="!isPlaying && showBottomBar"
    class="bbar flex"
    :class="{ 'bbar--mobile': isMobile, 'bbar--desktop': !isMobile }"
    style="width: 100%"
  >
    <!-- Main content container -->
    <div
      class="flex flex-row justify-start gap-12 px-3"
      :style="
        isMobile
          ? 'width: 110%; z-index: 888; background-image: url(\'/images/bottom/slice.avif\'); background-size: 120% 100%'
          : 'width: 100%; z-index: 888; background-image: url(\'/images/bottom/slice.avif\'); background-size: contain'
      "
    >
      <div
        class="items-end gap-5 justify-start"
        style="display: flex; flex-wrap: nowrap; grid-gap: 0px; padding: 2px"
      >
        <!-- Wheel Button -->
        <div class="wn-btn-item" @click="changeWheelPageOpen">
          <WheelIcon
            :pressed="pressed"
            :current-user="userWithRelations"
            :class="{ 'wheel-ready': canSpin, 'wheel-cooldown': !canSpin }"
            style="z-index: 999; margin-bottom: 35px; margin-left: -32px"
          />
          <!-- Countdown Timer / Ready Indicator -->
          <div
            v-if="canSpin"
            class="wheel-ready-indicator glow font-bold"
            style="
              line-height: 0.7;
              width: 95px;
              position: absolute;
              bottom: -20px;
              padding-bottom: 0px;
              left: 30%;
              height: 20px;
              font-family: ubuntu;
              z-index: 9999;
              font-size: 16px;
              font-weight: 700;
              cursor: pointer;
              text-align: center;
              color: #ffd700;
              text-shadow: 0 0 10px #ffd700, 0 0 20px #ffa500, 0 0 30px #ff8c00;
            "
          >
            SPIN
          </div>
          <div
            v-else-if="countdownText"
            class="wheel-countdown glow font-bold"
            style="
              line-height: 0.7;
              width: 95px;
              position: absolute;
              bottom: -20px;
              padding-bottom: 0px;
              left: 30%;
              height: 20px;
              font-family: ubuntu;
              z-index: 9999;
              font-size: 14px;
              font-weight: 700;
              cursor: default;
              text-align: center;
              color: #c74dff;
              text-shadow: 0 0 5px #c74dff, 0 0 10px #720fc4;
            "
          >
            {{ countdownText }}
          </div>
        </div>
        <div class="flex w-9" />

        <!-- Battles/Leaderboard Button -->
        <div class="wn-btn-item" @click="changeLeaderBoardOpen">
          <SpriteAnimation
            id="leader"
            animation-name="leader"
            class="flex"
            spritesheet-url="/images/bottom/leadernew.webp"
            :sprite-data="transformRawSpriteJsonToSpriteData(LeaderJson)"
            style="background-repeat: no-repeat; z-index: 10; margin-top: -58px; margin-right: 5px"
            :speed="30"
            :loop-delay="12000"
            :autoplay="true"
            :loop="true"
          />
          <span class="glow rounded-lg px-1" style="font-size: 16px; line-height: 1.3"
            >Battles</span
          >
        </div>

        <div :class="isMobile ? 'flex w-3' : 'flex w-5'" />

        <!-- Deposit Button -->
        <div class="wn-btn-item mr-3 pt-22" style="margin-top: 19px" @click="toggleShopOpen">
          <VGSprite
            id="vaultIcon"
            class="flex"
            image-src="/images/bottom/vault.webp"
            :sprite-sheet-data="VaultJson"
            style="
              background-repeat: no-repeat;
              z-index: 10;
              margin-top: -200px;
              padding-top: 30px;
              margin-right: -27px;
              transform: scale(0.6) translateY(55px);
            "
            :speed="60"
            :delay="6000"
            :offset="5000"
            :autoplay="true"
          />
          <span
            class="glow align-center justify-center rounded-lg px-1"
            style="font-size: 16px; line-height: 1.3"
            >Deposit</span
          >
        </div>
        <div :class="isMobile ? 'flex w-3' : 'flex w-5'" />
        <!-- Rewards Button (Mobile only as inline button) -->
        <div class="wn-btn-item pt-1" style="margin-top: 20px" @click="toggleRewardsOpen">
          <SpriteAnimation
            id="RewardsIcon"
            animation-name="rewards"
            class="flex"
            spritesheet-url="/images/bottom/rewards.webp"
            :sprite-data="rewardsSpriteData"
            style="
              background-repeat: no-repeat;
              z-index: 10;
              margin-top: -200px;
              padding-top: 20px;
              margin-left: 40px;
              transform: scale(0.8) translateY(35px) translateX(20px);
            "
            :speed="20"
            :loop-delay="9000"
            :autoplay="true"
            :loop="true"
          />
          <span
            class="glow align-center justify-center rounded-lg pr-2"
            style="font-size: 16px; line-height: 1.3"
            >Reward</span
          >
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Base styles for footer bar */
.bbar {
  background-size: cover;
  height: 5%;
  background-position: center;
  background-repeat: no-repeat;
}

/* Mobile-specific positioning */
.bbar--mobile {
  position: absolute;
  bottom: 0px;
  left: 0px;
}

/* Desktop-specific positioning */
.bbar--desktop {
  position: absolute;
  bottom: 0%;
  left: 0px;
}

.wn-btn-container {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  flex-basis: 100%;
  transition: all 0.3s;
  box-sizing: border-box;
}

@media (min-width: 576px) {
  .wn-btn-container {
    cursor: pointer;
  }
}

.wn-btn-item {
  width: 62px;
  max-width: 62px;
  min-width: 62px;
  color: white;
  height: 70%;
  max-height: 70px;
  display: flex;
  flex-direction: column;
  justify-content: end;
  align-items: end;
  position: relative;
  cursor: pointer;
}

.glow {
  text-shadow:
    1px 1px 3px #c74dff,
    0 0 2px #c74dff,
    0 0 4px #720fc4;
}

/* Wheel ready state - golden glow animation */
.wheel-ready {
  animation: wheelPulse 2s ease-in-out infinite;
  filter: drop-shadow(0 0 8px #ffd700) drop-shadow(0 0 16px #ffa500);
}

@keyframes wheelPulse {
  0%, 100% {
    filter: drop-shadow(0 0 8px #ffd700) drop-shadow(0 0 16px #ffa500);
    transform: scale(1);
  }
  50% {
    filter: drop-shadow(0 0 16px #ffd700) drop-shadow(0 0 32px #ff8c00) drop-shadow(0 0 48px #ffa500);
    transform: scale(1.05);
  }
}

/* Wheel cooldown state - dimmed */
.wheel-cooldown {
  filter: grayscale(30%) opacity(0.8);
}
</style>

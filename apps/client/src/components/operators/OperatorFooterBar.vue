<script setup lang="ts">
import { storeToRefs } from "pinia";
import { onMounted, onUnmounted, ref } from "vue";

// Animation JSON imports
import LeaderJson from "@/assets/anim/leadernew.json";
import RewardsJson from "@/assets/anim/rewards.json";
import VaultJson from "@/assets/anim/vault.json";

// Composables
import { useEventManager } from "@/composables/useEventManager";
import { transformRawSpriteJsonToSpriteData } from "@/components/common/transformSpriteData";

// Stores

import { useAuthStore } from "@/stores/auth.store";
import { useModalsStore } from "@/stores/modal.store";
import { DepositScreenName, useTransactionStore } from "@/stores/transaction.store";

// Constants

// Composables
const { isMobile } = useMonitor();
const eventBus = useEventManager();

// Stores
const authStore = useAuthStore();
const depositStore = useTransactionStore();

const modalsStore = useModalsStore();

// Store State
const { userWithRelations } = storeToRefs(authStore);

// Local Reactive State

const showBottomBar = ref(true);
const pressed = ref(false);

const rewardsSpriteData = computed(() => {
  return transformRawSpriteJsonToSpriteData(RewardsJson, "/images/bottom/rewards.webp");
});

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

function toggleVipOpen() {
  if (modalsStore.show === "vip") {
    modalsStore.close();
  } else {
    modalsStore.open("vip");
  }
}

// Lifecycle Hooks
onMounted(() => {
  eventBus.on("hideBottomBar", handleHideBottomBar);
  eventBus.on("showBottomBar", handleShowBottomBar);
});

onUnmounted(() => {
  eventBus.off("hideBottomBar", () => {});
  eventBus.off("showBottomBar", () => {});
});
</script>

<template>
  <div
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
            style="z-index: 999; margin-bottom: 35px; margin-left: -32px"
          />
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
        <div class="wn-btn-item pt-1" style="margin-top: 20px" @click="toggleVipOpen">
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
</style>

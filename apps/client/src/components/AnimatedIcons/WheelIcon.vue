<!-- eslint-disable @typescript-eslint/no-explicit-any -->
<script setup lang="ts">
import { storeToRefs } from "pinia";
import { onMounted, ref } from "vue";
import * as RawWheelJsonData from "@/assets/anim/wheel.json";
import WheelSpritesheetUrl from "@/assets/anim/wheel.webp";
import { useAuthStore } from "@/stores/auth.store";
import { useModalsStore } from "@/stores/modal.store";
import type { SpriteData } from "../../types/interfaces";
import SpriteAnimation from "../common/SpriteAnimation.vue";
import { transformRawSpriteJsonToSpriteData } from "../common/transformSpriteData";

const isMounted = ref(false);
const countdownActive = ref(false);
const authStore = useAuthStore();
const modalsStore = useModalsStore();
const { userWithRelations } = storeToRefs(authStore);
const isSpiral = ref(false);
const complete = ref(true);
const shakeIt = ref(false);
const wheelIconSpriteData: SpriteData = transformRawSpriteJsonToSpriteData(
  RawWheelJsonData,
  "wheel.webp",
);

const remaining_minutes = ref(0);
const remaining_seconds_display = ref(0);
const interval = ref();

function warnDisabled() {
  shakeIt.value = true;
  setTimeout(() => {
    shakeIt.value = false;
  }, 1500);
}

function doFreeSpin() {
  if (complete.value === false) {
    warnDisabled();
  } else {
    modalsStore.toggleWheelVisible();
  }
}

function countdownTimer(start_date: Date): void {
  const end_date = new Date(start_date.getTime() + 3600000);
  const now = new Date();
  const time_difference = end_date.getTime() - now.getTime();
  const total_seconds = Math.floor(time_difference / 1000);

  let remaining_seconds = total_seconds;
  interval.value = setInterval(() => {
    remaining_minutes.value = Math.floor(remaining_seconds / 60);
    remaining_seconds_display.value = remaining_seconds % 60;
    remaining_seconds -= 1;

    if (remaining_seconds < 0) {
      clearInterval(interval.value);
      complete.value = true;
    }
  }, 1000);
  countdownActive.value = true;
}

onMounted(() => {
  isMounted.value = true;
  const start_date = new Date(
    (userWithRelations.value as any)?.lastDailySpin
      ? (userWithRelations.value as any).lastDailySpin.toString()
      : "2023-01-01T00:00:00.000Z",
  );
  countdownTimer(start_date);

  setTimeout(() => {
    isMounted.value = true;
  }, 1000);
  setTimeout(() => {
    isSpiral.value = true;
  }, 7000);
});
</script>

<template>
  <div
    :id="`UserControlWheel-${userWithRelations?.id}`"
    class="nav-item user-wheel"
    :class="{ shake: shakeIt }"
    style="
      color: white;
      position: absolute;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: 100px;
      height: 90px;
      transform: translateY(8px);
    "
  >
    <div
      v-if="!isMounted && !countdownActive"
      id="wheelCountdown"
      style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); z-index: 2"
      class="futex-cell flex justify-center text-black"
      @click="warnDisabled()"
    ></div>

    <div
      v-if="countdownActive && complete === false"
      style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); z-index: 2"
      class="futex-cell flex justify-center text-white"
      @click="warnDisabled()"
    ></div>

    <SpriteAnimation
      v-if="isMounted"
      animation-name="wheel-main-animation"
      :spritesheet-url="WheelSpritesheetUrl"
      :sprite-data="wheelIconSpriteData"
      :fps="20"
      :autoplay="true"
      :loop="true"
      :width="260"
      :height="180"
      style="z-index: 1; transform: scale(0.45) translateY(50px) translateX(50px)"
    />

    <div
      v-if="complete"
      class="flex justify-center text-white glow font-bold futex-cell"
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
        font-size: 19px;
        font-weight: 700;
        cursor: pointer;
        text-align: center;
      "
      @click="doFreeSpin()"
    >
      Spin
    </div>
  </div>
</template>

<style scoped>
.shake {
  color: orange;
  z-index: 999999;
  animation: shake 0.82s;
}

@keyframes shake {
  10%,
  90% {
    transform: translateX(-1px);
  }

  20%,
  80% {
    transform: translateX(2px);
  }

  30%,
  50%,
  70% {
    transform: translateX(-4px);
  }

  40%,
  60% {
    transform: translateX(4px);
  }
}

#spriteAnim {
  width: 399px;
  height: 200px;
  margin: 2em auto;
  background: transparent url("") 0 0 no-repeat;
  animation: spriteAnim 1s steps(12) infinite;
}

@keyframes spriteAnim {
  100% {
    background-position: 0 -2393px;
  }
}
</style>

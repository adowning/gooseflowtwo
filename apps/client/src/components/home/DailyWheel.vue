<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useModalsStore } from "@/stores/modal.store";

const target = ref();
const modalsStore = useModalsStore();

const wheel = ref();
void wheel.value;
const chocklight = ref();
const arr = [
  18, 36, 54, 72, 90, 108, 126, 144, 162, 180, 198, 216, 234, 252, 270, 288, 306, 324, 342,
];
const angle = ref();

function findClosest(target: number) {
  let closest = arr[0]!;
  let minDiff = Math.abs(arr[0]! - target);

  for (let i = 1; i < arr.length; i++) {
    const val = arr[i];
    if (val === undefined) continue;
    const diff = Math.abs(val - target);
    if (diff < minDiff) {
      minDiff = diff;
      closest = val;
    }
  }
  return closest;
}

async function close() {
  target.value?.classList.add(`animate__animated`, "animate__fadeOut");
  setTimeout(() => {
    modalsStore.setShow(null);
  }, 500);
}

const finished = ref(false);
const spinning = ref(false);

onMounted(() => {
  const wheelEl = document.querySelector(".wheel") as HTMLElement;
  const startButton = document.querySelector(".button") as HTMLElement;
  let deg = 0;

  if (!startButton || !wheelEl) return;

  startButton.addEventListener("click", () => {
    spinning.value = true;
    startButton.style.pointerEvents = "none";
    deg = Math.floor(1000 + Math.random() * 1000);
    wheelEl.style.transition = "all 4s ease-out";
    wheelEl.style.transform = `rotate(${deg}deg)`;
  });

  wheelEl.addEventListener("transitionend", () => {
    startButton.style.pointerEvents = "auto";
    finished.value = true;
    wheelEl.style.transition = "none";

    const actualDeg = deg % 360;
    wheelEl.style.transform = `rotate(${findClosest(actualDeg)}deg)`;

    if (chocklight.value) {
      chocklight.value.classList.remove(`animate__animated`, "animate__pulse");
      chocklight.value.classList.add(`animate__animated`, "animate__fadeOut");
    }

    finished.value = true;

    setTimeout(async () => {
      spinning.value = false;
    }, 500);

    setTimeout(() => {
      startButton.style.pointerEvents = "auto";
    }, 6000);
  });
});
</script>

<template>
  <div
    ref="target"
    class="animate__animated animate__fadeIn"
    style="
      border-radius: 20px;
      padding: 10px;
      width: 100vw;
      margin-top: 50px;
      height: 100vh;
      z-index: 99999999;
      overflow-y: scroll;
    "
  >
    <div
      class="fixed left-0 top-0 flex flex-col items-center justify-start overflow-y-hidden"
      style="
        width: 100vw;
        margin: auto;
        height: 100vh;
        background-repeat: no-repeat;
        border-image: url(&quot;/images/common/cell-2.webp&quot;) 20 20 20 20 fill / 20px 20px 20px
          20px;
        padding: 20px 20px 20px 20px;
        max-width: 480px;
        z-index: 99999999;
        background-repeat: no-repeat;
        background-size: 100% 100%;
      "
    >
      <div
        class="py-4 mt-8 flex flex-row align-center justify-around w-full"
        style="font-size: 50px"
      >
        <h3 class="text-5xl flex w-full sticky justify-center font-bold m-12">
          <AuroraText>Daily Wheel</AuroraText>
        </h3>
        <div class="absolute right-0 top-1 flex">
          <img
            src="/images/common/close.webp"
            style="z-index: 999; width: 40px; height: 40px; right: 0px; top: 0px"
            class="cursor-pointer"
            @click="close"
          />
        </div>
      </div>
      <div class="daily-wheel-container">
        <img
          ref="wheel"
          class="wheel"
          :style="{ transform: `rotate(${angle}deg)` }"
          src="/images/wheel/wheel_board.webp"
          style="position: absolute; padding: 10px"
        />
        <img
          class="chock"
          src="/images/wheel/wheel_chock.webp"
          style="position: absolute; width: 100px; left: calc(50% - 50px); top: 4px"
        />
        <img
          v-show="spinning"
          ref="chocklight"
          class="chocklight animate__animated animate__pulse animate__infinite infinite animate__faster"
          src="/images/wheel/wheel_chocklight.webp"
          style="
            position: absolute;
            width: 100px;
            left: calc(50% - 35px);
            top: 5px;
            height: 150px;
            width: 70px;
          "
        />
        <img
          class="button animate__animated animate__fadeIn"
          src="/images/wheel/wheel_button.webp"
          style="position: absolute; padding: 50px"
        />
        <img
          v-if="spinning"
          src="/images/logo.webp"
          class="button animate__animated animate__fadeIn"
          style="
            position: absolute;
            padding: 0px;
            width: 120px;
            left: calc(50% - 60px);
            top: calc(50% - 140px);
          "
        />
        <div
          v-if="finished"
          class="flex flex-col min-h-screen position-fixed items-center justify-center"
          style="width: 100%; bottom: 4px; top: 0px; margin: auto"
        >
          <div
            class="button animate__animated animate__fadeIn flex flex-col items-center justify-end py-4 h-full"
            style="padding: 0px; margin: 0px; left: 0px; bottom: 0px; height: 90%; width: 95%"
          >
            <div
              class="flex flex-col items-center justify-center gap-0 pt-0 h-screen z-9999"
              style="
                width: 100%;
                margin: auto;
                padding-left: 12px;
                background-color: rgba(0, 0, 0, 0.5);
              "
            >
              <img
                src="/images/wheel/wheel_daybonus.webp"
                class="button animate__animated animate__fadeIn animate__delay-.5s"
                style="margin: auto"
              />
              <img
                src="/images/wheel/wheel_vipbonus.webp"
                class="button animate__animated animate__fadeIn animate__delay-1s"
                style="margin: auto"
              />
              <img
                src="/images/wheel/wheel_friendbonus.webp"
                class="button animate__animated animate__fadeIn animate__delay-2s"
                style="margin: auto"
              />
              <div
                v-if="finished"
                class="bungee flex onacona flex-row animate__animated animate__bounceIn animate__delay-3s justify-center items-center pt-4 pb-4"
                style="
                  font-size: 60px;
                  text-align: center;
                  color: yellow;
                  -webkit-text-stroke-width: 1px;
                  -webkit-text-stroke-color: black;
                  min-width: 50%;
                "
              >
                $55.03
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.daily-wheel-container {
  position: relative;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-size: contain;
  background-repeat: no-repeat;
  background-image: url("/images/wheel/wheel_background.webp");
  overflow: hidden;
  z-index: 100;
}
</style>

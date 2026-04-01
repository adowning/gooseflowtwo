<script setup lang="ts">
import { onMounted, ref, computed, onUnmounted } from "vue";
import { useModalsStore } from "@/stores/modal.store";
import { useVipStore } from "@/stores/vip.store";

type PrizeTier = "common" | "rare" | "epic" | "legendary";

interface WheelSegment {
  id: string;
  label: string;
  amount: number;
  tier: PrizeTier;
  probability: number;
}

const target = ref<HTMLElement | null>(null);
const modalsStore = useModalsStore();
const vipStore = useVipStore();

const wheel = ref<HTMLElement | null>(null);
const chocklight = ref<HTMLElement | null>(null);

const finished = ref(false);
const spinning = ref(false);
const currentRotation = ref(0);
const winningSegmentIndex = ref<number | null>(null);
const errorMessage = ref<string | null>(null);
const cooldownInterval = ref<ReturnType<typeof setInterval> | null>(null);

// Prize tier styling configuration
const tierStyles: Record<PrizeTier, { bg: string; text: string; border: string; glow: string; icon: string }> = {
  common: {
    bg: "bg-gray-700/80",
    text: "text-white",
    border: "border-gray-400",
    glow: "shadow-gray-400/50",
    icon: "★",
  },
  rare: {
    bg: "bg-blue-900/80",
    text: "text-blue-200",
    border: "border-blue-400",
    glow: "shadow-blue-400/50",
    icon: "★★",
  },
  epic: {
    bg: "bg-purple-900/80",
    text: "text-purple-200",
    border: "border-purple-400",
    glow: "shadow-purple-400/50",
    icon: "★★★",
  },
  legendary: {
    bg: "bg-gradient-to-r from-amber-600 to-yellow-500",
    text: "text-white font-bold",
    border: "border-yellow-300",
    glow: "shadow-yellow-400/70 animate-pulse",
    icon: "★★★★",
  },
};

// Default segments for when config isn't loaded
const defaultSegments: WheelSegment[] = [
  { id: "1", label: "$0.50", amount: 0.5, tier: "common", probability: 25 },
  { id: "2", label: "$1.00", amount: 1, tier: "common", probability: 20 },
  { id: "3", label: "$2.00", amount: 2, tier: "rare", probability: 15 },
  { id: "4", label: "$3.00", amount: 3, tier: "rare", probability: 12 },
  { id: "5", label: "$5.00", amount: 5, tier: "epic", probability: 10 },
  { id: "6", label: "$7.50", amount: 7.5, tier: "epic", probability: 6 },
  { id: "7", label: "$10.00", amount: 10, tier: "legendary", probability: 4 },
  { id: "8", label: "$5.00", amount: 5, tier: "epic", probability: 5 },
  { id: "9", label: "$3.00", amount: 3, tier: "rare", probability: 6 },
  { id: "10", label: "$2.00", amount: 2, tier: "rare", probability: 8 },
  { id: "11", label: "$1.00", amount: 1, tier: "common", probability: 10 },
  { id: "12", label: "$0.50", amount: 0.5, tier: "common", probability: 5 },
];

const segments = computed<WheelSegment[]>(() => {
  if (vipStore.dailyWheelConfig?.segments?.length) {
    return vipStore.dailyWheelConfig.segments;
  }
  return defaultSegments;
});

const canSpin = computed(() => {
  return vipStore.dailyWheelStatus?.canSpin ?? true;
});

const timeUntilNextSpin = computed(() => {
  return vipStore.getTimeUntilNextSpin();
});

const currentResult = computed(() => {
  return vipStore.dailyWheelResult;
});

const displayPrize = computed(() => {
  if (currentResult.value) {
    return `$${currentResult.value.amount.toFixed(2)}`;
  }
  return "$0.00";
});

const resultTier = computed(() => {
  return currentResult.value?.tier ?? "common";
});

// Calculate segment positions (12 segments = 30 degrees each)
const segmentAngle = 30;
const segmentPositions = computed(() => {
  return segments.value.map((_, index) => {
    // Each segment is positioned at the center of its arc
    // We rotate so labels appear correctly on the wheel
    const angle = index * segmentAngle + segmentAngle / 2;
    return {
      rotation: angle,
      // Position labels in a circle around wheel center
      // Wheel is ~300px, labels positioned at ~140px from center
      style: {
        transform: `rotate(${angle}deg) translateY(-130px) rotate(-${angle}deg)`,
      },
    };
  });
});

// Find which segment index corresponds to a rotation angle
function findWinningSegmentIndex(rotation: number): number {
  // Normalize rotation to 0-360
  const normalizedRotation = ((rotation % 360) + 360) % 360;
  // The pointer is at the top (0 degrees), segments start at -15 degrees
  // Each segment is 30 degrees
  const adjustedRotation = (360 - normalizedRotation + 15) % 360;
  return Math.floor(adjustedRotation / segmentAngle);
}

async function close() {
  if (target.value) {
    target.value.classList.add("animate__animated", "animate__fadeOut");
  }
  setTimeout(() => {
    modalsStore.setShow(null);
  }, 500);
}

async function handleSpin() {
  if (!canSpin.value || spinning.value) return;

  errorMessage.value = null;
  spinning.value = true;
  finished.value = false;
  winningSegmentIndex.value = null;

  try {
    // Call the API to spin
    const result = await vipStore.spinDailyWheel();

    // Calculate rotation to land on winning segment
    // Each segment is 30 degrees, and we need to find which segment won
    const segmentIndex = segments.value.findIndex((s) => s.id === result.segmentId);
    if (segmentIndex === -1) {
      throw new Error("Invalid segment returned from server");
    }

    // Calculate rotation:
    // - Start from current rotation
    // - Add multiple full rotations (5-8) for effect
    // - Add rotation to bring the winning segment to the top (pointer position)
    const baseRotations = 5 + Math.floor(Math.random() * 3);
    const targetAngle = segmentIndex * segmentAngle + segmentAngle / 2;
    const additionalRotation = (360 - targetAngle + 90) % 360; // +90 because pointer is at top
    const totalRotation = currentRotation.value + baseRotations * 360 + additionalRotation;

    // Animate the wheel
    if (wheel.value) {
      wheel.value.style.transition = "transform 4s ease-out";
      wheel.value.style.transform = `rotate(${totalRotation}deg)`;
    }

    currentRotation.value = totalRotation;
    winningSegmentIndex.value = segmentIndex;
  } catch (error) {
    console.error("Spin failed:", error);
    errorMessage.value = error instanceof Error ? error.message : "Spin failed";
    spinning.value = false;
  }
}

// Handle transition end for the wheel
function onWheelTransitionEnd() {
  if (!spinning.value) return;

  spinning.value = false;
  finished.value = true;

  if (chocklight.value) {
    chocklight.value.classList.remove("animate__animated", "animate__pulse");
    chocklight.value.classList.add("animate__animated", "animate__fadeOut");
  }
}

function getSegmentTierClasses(tier: PrizeTier, index: number): string {
  const style = tierStyles[tier];
  const isWinner = winningSegmentIndex.value === index;
  const baseClass = `${style.bg} ${style.text} border ${style.border}`;

  if (isWinner) {
    return `${baseClass} ring-4 ring-yellow-400 ring-opacity-80 scale-110`;
  }
  return baseClass;
}

function getSegmentGlowClasses(tier: PrizeTier, index: number): string {
  const style = tierStyles[tier];
  const isWinner = winningSegmentIndex.value === index;

  if (tier === "legendary") {
    return isWinner ? "drop-shadow-[0_0_15px_rgba(250,204,21,0.9)]" : "drop-shadow-[0_0_8px_rgba(250,204,21,0.6)]";
  }
  if (tier === "epic") {
    return isWinner ? "drop-shadow-[0_0_12px_rgba(168,85,247,0.8)]" : "drop-shadow-[0_0_5px_rgba(168,85,247,0.5)]";
  }
  if (tier === "rare") {
    return isWinner ? "drop-shadow-[0_0_10px_rgba(59,130,246,0.7)]" : "drop-shadow-[0_0_4px_rgba(59,130,246,0.4)]";
  }
  return "";
}

onMounted(async () => {
  // Fetch wheel status and config
  await Promise.all([vipStore.fetchDailyWheelStatus(), vipStore.fetchDailyWheelConfig()]);

  // Set up cooldown timer
  cooldownInterval.value = setInterval(() => {
    if (vipStore.dailyWheelStatus) {
      // Trigger reactivity update
      vipStore.dailyWheelStatus = { ...vipStore.dailyWheelStatus };
    }
  }, 1000);

  // Set up wheel transition listener
  const wheelEl = document.querySelector(".wheel") as HTMLElement;
  if (wheelEl) {
    wheelEl.addEventListener("transitionend", onWheelTransitionEnd);
  }
});

onUnmounted(() => {
  if (cooldownInterval.value) {
    clearInterval(cooldownInterval.value);
  }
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
        border-image: url('/images/common/cell-2.webp') 20 20 20 20 fill / 20px 20px 20px
          20px;
        padding: 20px 20px 20px 20px;
        max-width: 480px;
        z-index: 99999999;
        background-repeat: no-repeat;
        background-size: 100% 100%;
      "
    >
      <!-- Header -->
      <div class="py-4 mt-8 flex flex-row align-center justify-around w-full" style="font-size: 50px">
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

      <!-- VIP Level indicator -->
      <div v-if="vipStore.dailyWheelStatus" class="mb-4 text-center">
        <span class="text-yellow-400 font-bold">VIP {{ vipStore.dailyWheelStatus.vipLevel }}</span>
        <span v-if="vipStore.dailyWheelConfig?.vipMultipliers" class="text-gray-300 ml-2">
          {{ vipStore.dailyWheelConfig.vipMultipliers[vipStore.dailyWheelStatus.vipLevel.toString()] ?? 1 }}x
          Multiplier
        </span>
      </div>

      <!-- Error message -->
      <div v-if="errorMessage" class="text-red-400 text-center mb-4 font-bold">{{ errorMessage }}</div>

      <!-- Wheel Container -->
      <div class="daily-wheel-container">
        <!-- Prize Labels positioned around the wheel -->
        <div
          v-for="(segment, index) in segments"
          :key="segment.id"
          class="absolute flex flex-col items-center justify-center prize-label"
          :class="[
            tierStyles[segment.tier].bg,
            tierStyles[segment.tier].text,
            getSegmentGlowClasses(segment.tier, index),
            winningSegmentIndex === index ? 'z-20 scale-125' : 'z-10',
          ]"
          :style="{
            ...segmentPositions[index]!.style,
            left: '50%',
            top: '50%',
            width: '70px',
            marginLeft: '-35px',
            marginTop: '-15px',
          }"
        >
          <span class="text-xs font-bold whitespace-nowrap">{{ segment.label }}</span>
          <span
            v-if="segment.tier !== 'common'"
            :class="segment.tier === 'legendary' ? 'text-yellow-300 text-[10px]' : 'text-opacity-70 text-[10px]'"
          >
            {{ tierStyles[segment.tier].icon }}
          </span>
        </div>

        <!-- Wheel Image -->
        <img
          ref="wheel"
          class="wheel"
          :style="{ transform: `rotate(${currentRotation}deg)` }"
          src="/images/wheel/wheel_board.webp"
          style="position: absolute; padding: 10px"
        />

        <!-- Chock (pointer) -->
        <img
          class="chock"
          src="/images/wheel/wheel_chock.webp"
          style="position: absolute; width: 100px; left: calc(50% - 50px); top: 4px"
        />

        <!-- Chock Light (visible when spinning) -->
        <img
          v-show="spinning"
          ref="chocklight"
          class="chocklight animate__animated animate__pulse animate__infinite animate__faster"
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

        <!-- Spin Button -->
        <button
          v-if="!finished && !spinning"
          class="button animate__animated animate__fadeIn cursor-pointer"
          :class="{ 'opacity-50 cursor-not-allowed': !canSpin }"
          :disabled="!canSpin"
          @click="handleSpin"
        >
          <img src="/images/wheel/wheel_button.webp" style="position: absolute; padding: 50px" />
        </button>

        <!-- Cooldown display when can't spin -->
        <div
          v-if="!canSpin && !spinning && !finished"
          class="absolute flex flex-col items-center justify-center"
          style="position: absolute; padding: 50px; top: 50%; left: 50%; transform: translate(-50%, 50%)"
        >
          <div class="text-white text-center">
            <div class="text-2xl font-bold mb-2">Next Spin In</div>
            <div class="text-4xl font-bold text-yellow-400">{{ timeUntilNextSpin }}</div>
          </div>
        </div>

        <!-- Spin in progress indicator -->
        <div
          v-if="spinning"
          class="absolute flex items-center justify-center"
          style="position: absolute; padding: 0px; width: 120px; left: calc(50% - 60px); top: calc(50% - 140px)"
        >
          <img src="/images/logo.webp" class="animate__animated animate__fadeIn" style="padding: 0px" />
        </div>

        <!-- Result overlay -->
        <div
          v-if="finished && currentResult"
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
                background-color: rgba(0, 0, 0, 0.7);
              "
            >
              <!-- Tier badge -->
              <div
                class="mb-4 px-6 py-2 rounded-full font-bold text-lg"
                :class="[tierStyles[currentResult.tier].bg, tierStyles[currentResult.tier].text]"
              >
                {{ currentResult.tier.toUpperCase() }}
              </div>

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

              <!-- Prize amount with tier styling -->
              <div
                class="bungee flex onacona flex-row animate__animated animate__bounceIn animate__delay-3s justify-center items-center pt-4 pb-4"
                :class="[
                  tierStyles[currentResult.tier].text,
                  currentResult.tier === 'legendary' ? 'text-6xl' : 'text-5xl',
                  currentResult.tier === 'legendary' ? 'drop-shadow-[0_0_20px_rgba(250,204,21,0.8)]' : '',
                ]"
                :style="{
                  fontSize: currentResult.tier === 'legendary' ? '60px' : '50px',
                  textAlign: 'center',
                  WebkitTextStrokeWidth: currentResult.tier === 'legendary' ? '2px' : '1px',
                  WebkitTextStrokeColor: currentResult.tier === 'legendary' ? '#92400e' : 'black',
                  minWidth: '50%',
                }"
              >
                {{ displayPrize }}
              </div>

              <!-- VIP multiplier notice -->
              <div v-if="currentResult.vipMultiplier > 1" class="text-yellow-400 text-lg font-bold animate__animated animate__fadeIn animate__delay-4s">
                VIP {{ vipStore.dailyWheelStatus?.vipLevel }} Bonus: {{ currentResult.vipMultiplier }}x
              </div>

              <!-- Play again button -->
              <button
                v-if="canSpin"
                class="mt-6 px-8 py-3 bg-green-600 hover:bg-green-500 text-white font-bold rounded-full animate__animated animate__fadeIn animate__delay-5s"
                @click="finished = false; vipStore.clearDailyWheelResult()"
              >
                Spin Again
              </button>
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

.prize-label {
  border-radius: 8px;
  border-width: 2px;
  padding: 4px 8px;
  transition: all 0.3s ease;
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
}

.button {
  background: none;
  border: none;
  cursor: pointer;
}

.button:disabled {
  cursor: not-allowed;
}
</style>

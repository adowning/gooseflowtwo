<script setup lang="ts">
import type { XpIncreaseType } from "@cashflow/api";
import { storeToRefs } from "pinia";
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useEventManager } from "@/composables/useEventManager";
import { useAuthStore } from "@/stores/auth.store";
import { useVipStore } from "@/stores/vip.store";
import SpriteAnimation from "../common/SpriteAnimation.vue";

interface Props {
  sparkle?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  sparkle: false,
});

const authStore = useAuthStore();
const vipStore = useVipStore();
const localSparkle = ref(props.sparkle);
const eventBus = useEventManager();
const { userWithRelations } = storeToRefs(authStore);
const { getVipInfo: vipInfo } = storeToRefs(vipStore);

const circleRef = ref<HTMLElement | null>(null);
const xpNeededForNextLevel = ref(0);
const currentXp = ref(0);
const avatarError = ref(false);

const showXpAnimation = ref(false);
const sparkleTimeout = ref<ReturnType<typeof setTimeout> | null>(null);
const isLevelUpAnimation = ref(false);
const levelStarImage = computed(() =>
  isLevelUpAnimation.value ? "/images/layout/levelup-star.webp" : "/images/avatars/level-star.avif",
);
const COMPONENT_ID = "PlayerAvatar";
const isWin = ref(false);

const sparkleContainerRef = ref<HTMLElement | null>(null);

// Use store's progressPercent as primary source, with local fallback
const percentToNextLevel = computed(() => vipInfo.value?.progressPercent ?? 0);

const userWithRelationsname = computed(() => userWithRelations.value?.username || "");

const userWithRelationsImage = computed(() => {
  if (avatarError.value || !userWithRelations.value?.avatar) {
    return "/images/avatars/avatar-6.webp";
  }
  const avatar = userWithRelations.value.avatar;
  return avatar; //avatar.includes('.') ? `/images/avatars/${avatar}` : `/images/avatars/${avatar}.webp`
});

// --- Sparkle Animation (from TopBarV2) ---
const SPARKLE_PATH =
  "M9.82531 0.843845C10.0553 0.215178 10.9446 0.215178 11.1746 0.843845L11.8618 2.72026C12.4006 4.19229 12.3916 6.39157 13.5 7.5C14.6084 8.60843 16.8077 8.59935 18.2797 9.13822L20.1561 9.82534C20.7858 10.0553 20.7858 10.9447 20.1561 11.1747L18.2797 11.8618C16.8077 12.4007 14.6084 12.3916 13.5 13.5C12.3916 14.6084 12.4006 16.8077 11.8618 18.2798L11.1746 20.1562C10.9446 20.7858 10.0553 20.7858 9.82531 20.1562L9.13819 18.2798C8.59932 16.8077 8.60843 14.6084 7.5 13.5C6.39157 12.3916 4.19225 12.4007 2.72023 11.8618L0.843814 11.1747C0.215148 10.9447 0.215148 10.0553 0.843814 9.82534L2.72023 9.13822C4.19225 8.59935 6.39157 8.60843 7.5 7.5C8.60843 6.39157 8.59932 4.19229 9.13819 2.72026L9.82531 0.843845Z";
const SPARKLE_COLORS = ["#ffd700", "#ffffff", "#00ff9d", "#b8860b"];

let sparkleInterval: ReturnType<typeof setInterval> | null = null;

const createSparkle = () => {
  if (!sparkleContainerRef.value) return;

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 21 21");
  svg.style.position = "absolute";
  svg.style.width = "21px";
  svg.style.height = "21px";
  // Center the sparkles over the avatar container
  svg.style.left = Math.random() * 100 + "%";
  svg.style.top = Math.random() * 100 + "%";
  svg.style.pointerEvents = "none";
  svg.style.zIndex = "40";

  const color = SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)];
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", SPARKLE_PATH);
  path.setAttribute("fill", color || "#ffd700");
  svg.appendChild(path);

  sparkleContainerRef.value.appendChild(svg);

  const scaleTarget = 0.3 + Math.random();
  const duration = 800;

  const anim = svg.animate(
    [
      { opacity: 0, transform: `scale(0) rotate(75deg)` },
      {
        opacity: 1,
        transform: `scale(${scaleTarget}) rotate(120deg)`,
        offset: 0.5,
      },
      { opacity: 0, transform: `scale(0) rotate(150deg)` },
    ],
    {
      duration,
      easing: "linear",
      iterations: 1,
    },
  );

  anim.onfinish = () => svg.remove();
};

const triggerSparkles = (duration = 2000) => {
  if (sparkleInterval) clearInterval(sparkleInterval);
  sparkleInterval = setInterval(() => {
    createSparkle();
    if (Math.random() > 0.5) createSparkle();
  }, 100);
  setTimeout(() => {
    if (sparkleInterval) {
      clearInterval(sparkleInterval);
      sparkleInterval = null;
    }
  }, duration);
};

// --- Floating Text ---
const createFloatingText = (amount: number) => {
  if (!circleRef.value) return;
  const el = document.createElement("div");
  el.className = "floating-text text-[#00ff9d] text-xl font-bold";
  el.innerText = `+${amount} XP`;

  // Append to the avatar container
  circleRef.value.appendChild(el);

  // Center position
  el.style.top = "50%";
  el.style.left = "50%";
  el.style.transform = "translate(-50%, -50%)";

  setTimeout(() => el.remove(), 1000);
};

function startSparkle(duration: number) {
  console.log("startSparkle");
  isWin.value = true;
  if (sparkleTimeout.value) {
    clearTimeout(sparkleTimeout.value);
  }
  localSparkle.value = true;

  // Trigger dynamic sparkles
  triggerSparkles(duration);

  sparkleTimeout.value = setTimeout(() => {
    localSparkle.value = false;
    sparkleTimeout.value = null;
    isWin.value = false;
  }, duration);
}

function pulseGlowEffect() {
  console.log("pulseGlowEffect");
  if (circleRef.value) {
    circleRef.value.classList.add("glow");
    startSparkle(1000);

    setTimeout(() => {
      circleRef.value?.classList.remove("glow");
    }, 2000);
  }
}

function handleAvatarError() {
  avatarError.value = true;
}

watch(
  () => props.sparkle,
  (isSparkling) => {
    if (isSparkling) {
      startSparkle(3000);
    }
  },
);

watch(
  () => userWithRelations.value?.avatar,
  () => {
    avatarError.value = false;
  },
);

watch(
  vipInfo,
  (newVipInfo, oldVipInfo) => {
    const oldXp = (oldVipInfo?.betExp ?? 0) + (oldVipInfo?.depositExp ?? 0);
    const newXp = (newVipInfo?.betExp ?? 0) + (newVipInfo?.depositExp ?? 0);
    currentXp.value = newXp;
    if (newXp > oldXp) {
      pulseGlowEffect();
    }
  },
  { deep: true },
);
// const unsubscribe = onMessage<DeductCreditsType>('DEDUCT_CREDIT', (payload) => {
//   console.log('Credits deducted:', payload.newCreditBalance)
// })
// const unsubscribeXpIncreaseType = onMessage<XpIncreaseType>('XP_INCREASE', (payload) => {
//   console.log('XpIncrease:', payload)
//   pulseGlowEffect()
//   startSparkle(1000)
//   showXpAnimation.value = true
// })

eventBus.on(
  "vipInfoChanged",
  (value: { key: any; oldValue: any; newValue: any }) => {
    const { key, oldValue, newValue } = value;

    const result = vipStore.getPercentOfCurrentLevel();
    if (result) {
      xpNeededForNextLevel.value = result[2];
      currentXp.value = result[1];
      // percentToNextLevel is now computed from vipInfo.progressPercent
    }
    if (key === "xp" && newValue > oldValue) {
      pulseGlowEffect();
    }
  },
  COMPONENT_ID,
);

onMounted(async () => {
  await Promise.all([vipStore.dispatchVipLevels(), vipStore.dispatchVipInfo()]);

  const result = vipStore.getPercentOfCurrentLevel();
  if (result) {
    xpNeededForNextLevel.value = result[2];
    currentXp.value = result[1];
    // percentToNextLevel is now computed from vipInfo.progressPercent
  } else {
    xpNeededForNextLevel.value = 10000;
    currentXp.value = 0;
    // percentToNextLevel will default to 0 from computed
  }

  eventBus.on(
    "xp:increase",
    (payload: XpIncreaseType) => {
      showXpAnimation.value = true;

      // So our computed percentToNextLevel will automatically reflect the new value
      console.log(
        "[PlayerAvatar] XP increase received, percentToNextLevel:",
        payload.percentToNextLevel,
      );

      if (payload.xpEarned) {
        createFloatingText(payload.xpEarned);
      }

      if (payload.levelUp) {
        isLevelUpAnimation.value = true;
        setTimeout(() => {
          isLevelUpAnimation.value = false;
        }, 5000);
      }

      // Increase duration based on increasePercent
      // the higher the increasepercent the longer it should stay but no longer than two seconds
      // assuming increasePercent is 0-100
      const duration = Math.min(2000, (payload?.increasePercent || 0.1) * 20);
      startSparkle(duration);
    },
    COMPONENT_ID,
  );
});

onUnmounted(() => {
  if (sparkleTimeout.value) {
    clearTimeout(sparkleTimeout.value);
  }
  if (sparkleInterval) {
    clearInterval(sparkleInterval);
  }
  eventBus.off("vipInfoChanged", async () => {});

  eventBus.off("xp:increase", async () => {});

  // unsubscribe()
  // unsubscribeXpIncreaseType()
});
</script>

<template>
  <div
    v-if="userWithRelations"
    class="relative w-[60px] h-[70px] ml-[15px] mt-px z-2 cursor-pointer"
    @click="$emit('click')"
  >
    <div class="relative w-[60px] h-[60px] z-999">
      <AnimatedCircularProgressBar
        :gauge-primary-color="'#fff16e'"
        :gauge-secondary-color="'#f805af'"
        :duration="0.8"
        :max="100"
        :min="0"
        :value="percentToNextLevel"
        :show-percentage="false"
        :circle-stroke-width="8"
        :start-angle="285"
        :end-angle="135"
        class="absolute inset-[-2px] w-[calc(100%+4px)] h-[calc(100%+4px)] z-[60]"
      />
      <div
        ref="circleRef"
        class="player-avatar-wrapper flex items-center justify-center overflow-hidden rounded-full w-full h-full"
        :class="{ glow: sparkle }"
      >
        <img
          :src="userWithRelationsImage"
          class="absolute inset-[3px] rounded-full z-50 object-cover w-[calc(100%-6px)] h-[calc(100%-6px)]"
          :alt="userWithRelationsname"
          @error="handleAvatarError"
        />

        <!-- Sprite Animation Canvas -->
        <canvas
          ref="animCanvasRef"
          width="200"
          height="200"
          class="absolute -inset-6 w-32 h-32 z-55 pointer-events-none opacity-0 mix-blend-screen brightness-200 contrast-125 saturate-150"
        ></canvas>

        <!-- Sparkles Container -->
        <div
          ref="sparkleContainerRef"
          class="absolute -inset-8 z-55 pointer-events-none overflow-hidden rounded-full"
        ></div>
        <!-- Re-enable if SparklesSprite component is desired in addition to dynamic sparkles -->
        <SparklesSprite v-if="localSparkle" class="z-55 pb-2 pr-2" />
      </div>
    </div>

    <!-- Name Pill -->
    <div class="absolute -bottom-0 left-0 w-full text-center z-[9999] pointer-events-none">
      <span
        class="bg-[#1a1025] text-sm font-bold text-[#ffd700] px-1 py-0 rounded-full border border-[#ffd700]/50 shadow-md block w-full truncate"
      >
        {{ userWithRelationsname }}
      </span>
    </div>
    <div class="absolute inset-0 flex items-center justify-center text-white">
      {{ percentToNextLevel }}
    </div>
    <div
      class="absolute top-[16px] left-[-16px] w-[36px] h-[36px] z-[9999] bg-cover cursor-pointer"
      :style="{ backgroundImage: `url('${levelStarImage}')` }"
      :class="{ glow: sparkle }"
    >
      <div
        class="flex leading-1 items-center justify-center h-full font-sm text-sm onacona text-black pt-2 pr-1"
        style="color: black; font-size: 18px"
      >
        {{ vipInfo?.level ?? 0 }}
      </div>
    </div>

    <SpriteAnimation
      v-if="showXpAnimation"
      animation-name="avatar-xp"
      spritesheet-url="/images/layout/avatar_xp.webp"
      sprite-data-url="/images/layout/avatar_xp.json"
      :fps="24"
      :loop="false"
      :autoplay="true"
      :width="90"
      :height="70"
      class="absolute -inset-4 z-[999998] mix-blend-screen pointer-events-none"
      @completed="showXpAnimation = false"
    />
  </div>
</template>

<style scoped>
@import url("https://fonts.googleapis.com/css2?family=Black+Ops+One&family=Rajdhani:wght@500;700&display=swap");

.glow {
  animation: pulse-glow 2s linear;
}

@keyframes pulse-glow {
  0%,
  100% {
    filter: drop-shadow(10px 10px 15px #c22998);
  }

  50% {
    filter: drop-shadow(10px 10px 20px #8b5df4);
  }
}

/* Global styles for floating text injected by JS */
:deep(.floating-text) {
  position: absolute;
  animation: floatUp 1s ease-out forwards;
  pointer-events: none;
  font-weight: bold;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
  z-index: 60;
  width: max-content;
}

@keyframes floatUp {
  0% {
    transform: translate(-50%, -50%) scale(1);
    opacity: 1;
  }

  100% {
    transform: translate(-50%, -150%) scale(1.2);
    opacity: 0;
  }
}
</style>

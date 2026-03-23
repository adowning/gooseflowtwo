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
  editable?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  sparkle: false,
  editable: false,
});

const emit = defineEmits(["edit"]);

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

// Use store's progressPercent as primary source, with local fallback
const percentToNextLevel = computed(() => vipInfo.value?.progressPercent ?? 0);

const userWithRelationsname = computed(() => userWithRelations.value?.username || "");

const userWithRelationsImage = computed(() => {
  if (avatarError.value || !userWithRelations.value?.avatar) {
    return "/images/avatars/avatar-1.webp";
  }
  const avatar = userWithRelations.value.avatar;
  return avatar.includes(".") ? `/images/avatars/${avatar}` : `/images/avatars/${avatar}.webp`;
});

function startSparkle(duration: number) {
  console.log("startSparkle");
  isWin.value = true;
  if (sparkleTimeout.value) {
    clearTimeout(sparkleTimeout.value);
  }
  localSparkle.value = true;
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

eventBus.on(
  "vipInfoChanged",
  (value: any) => {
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
  eventBus.off("vipInfoChanged", () => {});
  eventBus.off("xp:increase", () => {});
});
</script>

<template>
  <div v-if="userWithRelations" class="relative w-[60px] h-[40px] z-2">
    <div class="relative w-[60px] h-[60px] z-999 scale-[2]">
      <AnimatedCircularProgressBar
        :gauge-primary-color="'#fff16e'"
        :gauge-secondary-color="'#f805af'"
        :duration="0.8"
        :max="100"
        :min="0"
        :value="percentToNextLevel"
        :show-percentage="false"
        :circle-stroke-width="7"
        :start-angle="275"
        :end-angle="135"
        class="absolute inset-[-2px] w-[calc(100%+4px)] h-[calc(100%+4px)] z-[1]"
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
        <SparklesSprite v-if="localSparkle" class="z-55" />
      </div>
    </div>

    <!-- Name Pill -->
    <div
      class="absolute -bottom-15 left-1/2 -translate-x-1/2 w-[160px] z-[999] text-center pointer-events-none"
    >
      <div
        class="bg-[#1a1025] z-99999 w-full text-2xl font-bold text-[#ffd700] px-3 rounded-full border border-[#ffd700]/50 shadow-[0_0_10px_rgba(0,0,0,0.8)] whitespace-nowrap overflow-hidden text-ellipsis flex items-center justify-center gap-2"
        :class="{
          'pointer-events-auto cursor-pointer active:scale-95 transition-transform': editable,
        }"
        @click="editable && emit('edit')"
      >
        <span>{{ userWithRelationsname }}</span>
        <svg
          v-if="editable"
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="text-white drop-shadow-md"
        >
          <path d="M12 20h9"></path>
          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
        </svg>
      </div>
    </div>

    <div
      class="absolute top-[8px] left-[-58px] w-[66px] h-[66px] z-[9999] bg-cover cursor-pointer"
      :style="{ backgroundImage: `url('${levelStarImage}')` }"
    >
      <div
        class="flex leading-1 items-center justify-center h-full font-lg text-sm onacona text-black pt-2 pr-1"
        style="color: black; font-size: 30px"
      >
        {{ vipInfo?.level ?? 0 }}
      </div>
    </div>

    <div
      v-if="showXpAnimation"
      class="absolute left-[-8px] top-[-4px] w-[40px] h-[40px] z-[999999]"
    >
      <SparklesSprite />
    </div>

    <SpriteAnimation
      v-if="showXpAnimation"
      ref="xpAnimationRef"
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
    filter: drop-shadow(0 0 5px #c22998);
  }

  50% {
    filter: drop-shadow(0 0 10px #8b5df4);
  }
}
</style>

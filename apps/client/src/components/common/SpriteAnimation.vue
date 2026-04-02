<template>
  <div ref="spriteElement" class="sprite-animation" :style="containerStyle">
    <div class="sprite-animation-inner" :style="innerStyle"></div>
  </div>
</template>

<script setup lang="ts">
import { useRafFn } from "@vueuse/core";
import { computed, onMounted, onUnmounted, ref, watch, type CSSProperties } from "vue";
import type { AnimationFrameData, SpriteData } from "@/types/interfaces/animation";
// Adjust path if needed
import { useEventManager } from "../../composables/useEventManager";

//

interface Props {
  animationName: string; // Unique name for this animation instance/type
  spritesheetUrl: string;
  spriteData?: SpriteData | null; // Allow it to be loaded async
  spriteDataUrl?: string; // URL to fetch spriteData if not provided directly
  fps?: number;
  loop?: boolean;
  autoplay?: boolean;
  width?: number; // Override width from sprite data
  height?: number; // Override height from sprite data
  customClass?: string | Record<string, boolean> | (string | Record<string, boolean>)[];
  loopDelay?: number; // Delay between loops in ms
  frameName?: string; // Show a specific frame by name instead of animating
}

const props = withDefaults(defineProps<Props>(), {
  fps: 24,
  loop: false,
  autoplay: false,
  spriteData: null,
  spriteDataUrl: undefined,
  width: undefined,
  height: undefined,
  customClass: "",
  loopDelay: 0,
  frameName: undefined,
});

const emit = defineEmits<{
  (e: "loaded"): void;
  (e: "played"): void;
  (e: "stopped"): void;
  (e: "completed"): void; // For non-looping animations
  (e: "frameChanged", frameIndex: number): void;
}>();

const eventManager = useEventManager();
const spriteElement = ref<HTMLDivElement | null>(null);
// Suppress unused error for template ref
void spriteElement.value;
const localSpriteData = ref<SpriteData | null>(props.spriteData);

const currentFrameIndex = ref(0);
const isPlaying = ref(props.autoplay);
const lastFrameTime = ref(0);

const isLoadingData = ref(false);

async function fetchSpriteData() {
  if (!props.spriteDataUrl || localSpriteData.value) return;
  isLoadingData.value = true;
  console.log("Fetching sprite data from", props.spriteDataUrl);
  try {
    const response = await fetch(props.spriteDataUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch sprite data from ${props.spriteDataUrl}`);
    }
    localSpriteData.value = await response.json();
    emit("loaded");
  } catch (error) {
    console.error(`SpriteAnimation (${props.animationName}): Error loading sprite data:`, error);
    localSpriteData.value = null; // Ensure it's reset on error
  } finally {
    isLoadingData.value = false;
  }
}

const frames = computed<AnimationFrameData[]>(() => {
  const framesObj = localSpriteData.value?.frames;
  if (!framesObj) return [];
  return Object.values(framesObj);
});

// When frameName is provided, find that specific frame directly from the frames object
const currentFrame = computed<AnimationFrameData | null>(() => {
  if (props.frameName && localSpriteData.value?.frames) {
    const namedFrame = localSpriteData.value.frames[props.frameName];
    if (namedFrame) return namedFrame;
  }
  if (frames.value.length > 0 && currentFrameIndex.value < frames.value.length) {
    return frames.value[currentFrameIndex.value] || null;
  }
  return null;
});

const frameInterval = computed(() => 1000 / Math.max(1, props.fps)); // Ensure fps is at least 1

const displayWidth = computed(() => {
  return props.width ?? currentFrame.value?.sourceSize.w ?? currentFrame.value?.frame.w ?? 0;
});
const displayHeight = computed(() => {
  return props.height ?? currentFrame.value?.sourceSize.h ?? currentFrame.value?.frame.h ?? 0;
});

const containerStyle = computed<CSSProperties>(() => {
  if (!currentFrame.value || !props.spritesheetUrl) {
    return { display: "none" }; // Hide if no data or frame
  }
  return {
    width: `${displayWidth.value}px`,
    height: `${displayHeight.value}px`,
    position: "relative"
  };
});

const innerStyle = computed<CSSProperties>(() => {
  if (!currentFrame.value || !props.spritesheetUrl) return {};

  const frame = currentFrame.value.frame;
  const isRotated = currentFrame.value.rotated;
  const sss = currentFrame.value.spriteSourceSize;
  const trimX = sss?.x || 0;
  const trimY = sss?.y || 0;

  // The size of the extracted rectangle in the spritesheet
  const innerW = isRotated ? frame.h : frame.w;
  const innerH = isRotated ? frame.w : frame.h;

  // Center of the logical bounding box
  const centerX = trimX + frame.w / 2;
  const centerY = trimY + frame.h / 2;

  let transform = 'translate(-50%, -50%)';
  if (isRotated) {
    transform += ' rotate(-90deg)';
  }

  return {
    position: 'absolute',
    width: `${innerW}px`,
    height: `${innerH}px`,
    left: `${centerX}px`,
    top: `${centerY}px`,
    backgroundImage: `url(${props.spritesheetUrl})`,
    backgroundPosition: `-${frame.x}px -${frame.y}px`,
    backgroundRepeat: "no-repeat",
    transform: transform,
    transformOrigin: "50% 50%",
    willChange: "transform, background-position"
  };
});

const {
  pause: pauseRaf,
  resume: resumeRaf,
  isActive: isRafActive,
} = useRafFn(
  (rafArgs) => {
    if (!isPlaying.value || frames.value.length === 0) {
      lastFrameTime.value = rafArgs.timestamp; // Keep updating lastFrameTime even when paused to avoid jump on resume
      return;
    }

    const elapsed = rafArgs.timestamp - lastFrameTime.value;

    if (elapsed >= frameInterval.value) {
      lastFrameTime.value = rafArgs.timestamp - (elapsed % frameInterval.value);
      currentFrameIndex.value++;
      emit("frameChanged", currentFrameIndex.value);

      if (currentFrameIndex.value >= frames.value.length) {
        if (props.loop) {
          if (props.loopDelay > 0) {
            pauseRaf(); // Pause immediately
            setTimeout(() => {
              currentFrameIndex.value = 0;
              lastFrameTime.value = performance.now();
              resumeRaf(); // Resume after delay
            }, props.loopDelay);
          } else {
            currentFrameIndex.value = 0;
          }
        } else {
          currentFrameIndex.value = frames.value.length - 1; // Stay on last frame
          stop(); // Stop the animation
          emit("completed");
        }
      }
    }
  },
  { immediate: false }, // Don't start immediately, wait for play()
);

function play() {
  if (isLoadingData.value || frames.value.length === 0) {
    // If data is loading, queue play or wait. For now, just log.
    console.warn(
      `SpriteAnimation (${props.animationName}): Cannot play, data not loaded or no frames.`,
    );
    return;
  }
  if (isPlaying.value && isRafActive.value) return; // Already playing

  // Reset to first frame if not looping and already completed, or if explicitly told to restart
  if (currentFrameIndex.value >= frames.value.length - 1 && !props.loop) {
    currentFrameIndex.value = 0;
  }

  isPlaying.value = true;
  lastFrameTime.value = performance.now(); // Reset time for smooth start
  if (!isRafActive.value) {
    resumeRaf();
  }
  emit("played");
}

function stop() {
  if (!isPlaying.value && !isRafActive.value) return; // Already stopped

  isPlaying.value = false;
  if (isRafActive.value) {
    pauseRaf();
  }
  emit("stopped");
}

function reset() {
  stop();
  currentFrameIndex.value = 0;
}

// --- Event Manager Integration ---
const playEventHandler = () => play();
const stopEventHandler = () => stop();

onMounted(async () => {
  if (props.spriteDataUrl && !localSpriteData.value) {
    await fetchSpriteData();
  } else if (props.spriteData) {
    localSpriteData.value = props.spriteData;
    emit("loaded");
  }

  eventManager.on(`animation:play:${props.animationName}`, playEventHandler, props.animationName);
  eventManager.on(`animation:stop:${props.animationName}`, stopEventHandler, props.animationName);

  // Check autoplay after data is loaded
  if (props.autoplay && frames.value.length > 0) {
    play();
  }
});

onUnmounted(() => {
  stop(); // Ensure RAF is paused
  eventManager.off(`animation:play:${props.animationName}`, playEventHandler);
  eventManager.off(`animation:stop:${props.animationName}`, stopEventHandler);
});

// Watch for external changes to props that should control playback or data
watch(
  () => props.autoplay,
  (newAutoplay) => {
    if (newAutoplay && !isPlaying.value) play();
    else if (!newAutoplay && isPlaying.value) stop();
  },
);

watch(
  () => props.spriteData,
  (newData) => {
    if (newData) {
      reset(); // Reset animation state when data changes
      localSpriteData.value = newData;
      emit("loaded");
      if (props.autoplay) play();
    }
  },
);

watch(
  () => props.spriteDataUrl,
  async (newUrl) => {
    if (newUrl) {
      reset();
      await fetchSpriteData();
      if (props.autoplay && frames.value.length > 0) play();
    } else {
      reset(); // Clear animation if URL is removed
      localSpriteData.value = null;
    }
  },
);

// Expose control methods if needed via template refs
defineExpose({
  play,
  stop,
  reset,
  isPlaying,
  currentFrameIndex,
  displayWidth,
  displayHeight,
});
</script>

<style scoped>
.sprite-animation {
  display: inline-block;
  overflow: hidden;
  /* Important to clip the spritesheet */
  image-rendering: pixelated;
  /* Good for pixel art sprites */
  /* image-rendering: -moz-crisp-edges;
image-rendering: -webkit-optimize-contrast;
-ms-interpolation-mode: nearest-neighbor; */
}
</style>

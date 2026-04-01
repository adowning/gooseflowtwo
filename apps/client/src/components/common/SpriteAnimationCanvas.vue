<template>
  <canvas
    ref="canvasElement"
    class="sprite-animation-canvas"
    :width="displayWidth"
    :height="displayHeight"
    :style="canvasStyle"
  />
</template>

<script setup lang="ts">
/**
 * Canvas-based sprite animation component.
 *
 * Unlike SpriteAnimation.vue (CSS background-position), this uses a <canvas>
 * element to render each frame. This is necessary for spritesheets where
 * frames may be stored **rotated 90° CW** in the atlas (e.g. Cocos2d/TexturePacker
 * plist format 3). CSS background-position cannot un-rotate sprites —
 * canvas drawImage + ctx.rotate can.
 *
 * Shares the same Props, Events, and Expose API as SpriteAnimation.vue,
 * so it can be used as a drop-in replacement where rotation support is needed.
 */

import { useRafFn } from "@vueuse/core";
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import type { AnimationFrameData, SpriteData } from "@/types/interfaces/animation";
import { useEventManager } from "../../composables/useEventManager";

interface Props {
  animationName: string;
  spritesheetUrl: string;
  spriteData?: SpriteData | null;
  spriteDataUrl?: string;
  fps?: number;
  loop?: boolean;
  autoplay?: boolean;
  width?: number;
  height?: number;
  customClass?: string | Record<string, boolean> | (string | Record<string, boolean>)[];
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
});

const emit = defineEmits<{
  (e: "loaded"): void;
  (e: "played"): void;
  (e: "stopped"): void;
  (e: "completed"): void;
  (e: "frameChanged", frameIndex: number): void;
}>();

const eventManager = useEventManager();
const canvasElement = ref<HTMLCanvasElement | null>(null);
const localSpriteData = ref<SpriteData | null>(props.spriteData);
const spritesheetImage = ref<HTMLImageElement | null>(null);

const currentFrameIndex = ref(0);
const isPlaying = ref(props.autoplay);
const lastFrameTime = ref(0);
const isLoadingData = ref(false);

// ── Image Loading ────────────────────────────────────────────────────────────

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load spritesheet: ${url}`));
    img.src = url;
  });
}

async function fetchSpriteData() {
  if (!props.spriteDataUrl || localSpriteData.value) return;
  isLoadingData.value = true;
  try {
    const response = await fetch(props.spriteDataUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch sprite data from ${props.spriteDataUrl}`);
    }
    localSpriteData.value = await response.json();
    emit("loaded");
  } catch (error) {
    console.error(
      `SpriteAnimationCanvas (${props.animationName}): Error loading sprite data:`,
      error,
    );
    localSpriteData.value = null;
  } finally {
    isLoadingData.value = false;
  }
}

// ── Computed ─────────────────────────────────────────────────────────────────

const frames = computed<AnimationFrameData[]>(() => {
  const framesObj = localSpriteData.value?.frames;
  if (!framesObj) return [];
  return Object.values(framesObj);
});

const currentFrame = computed<AnimationFrameData | null>(() => {
  if (frames.value.length > 0 && currentFrameIndex.value < frames.value.length) {
    return frames.value[currentFrameIndex.value] || null;
  }
  return null;
});

const frameInterval = computed(() => 1000 / Math.max(1, props.fps));

const displayWidth = computed(() => {
  return props.width ?? currentFrame.value?.sourceSize.w ?? currentFrame.value?.frame.w ?? 0;
});

const displayHeight = computed(() => {
  return props.height ?? currentFrame.value?.sourceSize.h ?? currentFrame.value?.frame.h ?? 0;
});

const canvasStyle = computed(() => {
  if (!currentFrame.value || !props.spritesheetUrl) {
    return { display: "none" };
  }
  return {
    width: `${displayWidth.value}px`,
    height: `${displayHeight.value}px`,
  };
});

// ── Canvas Rendering ─────────────────────────────────────────────────────────

function renderFrame(): void {
  const canvas = canvasElement.value;
  const img = spritesheetImage.value;
  const frame = currentFrame.value;
  if (!canvas || !img || !frame) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const { x: sx, y: sy, w: fw, h: fh } = frame.frame;
  const sss = frame.spriteSourceSize;

  if (frame.rotated) {
    // Frame is stored rotated 90° CW in the atlas.
    // Atlas rect dimensions are swapped: atlas width = sprite height, atlas height = sprite width.
    // To un-rotate: translate to destination center, rotate -90°, then draw.
    ctx.save();

    // Logical (un-rotated) content dimensions
    const logicalW = fh;
    const logicalH = fw;

    // Center of destination within the sourceSize canvas
    const cx = sss.x + logicalW / 2;
    const cy = sss.y + logicalH / 2;

    ctx.translate(cx, cy);
    ctx.rotate(-Math.PI / 2);
    ctx.drawImage(img, sx, sy, fw, fh, -fw / 2, -fh / 2, fw, fh);

    ctx.restore();
  } else {
    // Non-rotated: direct blit from atlas at the trim offset position
    ctx.drawImage(img, sx, sy, fw, fh, sss.x, sss.y, fw, fh);
  }
}

// ── Animation Loop ───────────────────────────────────────────────────────────

const {
  pause: pauseRaf,
  resume: resumeRaf,
  isActive: isRafActive,
} = useRafFn(
  (rafArgs) => {
    if (!isPlaying.value || frames.value.length === 0) {
      lastFrameTime.value = rafArgs.timestamp;
      return;
    }

    const elapsed = rafArgs.timestamp - lastFrameTime.value;

    if (elapsed >= frameInterval.value) {
      lastFrameTime.value = rafArgs.timestamp - (elapsed % frameInterval.value);
      currentFrameIndex.value++;
      emit("frameChanged", currentFrameIndex.value);

      if (currentFrameIndex.value >= frames.value.length) {
        if (props.loop) {
          currentFrameIndex.value = 0;
        } else {
          currentFrameIndex.value = frames.value.length - 1;
          stop();
          emit("completed");
        }
      }

      renderFrame();
    }
  },
  { immediate: false },
);

// ── Playback Controls ────────────────────────────────────────────────────────

function play() {
  if (isLoadingData.value || frames.value.length === 0) {
    console.warn(
      `SpriteAnimationCanvas (${props.animationName}): Cannot play, data not loaded or no frames.`,
    );
    return;
  }
  if (isPlaying.value && isRafActive.value) return;

  if (currentFrameIndex.value >= frames.value.length - 1 && !props.loop) {
    currentFrameIndex.value = 0;
  }

  isPlaying.value = true;
  lastFrameTime.value = performance.now();
  renderFrame();

  if (!isRafActive.value) {
    resumeRaf();
  }
  emit("played");
}

function stop() {
  if (!isPlaying.value && !isRafActive.value) return;

  isPlaying.value = false;
  if (isRafActive.value) {
    pauseRaf();
  }
  emit("stopped");
}

function reset() {
  stop();
  currentFrameIndex.value = 0;
  renderFrame();
}

// ── Event Manager Integration ────────────────────────────────────────────────

const playEventHandler = () => play();
const stopEventHandler = () => stop();

onMounted(async () => {
  if (props.spriteDataUrl && !localSpriteData.value) {
    await fetchSpriteData();
  } else if (props.spriteData) {
    localSpriteData.value = props.spriteData;
    emit("loaded");
  }

  if (props.spritesheetUrl) {
    try {
      spritesheetImage.value = await loadImage(props.spritesheetUrl);
      renderFrame();
    } catch (err) {
      console.error(`SpriteAnimationCanvas (${props.animationName}):`, err);
    }
  }

  eventManager.on(`animation:play:${props.animationName}`, playEventHandler, props.animationName);
  eventManager.on(`animation:stop:${props.animationName}`, stopEventHandler, props.animationName);

  if (props.autoplay && frames.value.length > 0) {
    play();
  }
});

onUnmounted(() => {
  stop();
  eventManager.off(`animation:play:${props.animationName}`, playEventHandler);
  eventManager.off(`animation:stop:${props.animationName}`, stopEventHandler);
});

// ── Watchers ─────────────────────────────────────────────────────────────────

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
      reset();
      localSpriteData.value = newData;
      emit("loaded");
      renderFrame();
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
      renderFrame();
      if (props.autoplay && frames.value.length > 0) play();
    } else {
      reset();
      localSpriteData.value = null;
    }
  },
);

watch(
  () => props.spritesheetUrl,
  async (newUrl) => {
    if (newUrl) {
      try {
        spritesheetImage.value = await loadImage(newUrl);
        renderFrame();
      } catch (err) {
        console.error(`SpriteAnimationCanvas (${props.animationName}):`, err);
      }
    } else {
      spritesheetImage.value = null;
    }
  },
);

watch(currentFrameIndex, () => {
  if (!isPlaying.value) renderFrame();
});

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
.sprite-animation-canvas {
  display: inline-block;
  image-rendering: pixelated;
}
</style>

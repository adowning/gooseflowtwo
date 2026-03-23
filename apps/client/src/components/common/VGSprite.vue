<script setup lang="ts">
import { useIntervalFn } from "@vueuse/core";
import type { PropType } from "vue";
import { computed, onMounted, ref } from "vue";

const props = defineProps({
  spriteSheetData: {
    type: Object as PropType<any>,
    required: true,
  },
  imageSrc: {
    type: String,
    required: true,
  },
  speed: {
    type: Number,
    required: true,
  },
  offset: {
    type: Number,
    required: true,
  },
  delay: {
    type: Number,
    required: true,
  },
  autoPlay: {
    type: Boolean,
    required: false,
    default: true,
  },
  maxWidth: {
    type: Number,
    required: false,
    default: 0,
  },
  maxHeight: {
    type: Number,
    required: false,
    default: 0,
  },
});
const currentFrame = ref(0);
const frameRate = ref(props.speed); // Frames per second
const animationPlaying = ref(false);
const spriteImage = ref<HTMLImageElement | null>(null);

const frameKeys = computed(() => Object.keys(props.spriteSheetData.frames));
const currentFrameData = computed(() => {
  const key = frameKeys.value[currentFrame.value];
  return key ? props.spriteSheetData.frames[key] : null;
});

const spriteStyle = computed(() => {
  if (!currentFrameData.value || !spriteImage.value) {
    return {};
  }

  const { x, y, w, h } = currentFrameData.value.frame;
  return {
    width: `${w}px`,
    height: `${h}px`,
    maxWidth: `${props.maxWidth}px`,
    maxHeight: `${props.maxHeight}px`,
    background: `url(${props.imageSrc}) -${x}px -${y}px no-repeat`,
    transform: currentFrameData.value.rotated ? "rotate(-90deg)" : "none",
    imageRendering: "pixelated",
  };
});
function waitforme(millisec: number | undefined) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve("");
    }, millisec);
  });
}

function startAnimation() {
  if (animationPlaying.value || frameKeys.value.length <= 1) {
    return;
  }
  animationPlaying.value = true;
  const { pause, resume } = useIntervalFn(() => {
    currentFrame.value = (currentFrame.value + 1) % frameKeys.value.length;
    if (currentFrame.value === 0) {
      stopAnimation(pause, resume);
    }
  }, 1000 / frameRate.value);
}

function stopAnimation(pause: () => void, resume: () => void) {
  pause();
  waitforme(props.delay).then(() => {
    clearInterval(animationPlaying.value as unknown as number);
    animationPlaying.value = false;
    resume();
  });
}

onMounted(async () => {
  spriteImage.value = new Image();
  spriteImage.value.src = props.imageSrc;

  await new Promise((resolve) => {
    spriteImage.value!.onload = resolve;
    if (props.autoPlay) {
      setTimeout(() => startAnimation(), props.offset);
    }
  });
});
</script>

<template>
  <div
    ref="spriteImage"
    :style="`
        width: ${spriteStyle.width};
        height: ${spriteStyle.height};
        max-width: ${spriteStyle.maxWidth}px;
        max-height: ${spriteStyle.maxHeight}px;
        background: ${spriteStyle.background};
        transform: ${spriteStyle.transform}`"
  />
</template>

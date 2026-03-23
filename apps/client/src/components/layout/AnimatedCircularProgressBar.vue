<script setup lang="ts">
import { computed } from "vue";
import { cn } from "@/libs/utils";

interface Props {
  max?: number;
  value?: number;
  min?: number;
  gaugePrimaryColor?: string;
  gaugeSecondaryColor?: string;
  class?: string;
  circleStrokeWidth?: number;
  showPercentage?: boolean;
  duration?: number;
  /** Start angle in degrees (0 = 3 o'clock, 90 = 6 o'clock, 180 = 9 o'clock, 270 = 12 o'clock) */
  startAngle?: number;
  /** End angle in degrees */
  endAngle?: number;
}

const props = withDefaults(defineProps<Props>(), {
  max: 100,
  min: 0,
  value: 0,
  gaugePrimaryColor: "#000000",
  gaugeSecondaryColor: "#fff16e",
  circleStrokeWidth: 30,
  showPercentage: true,
  duration: 1,
  startAngle: 280,
  endAngle: 140,
});

const circumference = 2 * Math.PI * 45;

// Calculate the arc length based on start/end angles
const arcSpan = computed(() => {
  let span = props.endAngle - props.startAngle;
  if (span < 0) span += 360;
  console.log(span);
  return span;
});

// The maximum dash length for our arc (not the full circle)
const arcLength = computed(() => (arcSpan.value / 360) * circumference);

// Current percentage within the value range
const currentPercent = computed(() =>
  Math.max(0, Math.min(100, ((props.value - props.min) / (props.max - props.min)) * 100)),
);

// The filled portion of the arc in pixels
const filledLength = computed(() => (currentPercent.value / 100) * arcLength.value);

// The unfilled (background) portion of the arc in pixels
const unfilledLength = computed(() => arcLength.value - filledLength.value);

const durationInSeconds = computed(() => `${props.duration}s`);

// SVG rotation to position the arc start correctly
// SVG circles start at 3 o'clock (0°), we need to rotate to startAngle
const svgRotation = computed(() => `rotate(${props.startAngle - 90}deg)`);
</script>

<template>
  <div
    class="progress-circle-base"
    :class="cn('relative size-40 text-2xl font-semibold', props.class)"
    :style="{ '--svg-rotation': svgRotation }"
  >
    <svg fill="none" class="size-full" stroke-width="2" viewBox="0 0 100 100">
      <!-- Background arc (unfilled portion) -->
      <circle
        v-if="unfilledLength > 0"
        cx="50"
        cy="50"
        r="45"
        :stroke-width="circleStrokeWidth"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="gauge-secondary-stroke"
        :style="{
          strokeDasharray: `${arcLength} ${circumference}`,
          strokeDashoffset: 0,
          transform: svgRotation,
          transformOrigin: '50px 50px',
        }"
      />
      <!-- Foreground arc (filled portion) -->
      <circle
        cx="50"
        cy="50"
        r="45"
        :stroke-width="circleStrokeWidth"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="gauge-primary-stroke"
        :style="{
          strokeDasharray: `${filledLength} ${circumference}`,
          strokeDashoffset: 0,
          transform: svgRotation,
          transformOrigin: '50px 50px',
          transition: `stroke-dasharray ${duration}s ease`,
        }"
      />
    </svg>
    <span
      v-if="showPercentage"
      :data-current-value="currentPercent"
      class="absolute inset-0 m-auto size-fit delay-0 duration-1000 ease-linear animate-in fade-in"
    >
      {{ Math.round(currentPercent) }}
    </span>
  </div>
</template>

<style scoped lang="css">
.progress-circle-base {
  --circle-size: 100px;
  transform: translateZ(0);
}

.gauge-primary-stroke {
  stroke: v-bind(gaugePrimaryColor);
  transition: stroke-dasharray v-bind(durationInSeconds) ease;
}

.gauge-secondary-stroke {
  stroke: v-bind(gaugeSecondaryColor);
  opacity: 0.9;
}
</style>

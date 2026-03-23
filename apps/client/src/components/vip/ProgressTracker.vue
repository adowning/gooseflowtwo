<script setup lang="ts">
import { computed, nextTick, onBeforeUpdate, onMounted, ref, watch } from "vue";
import type { Tier } from "./constants";
import { tiers, xpThresholds } from "./constants";

const props = withDefaults(
  defineProps<{
    currentXp: number;
  }>(),
  {
    currentXp: 0,
  },
);

const levelRefs = ref<HTMLElement[]>([]);

function setLevelRef(el: any, index: number) {
  if (el) {
    levelRefs.value[index] = el;
  }
}

onBeforeUpdate(() => {
  levelRefs.value = [];
});

const currentLevelIndex = computed(() => {
  for (let i = xpThresholds.length - 1; i >= 0; i--) {
    if (props.currentXp >= (xpThresholds[i] ?? 0)) {
      return i;
    }
  }
  return 0;
});

const progressBarWidth = computed(() => {
  const levelXpStart = xpThresholds[currentLevelIndex.value] ?? 0;
  const levelXpEnd = xpThresholds[currentLevelIndex.value + 1] ?? levelXpStart;

  const progressInLevel =
    levelXpEnd - levelXpStart > 0
      ? (props.currentXp - levelXpStart) / (levelXpEnd - levelXpStart)
      : 1;

  const progressInLevelClamped = Math.max(0, Math.min(1, progressInLevel));

  const totalSegments = xpThresholds.length > 1 ? xpThresholds.length - 1 : 1;
  const segmentWidth = 100 / totalSegments;

  const completedSegmentsWidth = currentLevelIndex.value * segmentWidth;
  const currentSegmentWidth = progressInLevelClamped * segmentWidth;

  return `${completedSegmentsWidth + currentSegmentWidth}%`;
});

const containerMinWidth = computed(() => xpThresholds.length * 68);

function getTierForLevel(level: number): Tier {
  return (
    tiers
      .slice()
      .reverse()
      .find((tier) => level >= tier.startLevel) || tiers[0]!
  );
}

function formatXP(num: number): string {
  if (num >= 1000) {
    return `${(num / 1000).toFixed(num % 1000 !== 0 ? 1 : 0).replace(".0", "")}K`;
  }
  return num.toString();
}

function scrollToActiveLevel(index: number) {
  const activeLevelEl = levelRefs.value[index];
  if (activeLevelEl) {
    activeLevelEl.scrollIntoView({
      behavior: "smooth",
      inline: "start",
      block: "nearest",
    });
  }
}

watch(currentLevelIndex, (newIndex) => {
  nextTick(() => {
    scrollToActiveLevel(newIndex);
  });
});

onMounted(() => {
  nextTick(() => {
    scrollToActiveLevel(currentLevelIndex.value);
  });
});
</script>

<template>
  <div class="max-w-[90%] mx-auto">
    <h2 class="text-center text-xl font-bold text-purple-400 mb-4 transition-all duration-300" />

    <div class="w-full py-6 rounded-lg overflow-x-auto hide-scrollbar" style="max-width: 340px">
      <div class="relative" :style="{ minWidth: `${containerMinWidth}px` }">
        <div class="flex items-end px-0 mb-3">
          <div
            v-for="(xp, index) in xpThresholds"
            :key="`level-${xp}`"
            :ref="(el) => setLevelRef(el, index)"
            class="relative flex flex-col items-center text-center flex-shrink-0 mx-2 transform -translate-y-2"
            :style="{ width: index === currentLevelIndex ? '64px' : '40px' }"
          >
            <template v-if="index === currentLevelIndex">
              <div
                class="absolute -top-2 w-4 h-4 bg-[#8b5cf6] [clip-path:polygon(50%_100%,0_0,100%_0)] z-20"
              />
              <div class="relative w-16 h-20 flex items-center justify-center">
                <img
                  :src="getTierForLevel(index + 1).iconUrl"
                  :alt="`${getTierForLevel(index + 1).name} Level ${index + 1}`"
                  class="absolute w-full h-full"
                />
                <span
                  class="relative text-white font-bold z-10 flex items-center justify-center w-full h-full small-text-outline"
                  :class="index + 1 >= 10 ? 'text-xl' : 'text-2xl'"
                  >{{ index + 1 }}</span
                >
              </div>
            </template>
            <template v-else>
              <div class="relative w-12 h-14">
                <img
                  :src="getTierForLevel(index + 1).iconUrl"
                  :alt="`${getTierForLevel(index + 1).name} Level ${index + 1}`"
                  class="absolute w-full h-full"
                />
                <span
                  class="relative text-white font-bold z-10 flex items-center justify-center w-full h-full very-small-text-outline"
                  :class="index + 1 >= 10 ? 'text-lg' : 'text-xl'"
                  >{{ index + 1 }}</span
                >
              </div>
            </template>
          </div>
        </div>

        <div class="relative w-full h-2 bg-[#2d205a] rounded-full">
          <div
            class="absolute h-full bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full transition-all duration-500 ease-out"
            :style="{ width: progressBarWidth }"
          />
          <div class="absolute top-1/2 -translate-y-1/2 w-full flex items-center px-2">
            <div
              v-for="(_, index) in xpThresholds"
              :key="`dot-wrapper-${index}`"
              class="flex justify-center flex-shrink-0 mx-2"
              :style="{ width: index === currentLevelIndex ? '64px' : '40px' }"
            >
              <span
                class="h-3 w-3 rounded-full"
                :class="
                  currentLevelIndex >= index
                    ? 'bg-purple-500 very-small-text-outline border-2 border-[#2d205a]'
                    : 'bg-[#2d205a]'
                "
              />
            </div>
          </div>
        </div>

        <div class="flex w-full mt-2 text-xs text-white font-semibold whitespace-nowrap px-2">
          <div
            v-for="(xp, index) in xpThresholds"
            :key="`label-wrapper-${index}`"
            class="flex-shrink-0 mx-2"
            :style="{ width: index === currentLevelIndex ? '64px' : '40px' }"
          >
            <span
              class="block w-full"
              :class="{
                'text-left': index === 0,
                'text-right': index === xpThresholds.length - 1,
                'text-center': index > 0 && index < xpThresholds.length - 1,
              }"
            >
              <template
                v-if="index === 0 || (index + 1) % 1 === 0 || index === xpThresholds.length - 1"
              >
                {{ formatXP(xp) }}
              </template>
              <template v-else>&nbsp;</template>
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hide-scrollbar::-webkit-scrollbar {
  display: none;
}

.small-text-outline {
  font-size: 20px;
  font-family: Arial;
  font-weight: bold;
  color: block;
  -webkit-text-stroke: 1px gray;
}

.very-small-text-outline {
  font-size: 16px;
  font-family: Arial;
  font-weight: bold;
  padding-left: 1px;
  padding-top: 1px;
  color: block;
  -webkit-text-stroke: 1px black;
}

.hide-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>

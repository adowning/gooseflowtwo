<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    bet: string;
    win: string;
    height?: string;
    showContent?: boolean;
  }>(),
  {
    height: "36px",
    showContent: true,
  },
);
</script>
<template>
  <div
    class="bottom-bar-game"
    :style="{ height: `calc(${height} + env(safe-area-inset-bottom, 0px))` }"
  >
    <template v-if="showContent">
      <div class="flex flex-col gap-0 items-center justify-end pb-0">
        <div class="text-[12px] leading-tight bottom-bar-values font-thin fugazone">
          {{ bet }}
        </div>
        <div class="text-[9px] leading-none fugazone opacity-70 -mt-0.5">BET</div>
      </div>

      <div class="flex flex-col gap-0 items-center justify-end pb-0">
        <div class="text-[12px] leading-tight bottom-bar-values font-thin fugazone">{{ win }}</div>
        <div class="text-[9px] leading-none fugazone opacity-70 -mt-0.5">WIN</div>
      </div>
    </template>
  </div>
</template>
<style scoped>
.bottom-bar-values {
  font-weight: 100;
}

.bottom-bar-game {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 999;
  background-image: url("/images/games/bottom_slice.webp");
  background-repeat: repeat;
  background-size: contain;
  display: flex;
  padding: 6px;
  align-items: flex-end;
  justify-content: space-around;
  overflow: hidden;
  pointer-events: none; /* Let clicks pass through by default */
}

.bottom-bar-game > * {
  pointer-events: auto; /* Re-enable clicks for the values if needed, or keep none if they are just display */
}
</style>

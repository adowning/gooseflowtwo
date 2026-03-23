<script setup lang="ts">
import { useMediaQuery } from "@vueuse/core";
import { RotateCw } from "lucide-vue-next";
import { computed, watch } from "vue";

const props = defineProps<{
  show: boolean;
  message?: string;
}>();

const emit = defineEmits<{
  rotated: [];
}>();

const displayMessage = computed(
  () => props.message ?? "This game is best played in landscape mode.",
);

const isLandscape = useMediaQuery("(orientation: landscape)");

watch(isLandscape, (landscape) => {
  if (landscape && props.show) {
    emit("rotated");
  }
});
</script>

<template>
  <Teleport to="body">
    <Transition name="orientation-fade">
      <div v-if="show" class="orientation-overlay">
        <div class="orientation-content">
          <div class="phone-icon-wrapper">
            <div class="phone-outline">
              <div class="phone-screen">
                <RotateCw :size="32" class="rotate-icon" />
              </div>
            </div>
            <div class="arrow-arc"></div>
          </div>

          <h2 class="orientation-title">Rotate Your Device</h2>
          <p class="orientation-text">{{ displayMessage }}</p>
          <p class="orientation-subtext">Turn your phone sideways to continue.</p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.orientation-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.95);
  backdrop-filter: blur(12px);
}

.orientation-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5rem;
  padding: 2rem;
  text-align: center;
}

.phone-icon-wrapper {
  position: relative;
  width: 120px;
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.phone-outline {
  width: 60px;
  height: 96px;
  border: 3px solid rgba(255, 255, 255, 0.7);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: tilt-phone 2s ease-in-out infinite;
  transform-origin: center center;
}

.phone-screen {
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.5);
}

.rotate-icon {
  animation: spin-slow 2s ease-in-out infinite;
}

.arrow-arc {
  position: absolute;
  width: 100px;
  height: 100px;
  border: 2px dashed rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  border-top-color: rgba(255, 255, 255, 0.5);
  animation: arc-spin 2s linear infinite;
}

@keyframes tilt-phone {
  0%,
  100% {
    transform: rotate(0deg);
  }
  50% {
    transform: rotate(90deg);
  }
}

@keyframes spin-slow {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

@keyframes arc-spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.orientation-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: white;
  margin: 0;
}

.orientation-text {
  font-size: 1rem;
  color: rgba(255, 255, 255, 0.8);
  margin: 0;
}

.orientation-subtext {
  font-size: 0.875rem;
  color: rgba(255, 255, 255, 0.5);
  margin: 0;
}

.orientation-fade-enter-active,
.orientation-fade-leave-active {
  transition: opacity 0.3s ease;
}

.orientation-fade-enter-from,
.orientation-fade-leave-to {
  opacity: 0;
}
</style>

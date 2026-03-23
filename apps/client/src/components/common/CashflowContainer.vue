<template>
  <div
    ref="containerRef"
    class="neon-container"
    :class="{
      'is-visible': hasScrolledIntoView,
      'is-shining': hasScrolledIntoView && shine,
      'no-enlarge': !enlarge,
      'is-solid': solid,
    }"
  >
    <div class="neon-resizer" :style="{ padding }">
      <div v-if="shine" class="shine-wrapper">
        <div class="shine-layer"></div>
      </div>
      <div class="neon-content">
        <slot></slot>
      </div>
    </div>
    <h1 v-if="title" class="neon-title">
      {{ title }}
    </h1>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";

interface Props {
  title?: string;
  enlarge?: boolean;
  shine?: boolean;
  padding?: string;
  solid?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  title: "",
  enlarge: true,
  shine: true,
  padding: "1rem 1rem 1rem 1rem",
  solid: false,
});

const containerRef = ref<HTMLElement | null>(null);
const hasScrolledIntoView = ref(false);

let observer: IntersectionObserver | null = null;
let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  // Intersection Observer for scroll animation
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          hasScrolledIntoView.value = true;
          observer?.disconnect();
        }
      });
    },
    { threshold: 0.1 },
  );

  // Resize Observer for responsive title sizing
  if (window.ResizeObserver) {
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (containerRef.value) {
          containerRef.value.style.setProperty("--container-width", `${entry.contentRect.width}px`);
        }
      }
    });
  }

  if (containerRef.value) {
    observer.observe(containerRef.value);
    resizeObserver?.observe(containerRef.value);
  }
});

onUnmounted(() => {
  observer?.disconnect();
  resizeObserver?.disconnect();
});
</script>

<style scoped>
/* Ensure Honk font is available in your project index.html or main.css */
.neon-container {
  position: relative;
  margin: 1rem auto;
  max-width: 800px;
  width: 95%;
  display: flex;
  flex-direction: column;
  /* Balanced halfway between the deep blue and royal purple for an indigo feel */
  background: #0d001a;
  background: linear-gradient(135deg, #110024 0%, #2a057d 50%, #2e004d 100%);

  border: 2px solid white;
  border-radius: 16px;
  box-shadow:
    0 0 8px #b026ff,
    0 0 12px #b026ff inset,
    /* Slightly reduced inner glow spread from 15px to 12px */ 0 0 25px rgba(0, 243, 255, 0.2);
  backdrop-filter: none;

  opacity: 0;
  transform: scale(0.05);
  transition:
    transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1),
    opacity 0.6s ease;
}

.neon-container.is-solid {
  background: #0d001a !important;
  background-image: none !important;
}

.neon-container.is-visible {
  opacity: 1;
  transform: scale(1);
}

.neon-resizer {
  position: relative;
  width: 100%;
  height: 100%;
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 20px;
  box-sizing: border-box;
  border-radius: inherit;
}

.neon-title {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translate(-50%, -60%);
  width: max-content;
  font-family: "Honk", system-ui;
  font-size: clamp(1.8rem, calc(var(--container-width, 600px) * 0.08), 4rem);
  margin: 0;
  text-align: center;
  line-height: 1;
  filter: drop-shadow(0 0 8px rgba(176, 38, 255, 0.9));
  z-index: 30;
  pointer-events: none;

  opacity: 0;
  transition: opacity 0.4s ease 0.3s;
}

.is-visible .neon-title {
  opacity: 1;
}

.neon-content {
  position: relative;
  z-index: 2;
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  font-size: 1.1rem;
  line-height: 1.6;
  color: #e0d4ff;
  text-shadow: 0 0 4px rgba(255, 255, 255, 0.3);
}

@keyframes pass-shine {
  0% {
    transform: translateX(-200%) skewX(-30deg);
  }
  100% {
    transform: translateX(300%) skewX(-30deg);
  }
}

.shine-wrapper {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  z-index: 1;
  overflow: hidden;
  mask-image: radial-gradient(white, black);
  -webkit-mask-image: -webkit-radial-gradient(white, black);
}

.shine-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 40%;
  height: 100%;
  background: linear-gradient(
    to right,
    transparent 0%,
    rgba(255, 255, 255, 0) 10%,
    rgba(255, 255, 255, 0.3) 50%,
    rgba(255, 255, 255, 0) 90%,
    transparent 100%
  );
  transform: translateX(-200%) skewX(-30deg);
  will-change: transform;
}

.is-shining .shine-layer {
  animation: pass-shine 1.4s cubic-bezier(0.25, 0.46, 0.45, 0.94) 0.5s forwards;
}
</style>

<template>
  <div ref="containerRef" class="neon-container" :class="{ 'is-shining': hasScrolledIntoView }">
    <div class="neon-resizer">
      <div class="shine-wrapper">
        <div class="shine-layer"></div>
      </div>
      <div class="neon-content">
        <slot></slot>
      </div>
    </div>
    <h1 class="neon-title">
      {{ title }}
    </h1>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from "vue";

const props = defineProps({
  title: {
    type: String,
    default: "",
  },
  subtitle: {
    type: String,
    default: "",
  },
});
const containerRef = ref(null);
const hasScrolledIntoView = ref(false);
let observer = null;
let resizeObserver = null;

onMounted(() => {
  // Set up Intersection Observer to watch when the component enters the viewport
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          hasScrolledIntoView.value = true;
          // Disconnect after it triggers once
          observer.disconnect();
        }
      });
    },
    {
      threshold: 0.2, // Triggers when 20% of the element is visible
    },
  );

  // Set up Resize Observer to dynamically size the title based on container width
  if (window.ResizeObserver) {
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        // Update CSS variable with the container's current width
        if (containerRef.value) {
          containerRef.value.style.setProperty("--container-width", `${entry.contentRect.width}px`);
        }
      }
    });
  }

  if (containerRef.value) {
    observer.observe(containerRef.value);
    if (resizeObserver) resizeObserver.observe(containerRef.value);
  }
});

onUnmounted(() => {
  if (observer) observer.disconnect();
  if (resizeObserver) resizeObserver.disconnect();
});
</script>

<style scoped>
@import url("https://fonts.googleapis.com/css2?family=Honk&display=swap");

.scroll-spacer {
  height: 120vh;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #b026ff;
  text-shadow: 0 0 10px rgba(176, 38, 255, 0.5);
  font-size: 1.2rem;
  text-align: center;
  /* padding: 2rem; */
}

/* --- Standalone Component Styles --- */
.neon-container {
  /* position: relative;
  width: fit-content; */
  /* max-width: 100%; */
  /* margin: 2rem; */
  margin-bottom: 20px;
  background: linear-gradient(
    135deg,
    rgba(17, 0, 36, 0.9) 0%,
    rgba(9, 9, 121, 0.4) 50%,
    rgba(176, 38, 255, 0.1) 100%
  );
  border: 2px solid white;

  border-radius: 16px;
  box-shadow:
    0 0 8px #b026ff,
    0 0 15px #b026ff inset,
    0 0 25px rgba(0, 243, 255, 0.2); /* Reduced glow */
  backdrop-filter: blur(10px);
  overflow: visible; /* Changed to visible to allow title overlap */
  transition: transform 0.3s ease;
}

.neon-resizer {
  position: relative;
  overflow: hidden; /* Required for resize to function */
  width: auto;
  max-width: 100%;
  min-width: 280px;
  min-height: 150px;
  /* padding: 3rem 2rem; */
  box-sizing: border-box;
  border-radius: inherit;
}

/* Custom scrollbar for resizer */
.neon-resizer::-webkit-scrollbar {
  width: 10px;
  height: 10px;
}
.neon-resizer::-webkit-scrollbar-track {
  background: rgba(17, 0, 36, 0.3);
  border-radius: 8px;
}
.neon-resizer::-webkit-scrollbar-thumb {
  background: rgba(176, 38, 255, 0.6);
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.2);
}
.neon-resizer::-webkit-scrollbar-thumb:hover {
  background: rgba(176, 38, 255, 0.9);
}

.neon-title {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translate(-50%, -60%);
  width: max-content;
  font-family: "Honk", system-ui;
  /* Uses the CSS variable set by Vue's ResizeObserver, falling back to 600px * 0.08 if not set */
  font-size: clamp(1.8rem, calc(var(--container-width, 600px) * 0.08), 3.6rem);
  margin: 0;
  text-align: center;
  line-height: 1;
  /* Honk is a color font, but we can add an extra drop shadow for the neon effect */
  filter: drop-shadow(0 0 5px rgba(176, 38, 255, 0.8));
  z-index: 30;
}

.neon-content {
  position: relative;
  overflow: hidden;
  padding: 4px;
  z-index: 2; /* Keeps text above the shine */
  font-size: 1.1rem;
  line-height: 1.6;
  color: #e0d4ff;
  text-shadow: 0 0 4px rgba(255, 255, 255, 0.3);
}

/* Shine Effect Animation */
@keyframes pass-shine {
  0% {
    transform: translateX(-150%) skewX(-30deg);
  }
  100% {
    transform: translateX(250%) skewX(-30deg);
  }
}

.shine-wrapper {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  z-index: 1;
}

.shine-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 50%;
  height: 100%;
  background: linear-gradient(
    to right,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.4) 50%,
    rgba(255, 255, 255, 0) 100%
  );
  transform: translateX(-150%) skewX(-30deg);
}

.is-shining .shine-layer {
  animation: pass-shine 1.2s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards;
}
</style>

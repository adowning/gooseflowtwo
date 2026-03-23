<style>
/* Import Honk Font */
@import url("https://fonts.googleapis.com/css2?family=Honk&display=swap");

/* Custom Font Palette for Honk to match the theme */
@font-palette-values --casino-colors {
  font-family: Honk;
  base-palette: 0;
}

:root {
  --neon-purple: #bf00ff;
  --neon-blue: #00d4ff;
  --casino-dark: #0a0a1a;
}

body {
  background-color: #050510;
  margin: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 200vh;
  font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
  color: white;
}

.instructions {
  margin-bottom: 50px;
  color: #666;
  font-size: 0.9rem;
  text-align: center;
  padding: 20px;
}

.casino-container {
  position: relative;
  background: linear-gradient(135deg, #0a0a1a 0%, #1a0a2e 100%);
  border: 3px solid #ffffff;
  border-radius: 12px;
  padding: 1rem;
  box-shadow:
    0 0 10px rgba(255, 255, 255, 0.5),
    0 0 20px var(--neon-purple),
    inset 0 0 15px rgba(191, 0, 255, 0.3);
  width: 80%;
  max-width: 600px;
  min-height: 150px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start; /* Forces content to the top */
  overflow: hidden;
  transition: transform 0.3s ease;
  resize: both;
}

.casino-container:hover {
  transform: scale(1.02);
}

.casino-title {
  font-family: "Honk", system-ui;
  /* Reduced size by approx 3x from previous clamp(3rem...7rem) */
  font-size: clamp(1.2rem, 4vw, 2.3rem);
  margin: 0;
  text-align: center;
  line-height: 1;
  font-palette: --casino-colors;
  filter: drop-shadow(0 0 8px rgba(0, 212, 255, 0.6));
  user-select: none;
  width: 100%;
}

.shine-layer {
  position: absolute;
  top: 0;
  left: -150%;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    120deg,
    transparent 30%,
    rgba(255, 255, 255, 0.4) 40%,
    rgba(255, 255, 255, 0.7) 50%,
    rgba(255, 255, 255, 0.4) 60%,
    transparent 70%
  );
  pointer-events: none;
  z-index: 10;
}

.animate-shine {
  animation: shine-sweep 1.2s cubic-bezier(0.4, 0, 0.2, 1) forwards;
}

@keyframes shine-sweep {
  0% {
    left: -150%;
  }
  100% {
    left: 150%;
  }
}

.decoration-dot {
  position: absolute;
  width: 6px;
  height: 6px;
  background: #fff;
  border-radius: 50%;
  box-shadow: 0 0 6px #fff;
}

.dot-tl {
  top: 8px;
  left: 8px;
}
.dot-tr {
  top: 8px;
  right: 8px;
}
.dot-bl {
  bottom: 8px;
  left: 8px;
}
.dot-br {
  bottom: 8px;
  right: 8px;
}
</style>
<template>
  <div class="instructions">
    Scroll down to trigger the shine. Title is now smaller and pinned to the top.
  </div>

  <div id="app">
    <div ref="container" class="casino-container">
      <!-- <div class="decoration-dot dot-tl"></div>
            <div class="decoration-dot dot-tr"></div>
            <div class="decoration-dot dot-bl"></div>
            <div class="decoration-dot dot-br"></div> -->

      <div :class="['shine-layer', { 'animate-shine': isVisible }]"></div>

      <h1 class="casino-title">JACKPOT</h1>

      <!-- Subtitle removed. Title forced to top via justify-content: flex-start -->
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from "vue";

const container = ref(null);
const isVisible = ref(false);

onMounted(() => {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          isVisible.value = true;
        }
      });
    },
    { threshold: 0.5 },
  );

  if (container.value) {
    observer.observe(container.value);
  }
});
</script>

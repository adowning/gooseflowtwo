<template>
  <div
    ref="containerRef"
    class="neon-container"
    :class="[`theme-${rtp}`, { 'is-shining': hasScrolledIntoView }]"
    @click="loadGame"
  >
    <div class="neon-resizer">
      <!-- Visual Effects -->
      <div class="shine-wrapper">
        <div class="shine-layer"></div>
      </div>

      <div v-if="rtp === 'hot' && hasScrolledIntoView" class="particles-wrapper">
        <div
          v-for="(pStyle, index) in particles"
          :key="index"
          class="particle"
          :style="pStyle"
        ></div>
      </div>

      <div v-if="rtp === 'cold' && hasScrolledIntoView" class="snow-wrapper">
        <div
          v-for="(sStyle, index) in snowflakes"
          :key="index"
          class="snowflake"
          :style="sStyle"
        ></div>
      </div>

      <!-- Main Slot for Image/Game -->
      <div class="neon-content">
        <slot>
          <div class="casino-image-placeholder">
            <span>GAME PREVIEW</span>
          </div>
        </slot>
      </div>
    </div>

    <!-- Title Area (Jackpot or Text) -->
    <div class="neon-title-wrapper">
      <div v-if="jackpotGroup" class="jackpot-badge">
        <!-- <span class="jackpot-type">{{ jackpotGroup.toUpperCase() }}</span> -->
        <span class="jackpot-value">{{ formattedJackpot }}</span>
      </div>
      <!-- <h2 v-else class="neon-title">{{ title }}</h2> -->
    </div>

    <!-- Footer Text & Gauge -->
    <div class="neon-footer-container">
      <div v-if="volatility" class="volatility-gauge-wrapper">
        <svg viewBox="0 0 200 140" class="gauge-svg" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="volGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#22c55e" />
              <stop offset="50%" stop-color="#eab308" />
              <stop offset="100%" stop-color="#ef4444" />
            </linearGradient>
          </defs>
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="url(#volGradient)"
            stroke-width="25"
            stroke-linecap="round"
          />
          <g class="needle" :style="{ transform: `rotate(${needleAngle}deg)` }">
            <polygon points="100,96 100,104 170,100" fill="#f8fafc" />
            <circle cx="100" cy="100" r="8" fill="#334155" />
            <circle cx="100" cy="100" r="3" fill="#cbd5e1" />
          </g>
          <text
            x="100"
            y="130"
            font-size="26"
            font-weight="bold"
            letter-spacing="1"
            fill="#e2e8f0"
            text-anchor="middle"
          >
            VOLITILITY
          </text>
        </svg>
      </div>
      <div class="neon-footer">
        {{ footerText }}
      </div>
      <div class="w-12 h-10"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { GameSummary } from "@cashflow/core";
import { computed, onMounted, onUnmounted, ref, watch } from "vue";

const props = defineProps<{
  game: GameSummary;
  footerText: string;
  volatility?: number;
  jackpotGroup: "mega" | "major" | "minor" | "none" | null;
  rtp: "hot" | "cold" | "standard";
  jackpotValue: number | 12450.0;
}>();

const emit = defineEmits<{
  "game-click": [game: GameSummary];
}>();

const containerRef = ref<HTMLElement>();
const hasScrolledIntoView = ref(false);
const currentJackpot = ref<number>(props.jackpotValue);
let intersectionObserver: IntersectionObserver | null = null;
let starIdCounter = 0;
let resizeObserver: ResizeObserver | null = null;
let jackpotTimer: any = null;
const starsContainerRef = ref<HTMLElement | null>(null);
const cardRef = ref<HTMLElement | null>(null);
const isAnimating = ref(false);
const animatedCardStyle = ref<Record<string, string | number>>({});
const stars = ref<Array<{ id: number; style: Record<string, string> }>>([]);
const animatedCardRef = ref<HTMLElement | null>(null);
const overlayRef = ref<HTMLElement | null>(null);

// Animated Volatility for the gauge
const animatedVolatility = ref(1);

// Jackpot Logic
const formattedJackpot = computed(() => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(currentJackpot.value);
});

// Particles for Hot theme
const particles = Array.from({ length: 25 }, () => ({
  left: `${Math.random() * 100}%`,
  animationDelay: `${Math.random() * 5}s`,
  animationDuration: `${2 + Math.random() * 3}s`,
  width: `${2 + Math.random() * 2}px`,
  height: `${2 + Math.random() * 2}px`,
  "--drift": Math.random(),
}));

// Snowflakes for Cold theme
const snowflakes = Array.from({ length: 30 }, () => ({
  left: `${Math.random() * 100}%`,
  animationDelay: `${Math.random() * 5}s`,
  animationDuration: `${3 + Math.random() * 4}s`,
  width: `${2 + Math.random() * 3}px`,
  height: `${2 + Math.random() * 3}px`,
  "--drift": Math.random(),
}));

const needleAngle = computed(() => {
  // Map values 1-5 to angles -180 to 0 degrees
  const safeValue = Math.max(1, Math.min(5, animatedVolatility.value));
  return -180 + (safeValue - 1) * 45;
});
// Generate random neon star particles
function generateStars(): Array<{ id: number; style: Record<string, string> }> {
  const starCount = 124;
  const newStars = [];

  for (let i = 0; i < starCount; i++) {
    const angle = (i / starCount) * Math.PI * 2 + (Math.random() * 0.5 - 0.25);
    const distance = 20 + Math.random() * 40;
    const size = 16 + Math.random() * 32;
    const startX = Math.cos(angle) * distance;
    const startY = Math.sin(angle) * distance;

    newStars.push({
      id: starIdCounter++,
      style: {
        left: `${startX}px`,
        top: `${startY}px`,
        width: `${size}px`,
        height: `${size}px`,
        "--burst-angle": `${angle}rad`,
        "--burst-distance": `${150 + Math.random() * 250}px`,
        "--rotation": `${Math.random() * 720 - 360}deg`,
        "--delay": `${Math.random() * 1.5}s`,
        "--neon-color": getRandomNeonColor(),
        opacity: "0",
        transform: "scale(0)",
      },
    });
  }

  return newStars;
}

// Random neon colors for stars
function getRandomNeonColor(): string {
  const colors = [
    "#ff00ff", // Magenta
    "#00ffff", // Cyan
    "#ff00aa", // Hot pink
    "#aa00ff", // Purple
    "#00ffaa", // Aqua
    "#ffff00", // Yellow
    "#ff6600", // Orange
    "#00aaff", // Sky blue
  ];
  return colors[Math.floor(Math.random() * colors.length)]!;
}

function loadGame() {
  if (isAnimating.value) return;

  const rect = cardRef.value?.getBoundingClientRect();
  if (!rect) {
    emit("game-click", props.game);
    return;
  }

  isAnimating.value = true;

  // Initial position
  animatedCardStyle.value = {
    position: "fixed",
    top: `${rect.top}px`,
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    zIndex: 9999,
    borderRadius: "13px",
    overflow: "hidden",
    transformOrigin: "center center",
  };

  // Generate stars for burst effect
  stars.value = generateStars();

  // Animate
  nextTick(() => {
    if (animatedCardRef.value && overlayRef.value && starsContainerRef.value) {
      const tl = gsap.timeline({
        onComplete: () => {
          // Reset after navigation completes
          isAnimating.value = false;
          stars.value = [];
        },
      });

      // 1. Fade in overlay and move/scale card
      tl.to(overlayRef.value, { opacity: 1, duration: 0.7 })
        .to(
          animatedCardRef.value,
          {
            top: "50%",
            left: "50%",
            x: "-50%",
            y: "-50%",
            scale: 1.2,
            duration: 1,
            ease: "power2.inOut",
          },
          "<",
        )
        // 2. Burst stars from behind the card
        .add(() => {
          const starElements = starsContainerRef.value?.querySelectorAll(".neon-star");
          if (starElements) {
            starElements.forEach((star) => {
              const angle = (star as HTMLElement).style.getPropertyValue("--burst-angle") || "0rad";
              const distance =
                (star as HTMLElement).style.getPropertyValue("--burst-distance") || "200px";
              const rotationStr =
                (star as HTMLElement).style.getPropertyValue("--rotation") || "360deg";
              const baseRotation = parseFloat(rotationStr) || 0;
              const finalRotation = baseRotation + 720 + Math.random() * 360;

              const delay = parseFloat(
                (star as HTMLElement).style.getPropertyValue("--delay") || "0s",
              );

              const angleMatch = angle.match(/(-?[\d.]+)/);
              const angleRad = angleMatch ? parseFloat(angleMatch[1] ?? "0") : 0;
              const distMatch = distance.match(/(\d+)/);
              const dist = distMatch ? parseInt(distMatch[1] ?? "200") : 200;

              const destX = Math.cos(angleRad) * dist;
              const destY = Math.sin(angleRad) * dist;

              gsap.to(star, {
                keyframes: [
                  { opacity: 1, scale: 1, duration: 0.2 },
                  {
                    x: destX,
                    y: destY,
                    rotation: finalRotation,
                    scale: 0,
                    opacity: 0.5,
                    duration: 1.4 + Math.random() * 0.5,
                    ease: "power2.out",
                  },
                ],
                delay: delay,
              });
            });
          }
        }, 0.3)
        // 3. Navigate while card is still visible (after stars burst, before fade)
        .add(() => {
          emit("game-click", props.game);
        }, 1.8)
        // 4. Wait briefly then fade out
        .to({}, { duration: 0.7 })
        // 5. Quickly fade out
        .to([animatedCardRef.value, overlayRef.value], {
          opacity: 0,
          duration: 0.3,
        });
    } else {
      // Fallback
      emit("game-click", props.game);
    }
  });
}

onMounted(() => {
  // Appearance Animation (Shine)
  intersectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          hasScrolledIntoView.value = true;
          intersectionObserver!.disconnect();
        }
      });
    },
    { threshold: 0.2 },
  );

  // Responsive Scaling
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
    intersectionObserver.observe(containerRef.value);
    if (resizeObserver) resizeObserver.observe(containerRef.value);
  }

  // Increment Jackpot if applicable
  if (props.jackpotGroup) {
    jackpotTimer = setInterval(() => {
      currentJackpot.value += Math.random() * 0.15;
    }, 300);
  }
});

// Watch for visibility to trigger the initial needle swing
watch(hasScrolledIntoView, (isVisible) => {
  if (isVisible) {
    setTimeout(() => {
      animatedVolatility.value = props.volatility as number;
    }, 400);
  }
});

// Watch for prop changes to update the gauge dynamically
watch(
  () => props.volatility,
  (newVal) => {
    if (hasScrolledIntoView.value) {
      animatedVolatility.value = newVal as number;
    }
  },
);

onUnmounted(() => {
  if (intersectionObserver) intersectionObserver.disconnect();
  if (resizeObserver) resizeObserver.disconnect();
  if (jackpotTimer) clearInterval(jackpotTimer);
});
</script>

<style scoped>
@import url("https://fonts.googleapis.com/css2?family=Honk&family=Rajdhani:wght@700;800&display=swap");

.neon-container {
  --neon-primary: #b026ff;
  --hot-primary: #ff3300;
  --cold-primary: #00aaff;
  --jackpot-gold: #ffd700;

  position: relative;
  width: 100%;
  background: linear-gradient(
    135deg,
    rgba(17, 0, 36, 0.9) 0%,
    rgba(9, 9, 121, 0.4) 50%,
    rgba(176, 38, 255, 0.1) 100%
  );
  border: 2px solid white;
  border-radius: 16px;
  box-shadow:
    0 0 8px var(--neon-primary),
    0 0 15px var(--neon-primary) inset;
  backdrop-filter: blur(10px);
  transition: transform 0.3s ease;
  font-family: "Rajdhani", sans-serif;
}

.neon-resizer {
  position: relative;
  width: 100%;
  max-width: 100%;
  height: 100%;
  min-height: 150px;
  padding: 0.5rem 0.5rem 0.5rem 0.5rem;
  box-sizing: border-box;
  border-radius: inherit;
}

/* Titles */
.neon-title-wrapper {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translate(-50%, -60%);
  z-index: 10;
  pointer-events: none;
  width: 100%;
  display: flex;
  justify-content: center;
}

.neon-title {
  width: max-content;
  font-family: "Honk", system-ui;
  font-size: clamp(2.1rem, calc(var(--container-width, 400px) * 0.1), 4.5rem);
  margin: 0;
  text-align: center;
  line-height: 1;
  filter: drop-shadow(0 0 5px rgba(176, 38, 255, 0.8));
}

/* Jackpot Graphic */
.jackpot-badge {
  background-image: url("https://gameui.cashflowcasino.com/JLBase.png");
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
  width: clamp(242px, calc(var(--container-width, 400px) * 0.776), 431px);
  aspect-ratio: 412 / 122;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.jackpot-type {
  font-size: 0.8rem;
  font-weight: 800;
  color: white;
  margin-bottom: -5px;
  letter-spacing: 2px;
}

.jackpot-value {
  font-family: "Honk", system-ui;
  font-size: clamp(1.55rem, calc(var(--container-width, 400px) * 0.069), 2.76rem);
  color: var(--jackpot-gold);
  line-height: 1;
}

/* Themes */
.theme-hot {
  background: linear-gradient(
    135deg,
    rgba(50, 0, 0, 0.9) 0%,
    rgba(150, 15, 0, 0.4) 50%,
    rgba(255, 60, 0, 0.1) 100%
  );
  border-color: #ffd700;
  animation: hot-pulse 1.2s infinite alternate;
}

.theme-cold {
  background: linear-gradient(
    135deg,
    rgba(0, 15, 40, 0.9) 0%,
    rgba(0, 80, 150, 0.4) 50%,
    rgba(0, 255, 255, 0.1) 100%
  );
  border-color: #aaddff;
  animation: cold-pulse 1.5s infinite alternate;
}

@keyframes hot-pulse {
  0% {
    box-shadow:
      0 0 10px #ff3300,
      0 0 20px #ff3300 inset;
  }

  100% {
    box-shadow:
      0 0 20px #ff0000,
      0 0 40px #ff5500 inset;
  }
}

@keyframes cold-pulse {
  0% {
    box-shadow:
      0 0 10px #00aaff,
      0 0 20px #00aaff inset;
  }

  100% {
    box-shadow:
      0 0 20px #00ffff,
      0 0 40px #00ccff inset;
  }
}

/* Effects */
.particles-wrapper,
.snow-wrapper,
.shine-wrapper {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  overflow: hidden;
  pointer-events: none;
  z-index: 1;
}

.particle {
  position: absolute;
  bottom: -15px;
  background-color: #ffffff;
  border-radius: 50%;
  box-shadow:
    0 0 2px #ffffff,
    0 0 4px #ffcc00,
    0 0 6px #ff3300;
  animation: float-up linear infinite;
}

.snowflake {
  position: absolute;
  top: -15px;
  background-color: #ffffff;
  border-radius: 50%;
  box-shadow:
    0 0 2px #ffffff,
    0 0 5px #aaddff;
  animation: fall-down linear infinite;
}

@keyframes float-up {
  0% {
    transform: translate(0, 0) scale(1);
    opacity: 0;
  }

  15% {
    opacity: 1;
  }

  100% {
    transform: translate(calc(-20px + 40px * var(--drift)), -350px) scale(0.2);
    opacity: 0;
  }
}

@keyframes fall-down {
  0% {
    transform: translate(0, 0) scale(0.8);
    opacity: 0;
  }

  15% {
    opacity: 0.9;
  }

  100% {
    transform: translate(calc(-30px + 60px * var(--drift)), 500px) scale(1.2);
    opacity: 0;
  }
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

@keyframes pass-shine {
  0% {
    transform: translateX(-150%) skewX(-30deg);
  }

  100% {
    transform: translateX(250%) skewX(-30deg);
  }
}

/* Layout */
.neon-content {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.casino-image-placeholder {
  width: 100%;
  height: 200px;
  background: #111;
  border: 1px dashed #444;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #444;
  border-radius: 8px;
}

/* Volatility Gauge Styles */
.neon-footer-container {
  position: absolute;
  bottom: 0.5rem;
  left: 0.8rem;
  right: 0.8rem;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.5rem;
  z-index: 10;
}

.volatility-gauge-wrapper {
  width: 50px;
  flex-shrink: 0;
  pointer-events: none;
  filter: drop-shadow(0 0 3px rgba(0, 0, 0, 0.8));
  margin-bottom: -4px;
}

.gauge-svg {
  width: 100%;
  height: auto;
}

/* Needle base styling */
.needle {
  transform-origin: 100px 100px;
  transition: transform 2s cubic-bezier(0.25, 0.1, 0.25, 1);
}

/* Number text */
.num-text {
  fill: #cbd5e1;
  font-size: 11px;
  font-weight: 700;
  transition:
    font-size 0.3s cubic-bezier(0.34, 1.56, 0.64, 1),
    fill 0.3s ease;
  pointer-events: none;
}

.neon-footer {
  font-size: 1rem;
  font-weight: 900;
  letter-spacing: 1px;
  color: #fff;
  text-shadow: 0 0 8px #b026ff;
  white-space: nowrap;
}
</style>

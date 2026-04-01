<template>
  <div>
    <div ref="overlayRef" class="fixed inset-0 bg-black/80 z-[9997] opacity-0 pointer-events-none"></div>

    <div ref="starsContainerRef" class="fixed inset-0 pointer-events-none z-[9998]" v-if="isAnimating">
      <div v-for="star in stars" :key="star.id" class="absolute neon-star flex items-center justify-center" :style="star.style">
        <svg
          viewBox="0 0 24 24"
          class="w-full h-full overflow-visible"
          :style="{
            stroke: star.style['--neon-color'],
            fill: 'none',
            strokeWidth: '1.5',
            filter: `drop-shadow(0 0 4px ${star.style['--neon-color']}) drop-shadow(0 0 10px ${star.style['--neon-color']})`
          }"
        >
          <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" stroke-linejoin="round" stroke-linecap="round" />
        </svg>
      </div>
    </div>

    <div ref="animatedCardRef" v-if="isAnimating" :style="animatedCardStyle" class="pointer-events-none z-[9999]"></div>

    <div ref="containerRef" class="carousel-game-card relative cursor-pointer" :class="[`theme-${rtp}`, { 'is-shining': hasScrolledIntoView, 'is-horizontal': isHorizontal }]" @click="loadGame">
      <svg class="absolute inset-0 w-full h-full pointer-events-none z-20 overflow-visible" viewBox="0 0 260 330">
        <path class="neon-path" d="M 16 26 L 32 26 L 56 2 L 204 2 L 228 26 L 244 26 A 14 14 0 0 1 258 40 L 258 304 A 14 14 0 0 1 244 318 L 16 318 A 14 14 0 0 1 2 304 L 2 40 A 14 14 0 0 1 16 26 Z" />
      </svg>

      <div class="absolute top-2 right-2 z-40" @click.stop="toggleFavorite">
        <SpriteAnimation
          ref="spriteAnimRef"
          :spritesheet-url="'/images/games/favorite_hearts.png'"
          :sprite-data-url="'/images/games/favorite_hearts.json'"
          :animation-name="`favorite-${game.id}`"
          :frame-name="isFavorite ? 'heart_on_purple@4x' : 'heart_off@4x'"
          :autoplay="false"
          :loop="false"
          @completed="onFavoriteAnimationComplete"
        />
      </div>

      <div class="absolute top-[4px] left-0 w-full flex justify-center z-30 pointer-events-none">
        <span class="relative inline-block font-bold text-md tracking-wider font-['Rajdhani'] uppercase">
          <span class="relative animate-aurora bg-[length:200%_auto] bg-clip-text text-transparent" :style="auroraStyle" aria-hidden="true">
            {{ game?.developer || 'NetGame' }}
          </span>
        </span>
      </div>

      <div class="neon-container">
        <div class="neon-resizer">
          <div class="shine-wrapper">
            <div class="shine-layer"></div>
          </div>

          <div v-if="rtp === 'hot' && hasScrolledIntoView" class="particles-wrapper">
            <div v-for="(pStyle, index) in particles" :key="index" class="particle" :style="pStyle"></div>
          </div>

          <div v-if="rtp === 'cold' && hasScrolledIntoView" class="snow-wrapper">
            <div v-for="(sStyle, index) in snowflakes" :key="index" class="snowflake" :style="sStyle"></div>
          </div>

          <div class="neon-content">
            <slot>
              <div class="casino-image-placeholder"><span>GAME PREVIEW</span></div>
            </slot>
          </div>
        </div>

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
              <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="url(#volGradient)" stroke-width="25" stroke-linecap="round" />
              <g class="needle" :style="{ transform: `rotate(${needleAngle}deg)` }">
                <polygon points="100,96 100,104 170,100" fill="#f8fafc" />
                <circle cx="100" cy="100" r="8" fill="#334155" />
                <circle cx="100" cy="100" r="3" fill="#cbd5e1" />
              </g>
              <text x="100" y="130" font-size="26" font-weight="bold" letter-spacing="1" fill="#e2e8f0" text-anchor="middle">VOLITILITY</text>
            </svg>
          </div>
          <div class="neon-footer">{{ footerText }}</div>
          <div class="w-12 h-10"></div>
        </div>
      </div>

      <div class="neon-title-wrapper">
        <div v-if="jackpotGroup && jackpotGroup !== 'none'" class="jackpot-badge">
          <span class="jackpot-value">{{ formattedJackpot }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { GameSummary } from '@cashflow/core/db'
import SpriteAnimation from '@/components/common/SpriteAnimation.vue'
import gsap from 'gsap'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useFavoritesStore } from '@/stores/favorites.store'

const props = defineProps<{
  game: GameSummary
  footerText: string
  volatility?: number
  jackpotGroup?: 'mega' | 'major' | 'minor' | 'none' | null
  rtp?: 'hot' | 'cold' | 'standard'
  jackpotValue?: number
}>()

const emit = defineEmits<{
  'game-click': [game: GameSummary]
  'game-click-start': [game: GameSummary]
}>()

const containerRef = ref<HTMLElement | null>(null)
const overlayRef = ref<HTMLElement | null>(null)
const animatedCardRef = ref<HTMLElement | null>(null)
const starsContainerRef = ref<HTMLElement | null>(null)
const spriteAnimRef = ref<InstanceType<typeof SpriteAnimation> | null>(null)

const favoritesStore = useFavoritesStore()

const hasScrolledIntoView = ref(false)
const isHorizontal = ref(false)
const currentJackpot = ref<number>(props.jackpotValue ?? 12540.5)
const isAnimating = ref(false)
const isFavAnimating = ref(false)
const animatedCardStyle = ref<Record<string, string | number>>({})
const stars = ref<Array<{ id: number; style: Record<string, string> }>>([])
const animatedVolatility = ref(1)

let intersectionObserver: IntersectionObserver | null = null
let resizeObserver: ResizeObserver | null = null
let jackpotTimer: ReturnType<typeof setInterval> | null = null
let starIdCounter = 0

// Aurora Text Styling
const auroraColors = ['#FF0080', '#7928CA', '#0070F3', '#38bdf8']
const auroraStyle = computed(() => ({
  backgroundImage: `linear-gradient(135deg, ${auroraColors.join(', ')}, ${auroraColors[0]})`,
  WebkitBackgroundClip: 'text',
  WebkitTextFillColor: 'transparent',
  animationDuration: `10s`,
  fontFamily: "'onacona', 'Rajdhani', sans-serif"
}))

const formattedJackpot = computed(() => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2
  }).format(currentJackpot.value)
})

const needleAngle = computed(() => {
  const safeValue = Math.max(1, Math.min(5, animatedVolatility.value))
  return -180 + (safeValue - 1) * 45
})

const isFavorite = computed(() => favoritesStore.isFavorite(props.game.id))

function playFavoriteAnimation() {
  if (isFavAnimating.value) return
  if (!spriteAnimRef.value) {
    // Fallback: just toggle immediately
    favoritesStore.toggleFavorite(props.game)
    return
  }

  isFavAnimating.value = true
  spriteAnimRef.value.reset()
  spriteAnimRef.value.play()
}

function onFavoriteAnimationComplete() {
  favoritesStore.toggleFavorite(props.game)
  isFavAnimating.value = false
}

function toggleFavorite() {
  if (isFavAnimating.value) return
  playFavoriteAnimation()
}

// Visual Effect Generators
const particles = Array.from({ length: 25 }, () => ({
  left: `${Math.random() * 100}%`,
  animationDelay: `${Math.random() * 5}s`,
  animationDuration: `${2 + Math.random() * 3}s`,
  width: `${2 + Math.random() * 2}px`,
  height: `${2 + Math.random() * 2}px`,
  '--drift': Math.random().toString()
}))

const snowflakes = Array.from({ length: 30 }, () => ({
  left: `${Math.random() * 100}%`,
  animationDelay: `${Math.random() * 5}s`,
  animationDuration: `${5 + Math.random() * 5}s`,
  width: `${2 + Math.random() * 3}px`,
  height: `${2 + Math.random() * 3}px`,
  '--drift': Math.random().toString()
}))

function generateStars() {
  const newStars = []
  const deepNeonColors = ['#4a148c', '#6a0dad', '#8a2be2', '#00008b', '#0000cd', '#2962ff', '#00bfff', '#004d40', '#008000', '#00fa9a', '#32cd32']

  for (let i = 0; i < 124; i++) {
    const angle = (i / 124) * Math.PI * 2 + (Math.random() * 0.5 - 0.25)
    const distance = 20 + Math.random() * 40
    const size = 18 + Math.random() * 36
    const startX = Math.cos(angle) * distance
    const startY = Math.sin(angle) * distance

    newStars.push({
      id: starIdCounter++,
      style: {
        left: `calc(50% + ${startX}px)`,
        top: `calc(50% + ${startY}px)`,
        width: `${size}px`,
        height: `${size}px`,
        '--burst-angle': `${angle}rad`,
        '--burst-distance': `${150 + Math.random() * 400}px`,
        '--rotation': `${Math.random() * 720 - 360}deg`,
        '--delay': `${Math.random() * 1.5}s`,
        '--neon-color': deepNeonColors[Math.floor(Math.random() * deepNeonColors.length)]!,
        opacity: '0',
        transform: 'scale(0)'
      }
    })
  }
  return newStars
}

function loadGame() {
  if (isAnimating.value) return
  const rect = containerRef.value?.getBoundingClientRect()
  if (!rect) {
    emit('game-click', props.game)
    return
  }

  isAnimating.value = true
  emit('game-click-start', props.game)
  animatedCardStyle.value = {
    position: 'fixed',
    top: `${rect.top}px`,
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    zIndex: 9999,
    transformOrigin: 'center center'
  }

  stars.value = generateStars()

  nextTick(() => {
    if (animatedCardRef.value && overlayRef.value && starsContainerRef.value && containerRef.value) {
      // Clone exact DOM node to maintain CSS context
      const clone = containerRef.value.cloneNode(true) as HTMLElement
      clone.style.margin = '0'
      clone.style.transform = 'none'
      animatedCardRef.value.innerHTML = ''
      animatedCardRef.value.appendChild(clone)

      containerRef.value.style.opacity = '0'

      const tl = gsap.timeline({
        onComplete: () => {
          isAnimating.value = false
          stars.value = []
          if (containerRef.value) containerRef.value.style.opacity = '1'
        }
      })

      tl.to(overlayRef.value, { opacity: 1, duration: 0.7 })
        .to(
          animatedCardRef.value,
          {
            top: '50%',
            left: '50%',
            x: '-50%',
            y: '-50%',
            scale: 1.2,
            duration: 0.8,
            ease: 'power2.inOut'
          },
          '<'
        )
        .add(() => {
          const starElements = starsContainerRef.value?.querySelectorAll('.neon-star')
          if (starElements) {
            starElements.forEach((star) => {
              const el = star as HTMLElement
              const angleRad = parseFloat(el.style.getPropertyValue('--burst-angle') || '0')
              const dist = parseInt(el.style.getPropertyValue('--burst-distance') || '200')
              const baseRotation = parseFloat(el.style.getPropertyValue('--rotation') || '0')
              const delay = parseFloat(el.style.getPropertyValue('--delay') || '0s')

              const finalRotation = baseRotation + 720 + Math.random() * 720
              const destX = Math.cos(angleRad) * dist
              const destY = Math.sin(angleRad) * dist

              gsap.to(el, {
                keyframes: [
                  { opacity: 1, scale: 1, duration: 0.2 },
                  {
                    x: destX,
                    y: destY,
                    rotation: finalRotation,
                    scale: 0,
                    opacity: 0.5,
                    duration: 1.4 + Math.random() * 0.8,
                    ease: 'power2.out'
                  }
                ],
                delay: delay
              })
            })
          }
        }, 0.2)
        .add(() => {
          emit('game-click', props.game)
        }, 1.8)
        .to({}, { duration: 0.7 })
        .to([animatedCardRef.value, overlayRef.value], {
          opacity: 0,
          duration: 0.3
        })
    }
  })
}

onMounted(() => {
  intersectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          hasScrolledIntoView.value = true
          intersectionObserver?.disconnect()
        }
      })
    },
    { threshold: 0.2 }
  )

  if (window.ResizeObserver) {
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (containerRef.value) {
          containerRef.value.style.setProperty('--container-width', `${entry.contentRect.width}px`)
          isHorizontal.value = entry.contentRect.width > entry.contentRect.height
        }
      }
    })
  }

  if (containerRef.value) {
    intersectionObserver.observe(containerRef.value)
    if (resizeObserver) resizeObserver.observe(containerRef.value)
  }

  if (props.jackpotGroup && props.jackpotGroup !== 'none') {
    jackpotTimer = setInterval(() => {
      currentJackpot.value += Math.random() * 0.15
    }, 300)
  }
})

watch(hasScrolledIntoView, (isVisible) => {
  if (isVisible)
    setTimeout(() => {
      animatedVolatility.value = props.volatility ?? 1
    }, 400)
})

watch(
  () => props.volatility,
  (newVal) => {
    if (hasScrolledIntoView.value) animatedVolatility.value = newVal ?? 1
  }
)

onUnmounted(() => {
  if (intersectionObserver) intersectionObserver.disconnect()
  if (resizeObserver) resizeObserver.disconnect()
  if (jackpotTimer) clearInterval(jackpotTimer)
})
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Honk&family=Rajdhani:wght@700;800&display=swap');

.carousel-game-card {
  width: 260px;
  height: 320px;
  flex-shrink: 0;
  transition: transform 0.3s ease;
}

.carousel-game-card.is-horizontal {
  /* Override styles here if the card is displayed horizontally */
}

.neon-container {
  --neon-primary: #b026ff;
  --hot-primary: #ff3300;
  --cold-primary: #00aaff;
  --jackpot-gold: #ffd700;

  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(17, 0, 36, 0.9) 0%, rgba(9, 9, 121, 0.4) 50%, rgba(176, 38, 255, 0.1) 100%);
  clip-path: path('M 16 26 L 32 26 L 56 2 L 204 2 L 228 26 L 244 26 A 14 14 0 0 1 258 40 L 258 304 A 14 14 0 0 1 244 318 L 16 318 A 14 14 0 0 1 2 304 L 2 40 A 14 14 0 0 1 16 26 Z');
  backdrop-filter: blur(10px);
  font-family: 'Rajdhani', sans-serif;
}

.neon-path {
  stroke: white;
  fill: none;
  stroke-width: 2.5px;
  stroke-linejoin: round;
  filter: drop-shadow(0 0 4px #b026ff) drop-shadow(0 0 8px #b026ff);
  transition:
    filter 0.3s ease,
    stroke 0.3s ease;
}

.neon-resizer {
  position: relative;
  width: 100%;
  height: 100%;
  padding: 34px 0.5rem 0.5rem 0.5rem;
  box-sizing: border-box;
}

.neon-title-wrapper {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 30;
  pointer-events: none;
  width: 100%;
  display: flex;
  justify-content: center;
}

.jackpot-badge {
  background-image: url('https://gameui.cashflowcasino.com/JLBase.png');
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

.jackpot-value {
  font-family: 'Honk', system-ui;
  font-size: clamp(1.55rem, calc(var(--container-width, 400px) * 0.069), 2.76rem);
  color: var(--jackpot-gold);
  line-height: 1;
}

.theme-hot .neon-container {
  background: linear-gradient(135deg, rgba(50, 0, 0, 0.9) 0%, rgba(150, 15, 0, 0.4) 50%, rgba(255, 60, 0, 0.1) 100%);
}

.theme-hot .neon-path {
  animation: hot-pulse-svg 1.2s infinite alternate;
}

.theme-cold .neon-container {
  background: linear-gradient(135deg, rgba(0, 15, 40, 0.9) 0%, rgba(0, 80, 150, 0.4) 50%, rgba(0, 255, 255, 0.1) 100%);
}

.theme-cold .neon-path {
  animation: cold-pulse-svg 1.5s infinite alternate;
}

@keyframes hot-pulse-svg {
  0% {
    filter: drop-shadow(0 0 5px #ff3300) drop-shadow(0 0 5px #ff3300);
    stroke: #ffd700;
  }

  100% {
    filter: drop-shadow(0 0 15px #ff0000) drop-shadow(0 0 20px #ff5500);
    stroke: #ffffff;
  }
}

@keyframes cold-pulse-svg {
  0% {
    filter: drop-shadow(0 0 5px #00aaff) drop-shadow(0 0 5px #00aaff);
    stroke: #aaddff;
  }

  100% {
    filter: drop-shadow(0 0 15px #00ffff) drop-shadow(0 0 20px #00ccff);
    stroke: #ffffff;
  }
}

.particles-wrapper,
.snow-wrapper,
.shine-wrapper {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 3;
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

  33% {
    transform: translate(calc(-20px + 40px * var(--drift)), -115px) scale(0.8);
  }

  66% {
    transform: translate(calc(20px - 40px * var(--drift)), -230px) scale(0.5);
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

  33% {
    transform: translate(calc(-25px + 50px * var(--drift)), 160px) scale(0.9);
  }

  66% {
    transform: translate(calc(25px - 50px * var(--drift)), 330px) scale(1.05);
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
  background: linear-gradient(to right, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.4) 50%, rgba(255, 255, 255, 0) 100%);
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

.neon-content {
  position: relative;
  z-index: 2;
  width: 100%;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 60px;
}

.casino-image-placeholder {
  width: 100%;
  height: 100%;
  min-height: 150px;
  background: #111;
  border: 1px dashed #444;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #444;
  border-radius: 8px;
}

.neon-footer-container {
  position: absolute;
  bottom: 1rem;
  left: 0.8rem;
  right: 0.8rem;
  height: 50px;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.5rem;
  z-index: 10;
}

.volatility-gauge-wrapper {
  width: 60px;
  flex-shrink: 0;
  pointer-events: none;
  filter: drop-shadow(0 0 3px rgba(0, 0, 0, 0.8));
  margin-bottom: -4px;
}

.gauge-svg {
  width: 100%;
  height: auto;
}

.needle {
  transform-origin: 100px 100px;
  transition: transform 2s cubic-bezier(0.25, 0.1, 0.25, 1);
}

.neon-footer {
  font-size: 1rem;
  font-weight: 900;
  letter-spacing: 1px;
  color: #fff;
  text-shadow: 0 0 8px #b026ff;
  white-space: nowrap;
}

.animate-aurora {
  animation: aurora 12s ease-in-out infinite alternate;
}

@keyframes aurora {
  0% {
    background-position: 0% 50%;
    transform: rotate(-5deg) scale(0.9);
  }

  25% {
    background-position: 50% 100%;
    transform: rotate(5deg) scale(1.1);
  }

  50% {
    background-position: 100% 50%;
    transform: rotate(-3deg) scale(0.95);
  }

  75% {
    background-position: 50% 0%;
    transform: rotate(3deg) scale(1.05);
  }

  100% {
    background-position: 0% 50%;
    transform: rotate(-5deg) scale(0.9);
  }
}
</style>

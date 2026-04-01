<script setup lang="ts">
import type { XpIncreaseType } from '@cashflow/api'
import { storeToRefs } from 'pinia'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useEventManager } from '@/composables/useEventManager'
import { useAuthStore } from '@/stores/auth.store'
import { useVipStore } from '@/stores/vip.store'
import SpriteAnimation from '../common/SpriteAnimation.vue'

interface Props {
  sparkle?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  sparkle: false
})

defineEmits<{
  click: []
}>()

const authStore = useAuthStore()
const vipStore = useVipStore()
const localSparkle = ref(props.sparkle)
const eventBus = useEventManager()
const { userWithRelations } = storeToRefs(authStore)
const { getVipInfo: vipInfo } = storeToRefs(vipStore)

const circleRef = ref<HTMLElement | null>(null)
const xpNeededForNextLevel = ref(0)
const currentXp = ref(0)
const avatarError = ref(false)

const showXpAnimation = ref(false)
const sparkleTimeout = ref<ReturnType<typeof setTimeout> | null>(null)
const isLevelUpAnimation = ref(false)
const levelStarImage = computed(() => (isLevelUpAnimation.value ? '/images/layout/levelup-star.webp' : '/images/avatars/level-star.avif'))
const COMPONENT_ID = 'PlayerAvatar'
const isWin = ref(false)

// Use store's progressPercent as primary source, with local fallback
const percentToNextLevel = computed(() => vipInfo.value?.progressPercent ?? 0)

const userWithRelationsname = computed(() => userWithRelations.value?.username || '')

const userWithRelationsImage = computed(() => {
  if (avatarError.value || !userWithRelations.value?.avatar) {
    return '/images/avatars/avatar-6.webp'
  }
  const avatar = userWithRelations.value.avatar
  return avatar
})

// --- SVG Progress Bar Calculations ---
const CIRCUMFERENCE = 2 * Math.PI * 44 // r=44
const ARC_RATIO = 260 / 360 // 260 degree arc (130deg start to 130deg end = 260deg total)
const ARC_LENGTH = CIRCUMFERENCE * ARC_RATIO

const circumference = computed(() => CIRCUMFERENCE)
const arcLength = computed(() => ARC_LENGTH)
const strokeDashoffset = computed(() => {
  const progress = percentToNextLevel.value / 100
  return ARC_LENGTH * (1 - progress)
})

// --- Sparkle Animation (template-based) ---
interface SparkleItem {
  id: number
  x: string
  y: string
  delay: number
  scale: number
  color: string
}

const sparkles = ref<SparkleItem[]>([])
let sparkleIdCounter = 0
let sparkleInterval: ReturnType<typeof setInterval> | null = null

const SPARKLE_COLORS = ['#ffd700', '#ffffff', '#00ff9d', '#b8860b']

const createSparkle = () => {
  const color = SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)]
  const sparkle: SparkleItem = {
    id: sparkleIdCounter++,
    x: `${Math.random() * 100}%`,
    y: `${Math.random() * 100}%`,
    delay: Math.random() * 0.3,
    scale: 0.3 + Math.random() * 0.7,
    color: color || '#ffd700'
  }
  sparkles.value.push(sparkle)
  setTimeout(() => {
    const idx = sparkles.value.findIndex(s => s.id === sparkle.id)
    if (idx !== -1) sparkles.value.splice(idx, 1)
  }, 800)
}

const triggerSparkles = (duration = 2000) => {
  if (sparkleInterval) clearInterval(sparkleInterval)
  sparkleInterval = setInterval(() => {
    createSparkle()
    if (Math.random() > 0.5) createSparkle()
  }, 100)
  setTimeout(() => {
    if (sparkleInterval) {
      clearInterval(sparkleInterval)
      sparkleInterval = null
    }
  }, duration)
}

// --- Floating Text ---
const createFloatingText = (amount: number) => {
  if (!circleRef.value) return
  const el = document.createElement('div')
  el.className = 'floating-text text-[#00ff9d] text-xl font-bold'
  el.innerText = `+${amount} XP`

  circleRef.value.appendChild(el)
  el.style.top = '50%'
  el.style.left = '50%'
  el.style.transform = 'translate(-50%, -50%)'

  setTimeout(() => el.remove(), 1000)
}

// --- Animation State ---
const isAnimating = computed(() => localSparkle.value || sparkleTimeout.value !== null)

function startSparkle(duration: number) {
  console.log('startSparkle')
  isWin.value = true
  if (sparkleTimeout.value) {
    clearTimeout(sparkleTimeout.value)
  }
  localSparkle.value = true

  triggerSparkles(duration)

  sparkleTimeout.value = setTimeout(() => {
    localSparkle.value = false
    sparkleTimeout.value = null
    isWin.value = false
  }, duration)
}

function pulseGlowEffect() {
  console.log('pulseGlowEffect')
  if (circleRef.value) {
    circleRef.value.classList.add('glow')
    startSparkle(1000)

    setTimeout(() => {
      circleRef.value?.classList.remove('glow')
    }, 2000)
  }
}

function handleAvatarError() {
  avatarError.value = true
}

watch(
  () => props.sparkle,
  (isSparkling) => {
    if (isSparkling) {
      startSparkle(3000)
    }
  }
)

watch(
  () => userWithRelations.value?.avatar,
  () => {
    avatarError.value = false
  }
)

watch(
  vipInfo,
  (newVipInfo, oldVipInfo) => {
    const oldXp = (oldVipInfo?.betExp ?? 0) + (oldVipInfo?.depositExp ?? 0)
    const newXp = (newVipInfo?.betExp ?? 0) + (newVipInfo?.depositExp ?? 0)
    currentXp.value = newXp
    if (newXp > oldXp) {
      pulseGlowEffect()
    }
  },
  { deep: true }
)

eventBus.on(
  'vipInfoChanged',
  (value: { key: any; oldValue: any; newValue: any }) => {
    const { key, oldValue, newValue } = value

    const result = vipStore.getPercentOfCurrentLevel()
    if (result) {
      xpNeededForNextLevel.value = result[2]
      currentXp.value = result[1]
    }
    if (key === 'xp' && newValue > oldValue) {
      pulseGlowEffect()
    }
  },
  COMPONENT_ID
)

onMounted(async () => {
  await Promise.all([vipStore.dispatchVipLevels(), vipStore.dispatchVipInfo()])

  const result = vipStore.getPercentOfCurrentLevel()
  if (result) {
    xpNeededForNextLevel.value = result[2]
    currentXp.value = result[1]
  } else {
    xpNeededForNextLevel.value = 10000
    currentXp.value = 0
  }

  eventBus.on(
    'xp:increase',
    (payload: XpIncreaseType) => {
      showXpAnimation.value = true

      console.log('[PlayerAvatar] XP increase received, percentToNextLevel:', payload.percentToNextLevel)

      if (payload.xpEarned) {
        createFloatingText(payload.xpEarned)
      }

      if (payload.levelUp) {
        isLevelUpAnimation.value = true
        setTimeout(() => {
          isLevelUpAnimation.value = false
        }, 5000)
      }

      const duration = Math.min(2000, (payload?.increasePercent || 0.1) * 20)
      startSparkle(duration)
    },
    COMPONENT_ID
  )
})

onUnmounted(() => {
  if (sparkleTimeout.value) {
    clearTimeout(sparkleTimeout.value)
  }
  if (sparkleInterval) {
    clearInterval(sparkleInterval)
  }
  eventBus.off('vipInfoChanged', async () => {})
  eventBus.off('xp:increase', async () => {})
})
</script>

<template>
  <div v-if="userWithRelations" class="player-avatar-root relative w-[70px] h-[70px] cursor-pointer" @click="$emit('click')">
    <!-- Level Up Text Animation -->
    <transition name="fade">
      <div v-if="isLevelUpAnimation" class="absolute -top-[20%] left-0 right-0 text-center z-50 pointer-events-none anim-level-up-text">
        <span
          class="text-transparent bg-clip-text bg-gradient-to-b from-yellow-100 via-yellow-400 to-yellow-600 font-black text-[12cqw] tracking-widest whitespace-nowrap level-up-text"
          style="filter: drop-shadow(0px 4px 8px rgba(0,0,0,0.8)) drop-shadow(0px 0px 20px rgba(250,204,21,0.8))"
        >
          LEVEL UP!
        </span>
      </div>
    </transition>

    <!-- Avatar Circle Container -->
    <div ref="circleRef" class="relative w-[85%] aspect-square mx-auto transition-transform duration-800" :class="{ 'anim-avatar': isLevelUpAnimation, glow: sparkle }">
      <!-- Sparkles -->
      <transition name="fade">
        <div v-if="isAnimating || isLevelUpAnimation" class="absolute inset-0 z-30 pointer-events-none">
          <svg v-for="sparkleItem in sparkles" :key="sparkleItem.id" class="absolute w-[15%] h-[15%] sparkle-el" :style="{ left: sparkleItem.x, top: sparkleItem.y, animationDelay: `${sparkleItem.delay}s`, '--sparkle-scale': sparkleItem.scale }" viewBox="0 0 21 21">
            <path d="M9.82531 0.843845C10.0553 0.215178 10.9446 0.215178 11.1746 0.843845L11.8618 2.72026C12.4006 4.19229 12.3916 6.39157 13.5 7.5C14.6084 8.60843 16.8077 8.59935 18.2797 9.13822L20.1561 9.82534C20.7858 10.0553 20.7858 10.9447 20.1561 11.1747L18.2797 11.8618C16.8077 12.4007 14.6084 12.3916 13.5 13.5C12.3916 14.6084 12.4006 16.8077 11.8618 18.2798L11.1746 20.1562C10.9446 20.7858 10.0553 20.7858 9.82531 20.1562L9.13819 18.2798C8.59932 16.8077 8.60843 14.6084 7.5 13.5C6.39157 12.3916 4.19225 12.4007 2.72023 11.8618L0.843814 11.1747C0.215148 10.9447 0.215148 10.0553 0.843814 9.82534L2.72023 9.13822C4.19225 8.59935 6.39157 8.60843 7.5 7.5C8.60843 6.39157 8.59932 4.19229 9.13819 2.72026L9.82531 0.843845Z" :fill="sparkleItem.color" />
          </svg>
        </div>
      </transition>

      <!-- SVG Progress Bar -->
      <svg class="absolute inset-0 w-full h-full drop-shadow-2xl overflow-visible" viewBox="0 0 100 100">
        <defs>
          <pattern id="bg-pattern" x="0" y="0" width="6" height="6" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.5" fill="#334155" opacity="0.6" />
          </pattern>
          <linearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fde047" />
            <stop offset="100%" stop-color="#eab308" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="42" fill="#1e293b" />
        <circle cx="50" cy="50" r="42" fill="url(#bg-pattern)" />
        <circle cx="50" cy="50" r="44" fill="none" stroke="#831843" stroke-width="8" stroke-linecap="butt" :stroke-dasharray="`${arcLength} ${circumference}`" transform="rotate(130 50 50)" />
        <circle cx="50" cy="50" r="44" fill="none" stroke="url(#progressGrad)" stroke-width="8" stroke-linecap="butt" :stroke-dasharray="`${arcLength} ${circumference}`" :stroke-dashoffset="strokeDashoffset" transform="rotate(130 50 50)" class="transition-all duration-700 ease-out" :class="{ 'anim-progress-glow-level': isLevelUpAnimation, 'anim-progress-glow': isAnimating && !isLevelUpAnimation }" />
      </svg>

      <!-- Avatar Image -->
      <div class="absolute inset-0 m-auto w-[82%] h-[82%] rounded-full overflow-hidden">
        <img :src="userWithRelationsImage" :alt="userWithRelationsname" class="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-300" @error="handleAvatarError" />
        <transition name="flash">
          <div v-if="isLevelUpAnimation" class="absolute inset-0 bg-white z-40 mix-blend-overlay anim-flash" />
        </transition>
      </div>

      <!-- Level Star -->
      <div class="absolute bottom-[10%] -left-[15%] w-[45%] aspect-square z-20 origin-center" :class="{ 'anim-star-level': isLevelUpAnimation, 'anim-star': isAnimating && !isLevelUpAnimation }">
        <img :src="levelStarImage" alt="Level Star" class="w-full h-full object-contain drop-shadow-xl" referrerpolicy="no-referrer" />
        <div class="absolute inset-0 flex items-center justify-center pr-[5%] text-[#5a3814] font-black text-[14cqw] mt-[5%] drop-shadow-md level-number">
          {{ vipInfo?.level ?? 0 }}
        </div>
      </div>

      <!-- Sprite Animation Canvas (XP burst) -->
      <SpriteAnimation
        v-if="showXpAnimation"
        animation-name="avatar-xp"
        spritesheet-url="/images/layout/avatar_xp.webp"
        sprite-data-url="/images/layout/avatar_xp.json"
        :fps="24"
        :loop="false"
        :autoplay="true"
        :width="90"
        :height="70"
        class="absolute -inset-4 z-[999998] mix-blend-screen pointer-events-none"
        @completed="showXpAnimation = false"
      />
    </div>

    <!-- Player Name Box -->
    <div class="relative z-10 -mt-[12%] p-[2px] rounded-xl bg-gradient-to-b from-yellow-300 via-yellow-500 to-yellow-700 shadow-xl w-[85%] mx-auto">
      <div class="name-box-inner bg-gradient-to-b from-white via-slate-50 to-slate-200 rounded-[10px] px-[5%] py-[1%] text-center shadow-[inset_0_1px_4px_rgba(255,255,255,0.8)]">
        <span class="player-name text-[#1e3a8a] font-bold text-[8cqw] leading-none tracking-wider drop-shadow-sm block truncate">
          {{ userWithRelationsname }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@700;900&display=swap');

/* --- Transitions --- */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.flash-enter-active {
  animation: flash-anim 0.8s ease-in-out forwards;
}
.flash-leave-active {
  opacity: 0;
}

/* --- Sparkle Animation --- */
@keyframes sparkle-anim {
  0% {
    opacity: 0;
    transform: scale(0) rotate(75deg);
  }
  50% {
    opacity: 1;
    transform: scale(var(--sparkle-scale, 1)) rotate(120deg);
  }
  100% {
    opacity: 0;
    transform: scale(0) rotate(150deg);
  }
}
.sparkle-el {
  animation: sparkle-anim 0.6s infinite;
}

/* --- Level Up Text --- */
@keyframes level-up-enter {
  0% {
    opacity: 0;
    transform: translateY(0) scale(0.5);
  }
  20% {
    opacity: 1;
    transform: translateY(-50%) scale(1.2);
  }
  80% {
    opacity: 1;
    transform: translateY(-50%) scale(1.2);
  }
  100% {
    opacity: 0;
    transform: translateY(-80%) scale(1);
  }
}
.anim-level-up-text {
  animation: level-up-enter 1.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
}
.level-up-text {
  font-family: 'Cinzel', serif;
}

/* --- Avatar Pulse --- */
@keyframes avatar-pulse {
  0% {
    transform: scale(1) rotate(0deg);
  }
  25% {
    transform: scale(1.15) rotate(-5deg);
  }
  50% {
    transform: scale(1.15) rotate(5deg);
  }
  75% {
    transform: scale(1.15) rotate(-5deg);
  }
  100% {
    transform: scale(1) rotate(0deg);
  }
}
.anim-avatar {
  animation: avatar-pulse 0.8s ease-in-out;
}

/* --- Flash Overlay --- */
@keyframes flash-anim {
  0% {
    opacity: 0;
  }
  20% {
    opacity: 1;
  }
  100% {
    opacity: 0;
  }
}

/* --- Progress Glow (Level Up) --- */
@keyframes progress-glow-level {
  0%,
  100% {
    filter: drop-shadow(0 0 0px rgba(253, 224, 71, 0));
  }
  50% {
    filter: drop-shadow(0 0 20px rgba(253, 224, 71, 1));
  }
}
.anim-progress-glow-level {
  animation: progress-glow-level 1s 2;
}

/* --- Progress Glow (Normal) --- */
@keyframes progress-glow {
  0%,
  100% {
    filter: drop-shadow(0 0 0px rgba(253, 224, 71, 0));
  }
  50% {
    filter: drop-shadow(0 0 4px rgba(253, 224, 71, 0.9));
  }
}
.anim-progress-glow {
  animation: progress-glow 0.5s 2;
}

/* --- Star Level Up --- */
@keyframes star-level {
  0% {
    transform: scale(1) rotate(0deg);
    filter: brightness(1);
  }
  40% {
    transform: scale(1.8) rotate(360deg);
    filter: brightness(1.5);
  }
  70% {
    transform: scale(1.2) rotate(360deg);
    filter: brightness(1.5);
  }
  100% {
    transform: scale(1) rotate(360deg);
    filter: brightness(1);
  }
}
.anim-star-level {
  animation: star-level 1.5s ease-in-out forwards;
}

/* --- Star Normal --- */
@keyframes star-anim {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.15);
  }
}
.anim-star {
  animation: star-anim 0.5s 2;
}

/* --- Glow (legacy pulse) --- */
.glow {
  animation: pulse-glow 2s linear;
}

@keyframes pulse-glow {
  0%,
  100% {
    filter: drop-shadow(10px 10px 15px #c22998);
  }
  50% {
    filter: drop-shadow(10px 10px 20px #8b5df4);
  }
}

/* --- Floating Text (injected by JS) --- */
:deep(.floating-text) {
  position: absolute;
  animation: floatUp 1s ease-out forwards;
  pointer-events: none;
  font-weight: bold;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
  z-index: 60;
  width: max-content;
}

@keyframes floatUp {
  0% {
    transform: translate(-50%, -50%) scale(1);
    opacity: 1;
  }
  100% {
    transform: translate(-50%, -150%) scale(1.2);
    opacity: 0;
  }
}

/* --- Typography --- */
.level-number {
  font-family: 'Cinzel', serif;
}
.player-name {
  font-family: 'Cinzel', serif;
}
</style>

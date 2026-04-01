<script setup lang="ts">
import type { PropType } from 'vue'
import { getDeveloperFromName } from '@/utils/name-developer'
import UiMapper from './UiMapper.vue'

interface UniversalLaunchOptions {
  gameName: string
  accessToken: string
  gameUrl: string
  version?: string
  isPortrait: boolean
}

const props = defineProps({
  options: {
    type: Object as PropType<UniversalLaunchOptions>,
    required: true
  },
  version: {
    type: String
  }
})

const { isMobile } = useMonitor()
const eventManager = useEventManager()

const gameIframe = ref<HTMLIFrameElement | null>(null)
const isLoading = ref(true)
const isIframeLoaded = ref(false)
const loadError = ref(false)
const gameUrl = props.options.gameUrl
const loadErrorMessage = ref('')
const developer = ref(getDeveloperFromName(props.options.gameName))
// Event handlers
function onIframeLoad(): void {
  console.log('[GameLoader] Iframe loaded for ', props.options.gameName)

  try {
    const iframe = gameIframe.value
    if (iframe) {
      const doc = iframe.contentDocument || iframe.contentWindow?.document
      if (doc) {
        const script = doc.createElement('script')
        script.src = `/${developer.value}/patch.js`
        script.type = 'text/javascript'

        const target = doc.head || doc.documentElement
        if (target) {
          target.prepend(script)
          console.log(`[${developer.value}GameLoader] Successfully injected patch script and console proxy`)
        } else {
          console.log(`[${developer.value}GameLoader] Failed to inject patch script (CORS)`)
        }
      } else {
        console.log(`[${developer.value}GameLoader] Failed to inject patch script (CORS)`)
      }
    } else {
      console.log('[HacksawGameLoader] Failed to inject patch script (CORS)')
    }
  } catch (e) {
    console.warn('[HacksawGameLoader] Failed to inject patch script (CORS):', e)
  }

  isIframeLoaded.value = true
  isLoading.value = false
}

function onIframeError(event: Event): void {
  console.error('[HacksawGameLoader] Iframe error:', event)
  handleLoadError('Failed to load game iframe')
}

function handleLoadError(message: string): void {
  isLoading.value = false
  loadError.value = true
  loadErrorMessage.value = message
  console.log(message)
  //   emit('error', new Error(message))
}

function retryLoad(): void {
  isLoading.value = true
  loadError.value = false
  loadErrorMessage.value = ''
  // Force iframe reload by clearing and resetting src
  if (gameIframe.value && gameUrl) {
    gameIframe.value.src = ''
    setTimeout(() => {
      if (gameIframe.value) {
        gameIframe.value.src = gameUrl
      }
    }, 100)
  }
}

function handleMessage(event: MessageEvent): void {
  if (!event.data) return

  // Handle iframe console proxy
  if (event.data.type === 'iframe_console') {
    const { level, args } = event.data
    const logMethod = console[level as keyof Console] as (...data: unknown[]) => void
    if (typeof logMethod === 'function') {
      logMethod(`[UniversalLoader-${developer.value}] iframe ${level}:`, ...args)
    }
    return
  }

  // Handle Red Tiger bridge messages (forwarded from patch.js)
  // Red Tiger games send {source: 'cjsd-debug', type: 'user_interaction', ...} via postMessage
  if (event.data.source === 'cjsd-debug' || event.data.type === 'bridge') {
    // Silently handle - these are normal game bridge messages
    return
  }

  // Handle any message with type containing 'interaction' or 'BaseAdapter'
  if (event.data.type && (event.data.type.includes('user_interaction') || event.data.type.includes('BaseAdapter'))) {
    return
  }

  // Handle balance updates from various providers
  if (event.data.type === 'BALANCE_UPDATE') {
    console.log(`[UniversalLoader-${developer.value}] balance update`, event.data)
    eventManager.emit('nolimit.spinCompleted', {})
    return
  }

  // Handle Red Tiger specific messages
  if (event.data.action === 'gameReady' || event.data.type === 'gameReady') {
    console.log(`[UniversalLoader-${developer.value}] game ready`)
    return
  }

  // Log unhandled messages at debug level
  if (event.data.type || event.data.action) {
    console.debug(`[UniversalLoader-${developer.value}] unhandled message:`, event.data)
  }
}

onMounted(() => {
  window.addEventListener('message', handleMessage)

  // Prevent touch scrolling on mobile - scoped to overlay elements only, not the game iframe
  if (isMobile.value) {
    const preventScrollOnOverlay = (e: TouchEvent) => {
      // Only prevent if touch is NOT on the game iframe
      const target = e.target as HTMLElement
      const gameIframeEl = gameIframe.value
      if (gameIframeEl && target !== gameIframeEl && !gameIframeEl.contains(target)) {
        // Touch is on an overlay element - prevent scroll
        // But don't prevent if it's on the iframe itself (game needs touch events)
        const isOnGameLoader = target.closest('.game-loader') && !target.closest('.loading-overlay, .error-overlay, .bottombar-overlay')
        if (!isOnGameLoader) {
          e.preventDefault()
        }
      }
    }
    document.addEventListener('touchmove', preventScrollOnOverlay, { passive: false })
    document.body.style.overflow = 'hidden'
    document.body.style.position = 'fixed'
    document.body.style.width = '100%'
    document.body.style.height = '100%'
    document.documentElement.style.overflow = 'hidden'

    // Store cleanup function
    ;(window as Record<string, unknown>).__gameCleanup = () => {
      document.removeEventListener('touchmove', preventScrollOnOverlay)
    }
  }
})

onUnmounted(() => {
  window.removeEventListener('message', handleMessage)
  // Restore body scrolling
  if (isMobile.value) {
    const cleanup = (window as Record<string, unknown>).__gameCleanup as (() => void) | undefined
    if (cleanup) cleanup()
    document.body.style.overflow = ''
    document.body.style.position = ''
    document.body.style.width = ''
    document.body.style.height = ''
    document.documentElement.style.overflow = ''
  }
})
</script>
<template>
  <div
    class="game-loader"
    :style="
      isMobile
        ? {
            position: 'fixed',
            top: '0',
            left: '0',
            width: '100vw',
            height: '100dvh',
            zIndex: '99999',
            overflow: 'hidden',
            background: '#000'
          }
        : {}
    "
  >
    <!-- Loading Overlay -->
    <div v-if="isLoading" class="loading-overlay">
      <div class="loading-content">
        <div class="spinner" />
        <p class="loading-text">Loading {{ options?.gameName }}...</p>
      </div>
    </div>

    <!-- Error Overlay -->
    <div v-if="loadError" class="error-overlay">
      <div class="error-content">
        <h3 class="error-title">Failed to load game</h3>
        <p class="error-message">{{ loadErrorMessage }}</p>
        <button class="retry-button" @click="retryLoad">Retry</button>
      </div>
    </div>

    <iframe
      v-show="!loadError && gameUrl"
      ref="gameIframe"
      :src="gameUrl"
      class="game-iframe"
      :style="isMobile ? { width: '100%', height: 'calc(100dvh - 32px)', border: 'none', top: '32px', position: 'absolute' } : {}"
      frameborder="0"
      scrolling="no"
      allow="fullscreen accelerometer"
      allowfullscreen
      @load="onIframeLoad"
      @error="onIframeError"
    />
    <GameBar class="topbar-overlay" :portrait="options.isPortrait" />
    <!-- <BottomBarGame v-if="isMobile && developer === 'hacksaw'" class="bottombar-overlay" bet="0" win="0" height="40px" :show-content="false" /> -->
  </div>
</template>

<style scoped>
.game-loader {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

/* Mobile game loader - fixed fullscreen */
.mobile-game-loader {
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  width: 100vw !important;
  height: 100dvh !important;
  z-index: 89 !important;
  overflow: hidden;
  background: #000;
}

.topbar-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  z-index: 1000;
}

.bottombar-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  z-index: 100;
}

.loading-overlay,
.error-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #000;
  z-index: 10;
}

.loading-content,
.error-content {
  text-align: center;
  padding: 2rem;
}

.spinner {
  width: 48px;
  height: 48px;
  border: 4px solid #333;
  border-top-color: #a855f7;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.loading-text {
  color: #fff;
  font-size: 1.125rem;
  margin: 0;
}

.error-title {
  color: #ef4444;
  font-size: 1.25rem;
  font-weight: 600;
  margin: 0 0 0.5rem;
}

.error-message {
  color: #9ca3af;
  font-size: 0.875rem;
  margin: 0 0 1.5rem;
}

.retry-button {
  background-color: #a855f7;
  color: #fff;
  font-weight: 600;
  padding: 0.5rem 1.5rem;
  border-radius: 0.375rem;
  border: none;
  cursor: pointer;
  transition: background-color 0.2s;
}

.retry-button:hover {
  background-color: #9333ea;
}

.available-games {
  margin: 1rem 0;
}

.available-games p {
  color: #9ca3af;
  font-size: 0.875rem;
  margin: 0 0 0.5rem;
}

.games-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  justify-content: center;
  max-width: 600px;
  max-height: 200px;
  overflow-y: auto;
}

.game-tag {
  background-color: #1f2937;
  color: #d1d5db;
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
  font-size: 0.75rem;
}

.game-iframe {
  position: absolute;
  width: 100%;
  height: calc(100% - 35px);
  min-height: 0;
  border: none;
  overflow: hidden;
  top: 35px;
  left: 0;
  z-index: 999;
  touch-action: manipulation;
  -webkit-overflow-scrolling: touch;
}

/* Mobile-specific iframe sizing */
@media (max-width: 768px) {
  .game-loader {
    position: fixed;
    inset: 0;
    width: 100vw;
    height: 100vh;
    height: 100dvh;
  }

  .game-iframe {
    position: absolute;
    width: 100%;
    height: calc(100dvh - 35px);
    top: 35px;
    min-height: 0;
    touch-action: manipulation;
  }
}
</style>

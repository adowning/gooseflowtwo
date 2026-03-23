<script setup lang="ts">
import type { PropType } from "vue";
import { getDeveloperFromName } from "@/utils/name-developer";
import UiMapper from "./UiMapper.vue";

interface UniversalLaunchOptions {
  gameName: string;
  accessToken: string;
  gameUrl: string;
  version?: string;
  isPortrait: boolean;
}

const props = defineProps({
  options: {
    type: Object as PropType<UniversalLaunchOptions>,
    required: true,
  },
  version: {
    type: String,
  },
});

const { isMobile } = useMonitor();
const eventManager = useEventManager();

const gameIframe = ref<HTMLIFrameElement | null>(null);
const isLoading = ref(true);
const isIframeLoaded = ref(false);
const loadError = ref(false);
const gameUrl = props.options.gameUrl;
const loadErrorMessage = ref("");
const developer = ref(getDeveloperFromName(props.options.gameName));
// Event handlers
function onIframeLoad(): void {
  console.log("[GameLoader] Iframe loaded for ", props.options.gameName);

  try {
    const iframe = gameIframe.value;
    if (iframe) {
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (doc) {
        const script = doc.createElement("script");
        script.src = `/${developer.value}/patch.js`;
        script.type = "text/javascript";

        const target = doc.head || doc.documentElement;
        if (target) {
          target.prepend(script);
          console.log(
            `[${developer.value}GameLoader] Successfully injected patch script and console proxy`,
          );
        } else {
          console.log(`[${developer.value}GameLoader] Failed to inject patch script (CORS)`);
        }
      } else {
        console.log(`[${developer.value}GameLoader] Failed to inject patch script (CORS)`);
      }
    } else {
      console.log("[HacksawGameLoader] Failed to inject patch script (CORS)");
    }
  } catch (e) {
    console.warn("[HacksawGameLoader] Failed to inject patch script (CORS):", e);
  }

  isIframeLoaded.value = true;
  isLoading.value = false;
}

function onIframeError(event: Event): void {
  console.error("[HacksawGameLoader] Iframe error:", event);
  handleLoadError("Failed to load game iframe");
}

function handleLoadError(message: string): void {
  isLoading.value = false;
  loadError.value = true;
  loadErrorMessage.value = message;
  console.log(message);
  //   emit('error', new Error(message))
}

function retryLoad(): void {
  isLoading.value = true;
  loadError.value = false;
  loadErrorMessage.value = "";
  // Force iframe reload by clearing and resetting src
  if (gameIframe.value && gameUrl) {
    gameIframe.value.src = "";
    setTimeout(() => {
      if (gameIframe.value) {
        gameIframe.value.src = gameUrl;
      }
    }, 100);
  }
}

function handleMessage(event: MessageEvent): void {
  if (event.data && event.data.type === "iframe_console") {
    const { level, args } = event.data;
    const logMethod = console[level as keyof Console] as (...data: any[]) => void;
    if (typeof logMethod === "function") {
      logMethod(`[UniversalLoader-${developer}] iframe ${level}:`, ...args);
    }
    return;
  }
  if (event.data && event.data.type === "BALANCE_UPDATE") {
    console.log(`[UniversalLoader-${developer}] msg`, event.data);
    eventManager.emit("nolimit.spinCompleted", {});
  }
}

onMounted(() => {
  window.addEventListener("message", handleMessage);
  const script = document.createElement("script");
  script.src = "/hacksawPatch.js";
  script.onload = () => {
    // The script is loaded, and any global variables/functions should now be available (e.g., window.externalFunction)
    console.log("External script loaded");
  };
  document.head.appendChild(script);
});

onUnmounted(() => {
  window.removeEventListener("message", handleMessage);
});
</script>
<template>
  <div class="hacksaw-game-loader">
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

    <!-- <div class="flex min-h-[40px] w-full" /> -->
    <iframe
      v-show="!loadError && gameUrl"
      ref="gameIframe"
      :src="gameUrl"
      class="game-iframe"
      frameborder="0"
      scrolling="no"
      allow="fullscreen accelerometer"
      allowfullscreen
      sandbox="allow-scripts allow-same-origin  allow-forms"
      :style="!isMobile ? 'max-height: 900px' : ''"
      @load="onIframeLoad"
      @error="onIframeError"
    />
    <GameBar class="topbar-overlay" :portrait="options.isPortrait" />
    <BottomBarGame
      v-if="isMobile && developer === 'hacksaw'"
      class="bottombar-overlay"
      bet="0"
      win="0"
      height="40px"
      :show-content="false"
    />
    <UiMapper />
  </div>
</template>

<style scoped>
.hacksaw-game-loader {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.topbar-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  z-index: 100;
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
  width: 100%;
  /* padding-top: 18px; */
  /* max-width: 516px; */
  /* max-height: 870px; */
  height: calc(100% - 0px);
  border: none;
  /* position: absolute; */
  overflow: hidden;
  /* margin-top: -12px; */
  top: 0;
  left: 0;
  z-index: 1;
}
</style>

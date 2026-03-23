<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import { useMonitor } from "@/composables/useMonitor";
import { useGameStore } from "@/stores/game.store";

// Props
// We expect the parent (GameLoader) to pass these, or we grab from store
const props = defineProps<{
  gameName: string;
  token: string;
  gameUrl: string;
}>();

const gameStore = useGameStore();
const router = useRouter();
const { isMobile } = useMonitor();
const hasActiveSession = ref(false);

// Orientation detection for mobile
const isPortrait = ref(false);
const checkOrientation = () => {
  isPortrait.value = window.matchMedia("(orientation: portrait)").matches;
};

onMounted(() => {
  checkOrientation();
  window.addEventListener("resize", checkOrientation);
});

onUnmounted(() => {
  window.removeEventListener("resize", checkOrientation);
});

const showRotateWarning = computed(() => isMobile.value && isPortrait.value);
async function goHome() {
  console.log("goHome");
  await gameStore.dispatchGameLeave();
  hasActiveSession.value = false;
  await router.push("/home");
}

// Computed URL
const gameUrl = props.gameUrl;

onMounted(() => {
  window.addEventListener("message", handleMessage);
});

onUnmounted(() => {
  window.removeEventListener("message", handleMessage);
});

const emit = defineEmits(["load"]);

function onIframeLoad() {
  console.log("[NetgameGameLoader] Iframe loaded");
  emit("load");
}
const afterLoad = ref(false);
function handleMessage(event: MessageEvent) {
  if (!event.data) return;
  console.log("[NetgameGameLoader] Received message:", event.data.type);
  if (event.data.type === "GAME_READY") {
    console.log("game ready ");
    afterLoad.value = true;
  }
}
</script>

<template>
  <div class="netgame-game-loader">
    <div v-if="!gameUrl" class="error-state">Loading config...</div>

    <!-- Portrait Mode Warning for Mobile -->
    <div v-else-if="showRotateWarning" class="portrait-warning">
      <svg
        class="rotate-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path
          d="M16 3h3v3h-3zM8 3h3v3H8zM5 3h3v3H5zM19 6h-3v12h3V6zM8 6h3v12H8V6zM5 6h3v12H5V6zM16 18h3v3h-3zM8 18h3v3H8zM5 18h3v3H5z"
        />
      </svg>
      <h2 class="warning-title">Please Rotate Your Device</h2>
      <p class="warning-text">This game is designed for landscape orientation.</p>
    </div>

    <!-- The Launcher Iframe -->
    <iframe
      v-else
      :src="gameUrl"
      class="game-iframe"
      frameborder="0"
      allow="autoplay"
      @load="onIframeLoad"
    />

    <!-- Top-right Home Button -->
    <div class="topbar-overlay" @click="goHome">
      <img src="/images/layout/home.webp" alt="Home" class="w-full h-full object-contain" />
    </div>

    <!-- Bottom-right Controls -->
    <div class="bottombar-overlay">
      <!-- Settings Button -->
      <div class="control-button">
        <img
          src="/images/layout/settings.avif"
          alt="Settings"
          class="w-full h-full object-contain"
        />
      </div>

      <!-- Home Button -->
      <div class="control-button" @click="goHome">
        <img src="/images/layout/home.webp" alt="Home" class="w-full h-full object-contain" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.netgame-game-loader {
  position: relative;
  width: 100%;
  height: 100%;
  background: #000;
  display: flex;
  justify-content: center;
  align-items: center;
}

.topbar-overlay {
  position: absolute;
  top: 1rem;
  right: 1rem;
  width: 3rem;
  height: 3rem;
  cursor: pointer;
  z-index: 100;
}

.bottombar-overlay {
  position: absolute;
  bottom: 1rem;
  right: 1rem;
  display: flex;
  flex-direction: row;
  gap: 0.5rem;
  z-index: 100;
}

.control-button {
  width: 3rem;
  height: 3rem;
  cursor: pointer;
}

.game-iframe {
  width: 100%;
  height: 100%;
  border: none;
}

.mobile-frame {
  width: 100%;
  height: 100%;
}

.error-state {
  color: #ef4444;
  padding: 2rem;
  text-align: center;
}

/* Portrait Mode Warning */
.portrait-warning {
  position: fixed;
  inset: 0;
  background: #0f172a;
  z-index: 100;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 2rem;
}

.rotate-icon {
  width: 64px;
  height: 64px;
  color: #3b82f6;
  margin-bottom: 1rem;
  animation: bounce 2s infinite;
}

.warning-title {
  font-size: 1.5rem;
  font-weight: 600;
  color: #f8fafc;
  margin-bottom: 0.5rem;
}

.warning-text {
  color: #94a3b8;
  font-size: 1rem;
}

@keyframes bounce {
  0%,
  100% {
    transform: rotate(0deg);
  }
  50% {
    transform: rotate(90deg);
  }
}
</style>

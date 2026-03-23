<script setup lang="ts">
import { computed, onMounted, onUnmounted } from "vue";
import { useMonitor } from "@/composables/useMonitor";
import { useGameStore } from "@/stores/game.store";

// Props
// We expect the parent (GameLoader) to pass these, or we grab from store
const props = defineProps<{
  gameName: string;
  token: string;
  gameUrl: string;
  version: string;
}>();

const gameStore = useGameStore();
const { isMobile } = useMonitor();

// Computed URL
const gameUrl = computed(() => {
  // Current active session should have the data
  const session = gameStore.gameSession;

  // Fallback or validation
  // Check session.version (attached manually by API) OR session.game.version (if relation loaded)
  // const version = (session as any)?.version || session?.game?.version
  const version = props.version;
  if (!version || version === "") {
    console.error("Missing game version in session", session);
    return null; // Or show error
  }

  const params = new URLSearchParams({
    clientToken: props.token,
    game: props.gameName.replace("NLC", ""), // Remove NLC suffix if present for the R2 path
    version: props.version,
    apiUrl: `wss://api.cashflowcasino.com/ws/nolimit:${props.gameName}`,
  });

  return `/nolimit/index.html?${params.toString()}`;
});

onMounted(() => {
  window.addEventListener("message", handleMessage);
});

onUnmounted(() => {
  window.removeEventListener("message", handleMessage);
});

const emit = defineEmits(["load"]);

function onIframeLoad() {
  console.log("[NolimitGameLoader] Iframe loaded");
  emit("load");
}
const afterLoad = ref(false);
function handleMessage(event: MessageEvent) {
  if (!event.data) return;
  console.log("[NolimitGameLoader] Received message:", event.data.type);
  if (event.data.type === "GAME_READY") {
    console.log("game ready ");
    afterLoad.value = true;
  }
}
const bet = ref<string>("0");
const win = ref<string>("0");
</script>

<template>
  <div class="nolimit-game-loader">
    <div v-if="!gameUrl" class="error-state">Loading config...</div>

    <!-- The Launcher Iframe -->
    <iframe
      v-else
      :src="gameUrl"
      :class="['game-iframe', isMobile ? 'mobile-frame' : 'desktop-frame']"
      frameborder="0"
      allow="autoplay"
      @load="onIframeLoad"
    />
  </div>
  <GameBar class="topbar-overlay" />
  <BottomBarGame
    v-if="afterLoad"
    class="bottombar-overlay"
    :bet="bet"
    :win="win"
    height="10px"
    :show-content="false"
  />
</template>

<style scoped>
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
.nolimit-game-loader {
  width: 100%;
  height: 100%;
  background: #000;
  display: flex;
  justify-content: center;
  align-items: center;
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
</style>

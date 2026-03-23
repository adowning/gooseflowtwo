<script setup lang="ts">
/**
 * Hacksaw Game Loader Component
 *
 * Replaces the server-side /hacksaw/index.html loader by directly constructing
 * R2 bucket URLs and handling game integration via postMessage.
 */
import { computed, onMounted, ref, watch } from "vue";
import BottomBarGame from "../BottomBarGame.vue";
import GameBar from "../GameBar.vue";
import { useHacksawBridge } from "./composables/useHacksawBridge";
import gameNumbers from "./config/game-numbers.json";
import type {
  HacksawEventPayload,
  HacksawEventType,
  HacksawGameLoaderProps,
  HacksawGameNumbers,
} from "./types/hacksaw";

const typedGameNumbers = gameNumbers as HacksawGameNumbers;

const { isMobile } = useMonitor();
// Props
const props = withDefaults(defineProps<HacksawGameLoaderProps>(), {
  lobbyUrl: () => "/",
  currency: "USD",
  language: "en",
  channel: "mobile",
  mode: "real",
  rgsApiBase: "https://rgs-demo.hacksawgaming.com/api",
});
const bet = ref<string>("0");
const win = ref<string>("0");
// Emits
const emit = defineEmits<{
  load: [];
  error: [error: Error];
  ready: [];
  "balance-update": [balance: number];
  "bet-placed": [amount: number];
  win: [amount: number];
  "round-started": [];
  "round-ended": [data: { winAmount: number }];
  "cashier-navigation": [reason: string];
  "lobby-navigation": [];
  "history-navigation": [reason: string];
  "game-enabled": [];
  "game-disabled": [];
  "sound-toggle": [soundOn: boolean];
  "user-interacted": [];
  "preloader-progress": [progress: number];
}>();

// State
const gameIframe = ref<HTMLIFrameElement | null>(null);
const isLoading = ref(true);
const isIframeLoaded = ref(false);
const isGameReady = ref(false);
const loadError = ref(false);
const loadErrorMessage = ref("");
const retryCount = ref(0);
const maxRetries = 3;

// Get game configuration
const gameConfig = computed(() => {
  const config = typedGameNumbers.hacksaw[props.gameName];
  if (!config) {
    console.error(`[HacksawGameLoader] Game not found: ${props.gameName}`);
    return null;
  }
  return config;
});

// Build the game URL
// const gameUrl = computed(() => {
//   if (!gameConfig.value) {
//     return null;
//   }

//   try {
//     return buildHacksawGameUrl(gameConfig.value, {
//       token: props.token,
//       lobbyUrl: props.lobbyUrl,
//       currency: props.currency,
//       language: props.language,
//       channel: props.channel,
//       mode: props.mode,
//       rgsApiBase: props.rgsApiBase,
//     });
//   } catch (error) {
//     console.error("[HacksawGameLoader] Error building game URL:", error);
//     return null;
//   }
// });
const gameUrl = props.gameUrl;

if (!gameUrl) throw new Error("no game url provided");

// Available games for error display
const availableGames = computed(() => Object.keys(typedGameNumbers.hacksaw));

// Handle bridge events
function handleBridgeEvent<T extends HacksawEventType>(
  eventType: T,
  eventData?: HacksawEventPayload[T],
): void {
  console.log(`[HacksawGameLoader] Event: ${eventType}`, eventData);

  // Update lastGameEvent for E2E testing
  if (typeof window !== "undefined") {
    (window as any).__VUE_APP_STATE__ = {
      ...(window as any).__VUE_APP_STATE__,
      lastGameEvent: eventType,
    };
  }

  switch (eventType) {
    case "onIntegrateReady":
      emit("ready");
      break;

    case "onGameLoaded":
      isGameReady.value = true;
      isLoading.value = false;
      emit("load");
      break;

    case "onRoundStarted":
      emit("round-started");
      if (eventData && typeof eventData === "object" && "betAmount" in eventData) {
        const betAmount = parseFloat((eventData as Record<string, string>).betAmount || "0");
        emit("bet-placed", betAmount);
      }
      break;

    case "onRoundEnded":
      if (eventData && typeof eventData === "object" && "winAmount" in eventData) {
        const winAmount = parseFloat((eventData as Record<string, string>).winAmount || "0");
        emit("round-ended", { winAmount });
        if (winAmount > 0) {
          emit("win", winAmount);
        }
      } else {
        emit("round-ended", { winAmount: 0 });
      }
      break;

    case "onBalanceUpdated":
      if (eventData && typeof eventData === "object" && "amount" in eventData) {
        const balance = parseFloat((eventData as Record<string, string>).amount || "0");
        emit("balance-update", balance);
      }
      break;

    case "onUpdateBetAmount":
      // Bet amount changed in UI
      break;

    case "onBetAccepted":
      // Bet was accepted by server
      break;

    case "onBetDeclined":
      // Bet was declined - usually insufficient funds
      if (eventData && typeof eventData === "object") {
        const statusCode = (eventData as Record<string, number>).statusCode;
        const statusMessage = (eventData as Record<string, string>).statusMessage;
        console.warn("[HacksawGameLoader] Bet declined:", statusCode, statusMessage);
      }
      break;

    case "onCashierNavigation":
      if (eventData && typeof eventData === "object" && "reason" in eventData) {
        emit("cashier-navigation", (eventData as { reason: string }).reason);
      } else {
        emit("cashier-navigation", "InsufficientFunds");
      }
      break;

    case "onLobbyNavigation":
      emit("lobby-navigation");
      break;

    case "onHistoryNavigation":
      if (eventData && typeof eventData === "object" && "reason" in eventData) {
        emit("history-navigation", (eventData as { reason: string }).reason);
      }
      break;

    case "onGameEnabled":
      emit("game-enabled");
      break;

    case "onGameDisabled":
      emit("game-disabled");
      break;

    case "onSoundToggle":
      if (eventData && typeof eventData === "object" && "soundOn" in eventData) {
        emit("sound-toggle", (eventData as { soundOn: boolean }).soundOn);
      }
      break;

    case "onUserInteracted":
      emit("user-interacted");
      break;

    case "onPreloaderProgress":
      if (eventData && typeof eventData === "object" && "progress" in eventData) {
        emit("preloader-progress", (eventData as { progress: number }).progress);
      }
      break;

    case "onFeatureRoundStarted":
    case "onFeatureRoundCompleted":
    case "onBonusFeatureWon":
    case "onBonusFeatureComplete":
      // Bonus feature events - can be used for tracking/analytics
      console.log("[HacksawGameLoader] Bonus event:", eventType, eventData);
      break;

    case "onDialogShown":
    case "onDialogClosed":
      // Dialog state changes
      break;

    case "onNextEvent":
      // Next event data
      break;

    case "onGameStarted":
      // Game started (first spin)
      break;

    case "onIntegrateInitData":
      // Initial game data received
      break;
  }
}

// Initialize bridge
const { state, commands } = useHacksawBridge(gameIframe, {
  onEvent: handleBridgeEvent,
});

// Event handlers
function onIframeLoad(): void {
  console.log("[HacksawGameLoader] Iframe loaded");

  try {
    const iframe = gameIframe.value;
    if (iframe) {
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (doc) {
        // const script = doc.createElement('script')
        // script.src = '/hacksawPatch.js'
        // script.type = 'text/javascript'
        // const target = doc.head || doc.documentElement
        // if (target) {
        //   target.prepend(script)
        //   console.log('[HacksawGameLoader] Successfully injected /hacksawPatch.js')
        // }
        // console.log('[HacksawGameLoader] Failed to inject patch script (CORS)')
      }
      console.log("[HacksawGameLoader] Failed to inject patch script (CORS)");
    }
    console.log("[HacksawGameLoader] Failed to inject patch script (CORS)");
  } catch (e) {
    console.warn("[HacksawGameLoader] Failed to inject patch script (CORS):", e);
  }

  isIframeLoaded.value = true;
  // Hide loading overlay when iframe loads to allow interaction with game buttons
  // The game will show its own loading UI internally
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
  emit("error", new Error(message));
}

function retryLoad(): void {
  if (retryCount.value >= maxRetries) {
    loadErrorMessage.value = "Maximum retry attempts reached. Please try again later.";
    return;
  }

  retryCount.value++;
  isLoading.value = true;
  isIframeLoaded.value = false;
  isGameReady.value = false;
  loadError.value = false;
  loadErrorMessage.value = "";
  if (!gameUrl) throw new Error("no game url");
  // Force iframe reload by updating src
  if (gameIframe.value && gameUrl) {
    gameIframe.value.src = `${gameUrl}&retry=${Date.now()}`;
  }
}

// Watch for game config changes
watch(
  () => props.gameName,
  (newName, oldName) => {
    if (newName && oldName && newName !== oldName) {
      // Reset state for new game
      isLoading.value = true;
      isIframeLoaded.value = false;
      isGameReady.value = false;
      loadError.value = false;
      loadErrorMessage.value = "";
      retryCount.value = 0;
    }
  },
);

// Lifecycle
onMounted(() => {
  // Validate game exists
  if (!gameConfig.value) {
    handleLoadError(
      `Game "${props.gameName}" not found. Available games: ${availableGames.value.join(", ")}`,
    );
  }
});

// Expose commands for parent component
defineExpose({
  commands,
  state,
  retryLoad,
});

// Expose state and commands on window for E2E testing
if (typeof window !== "undefined") {
  (window as any).__VUE_APP_STATE__ = {
    get bridgeState() {
      return state.value;
    },
    commands,
    errors: [] as string[],
    lastGameEvent: null as HacksawEventType | null,
  };
}
</script>

<template>
  <div class="hacksaw-game-loader">
    <!-- <div v-if="isLoading && !loadError" class="loading-overlay">
      <div class="loading-content">
        <div class="spinner" />
        <p class="loading-text">Loading {{ displayName }}...</p>
      </div>
    </div> -->
    <div class="flex min-h-[40px] w-full" />
    <iframe
      v-show="!loadError && gameUrl"
      ref="gameIframe"
      :src="gameUrl || undefined"
      class="game-iframe"
      frameborder="0"
      scrolling="no"
      sandbox="allow-scripts allow-same-origin allow-forms"
      :style="!isMobile ? 'max-height: 900px' : ''"
      @load="onIframeLoad"
      @error="onIframeError"
    />
    <GameBar class="topbar-overlay" />
    <BottomBarGame
      class="bottombar-overlay"
      :bet="bet"
      :win="win"
      height="50px"
      :show-content="true"
    />
  </div>
</template>

<style scoped>
.hacksaw-game-loader {
  position: relative;
  width: 100%;
  height: 100%;
  /* background-color: #000; */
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
  padding-top: 18px;
  /* max-width: 516px; */
  /* max-height: 870px; */
  height: calc(100% - 40px);
  border: none;
  /* position: absolute; */
  overflow: hidden;
  margin-top: -12px;
  top: 0;
  left: 0;
  z-index: 1;
}
</style>

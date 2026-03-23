<script setup lang="ts">
import { computed, onMounted, onUnmounted, type PropType, ref, watch } from "vue";
import { useEventManager } from "@/composables/useEventManager";
import { useGameStore } from "@/stores/game.store";
import { useModalsStore } from "@/stores/modal.store";
import { useNotificationStore } from "@/stores/notification.store";
import { DepositScreenName, useTransactionStore } from "@/stores/transaction.store";

interface UniversalLaunchOptions {
  gameName: string;
  accessToken: string;
  gameUrl: string;
  version?: string;
  isPortrait: boolean;
}

const shouldShowBottomBarGame = ref<boolean>(false);
const bet = ref<string>("0");
const win = ref<string>("0");

const props = defineProps({
  options: {
    type: Object as PropType<UniversalLaunchOptions>,
    required: true,
  },
  version: {
    type: String,
  },
});

const eventBus = useEventManager();
const modalsStore = useModalsStore();
const gameStore = useGameStore();
const notificationStore = useNotificationStore();
const gameIframe = ref<HTMLIFrameElement | null>(null);
const isLoading = ref<boolean>(false);
const loadError = ref<boolean>(false);
const loadErrorMessage = ref<string>("");
const showOutOfCoins = ref<boolean>(false);

const iframeUrl = computed(() => {
  if (!props.options?.gameName) {
    // eslint-disable-next-line vue/no-side-effects-in-computed-properties
    loadError.value = true;
    // eslint-disable-next-line vue/no-side-effects-in-computed-properties
    loadErrorMessage.value = "Game Name is missing in options.";
    return undefined;
  }
  if (!props.options?.accessToken) {
    // eslint-disable-next-line vue/no-side-effects-in-computed-properties
    loadError.value = true;
    // eslint-disable-next-line vue/no-side-effects-in-computed-properties
    loadErrorMessage.value = "User information is missing.";
    return undefined;
  }
  return props.options.gameUrl;
});

const provider = computed(() => {
  const url = props.options?.gameUrl || "";
  console.log(url);
  if (url.includes("nolimit")) return "nolimit";
  if (url.includes("hacksaw")) return "hacksaw";
  if (url.includes("kickass")) return "kickass";
  if (url.includes("pragmatic")) return "pragmatic";
  if (url.includes("rtg")) return "redtiger";
  if (url.includes("nolimit")) return "nolimit";
  if (url.includes("CandyHeroesNG")) return "CandyHeroesNG";
  if (url.includes("casino")) return "relax";
  return "unknown";
});

// const _onIframeLoad = async () => {
//   isLoading.value = false
//   loadError.value = false
//   eventBus.emit('hideBottomBar')
//   gameStore.setIsPlaying(true)
//   const isLegacyGame = props.options?.gameName.charAt(props.options?.gameName.length - 1) == 'G'
//   if (isLegacyGame || provider.value !== 'unknown') {
//     gameStore.setGameLoaderReady(true)
//     // Delay showing the bar slightly to ensure iframe is settled in DOM
//     setTimeout(() => {
//       // shouldShowBottomBarGame.value = true
//     }, 100)
//   } else {
//     gameStore.setGameLoaderReady(true)
//   }
// }

// const _onIframeError = (event: Event) => {
//   isLoading.value = false
//   loadError.value = true
//   loadErrorMessage.value = `The game frame failed to load. Check browser console for details.`
//   console.error('NetGame Game Iframe load error:', event)
//   notificationStore.addNotification('error', `Error loading game: ${props.options?.gameName}`)
//   gameStore.setIsPlaying(false)
// }

// const _retryLoadGame = () => {
//   loadError.value = false
//   isLoading.value = true
//   if (gameIframe.value && iframeUrl.value) {
//     gameIframe.value.src = `${iframeUrl.value}&retry=${Date.now()}`
//   }
// }

function toggleShopOpen() {
  if (modalsStore.show === "shop") {
    modalsStore.close();
  } else {
    modalsStore.open("shop");
    useTransactionStore().setDepositScreenName(DepositScreenName.SELECT_PRODUCT);
  }
}

function handleInsufficientFunds() {
  console.log("[GameLoader] Insufficient funds detected, showing modal and hiding game");
  modalsStore.open("outOfCoins", {
    gameName: props.options?.gameName,
    version: props.options?.version,
    developer: provider.value,
  });
}

function handleBetTooHigh(data?: {
  maxAffordableBet?: number;
  currentBalance?: number;
  message?: string;
}) {
  console.log("[GameLoader] Bet too high detected, showing lower bet modal");
  modalsStore.open("betTooHigh", {
    gameName: props.options?.gameName,
    maxAffordableBet: data?.maxAffordableBet,
    currentBalance: data?.currentBalance,
    message: data?.message,
  });
}

// function onLoaderReady() {
//   gameIframe.value?.contentWindow?.postMessage(
//     {
//       type: 'SET_AUTH_TOKEN',
//       token: authStore.accessToken,
//       userId: authStore.userWithRelations?.id
//     },
//     '*'
//   )
// }

const sendRpcResponse = (method: string, result: unknown, id?: string | number) => {
  if (!gameIframe.value?.contentWindow) return;

  const responses = [
    { action: "rpcResult", method, result, id },
    { method: method + "Result", params: result },
    { method, result },
  ];

  gameIframe.value.contentWindow.postMessage(responses[0], "*");
};

const handleGameMessage = (_event: any) => {
  // console.log('Game message received:', _event)
  let event: any;
  if (typeof _event === "string") {
    event = JSON.parse(_event);
  } else {
    event = _event;
  }
  if (event.data == null || event.data === undefined) return;
  let data: any;
  if (typeof event.data === "string") {
    try {
      data = JSON.parse(event.data);
    } catch (e) {
      data = event.data;
    }
  } else {
    data = event.data;
  }
  if (data.payload !== undefined && data.payload !== null) data = data.payload;
  if (typeof data === "string") {
    // console.log(data)
  } else {
    // console.log(data);
    let type;
    if (data) type = data.type;

    if (data.action === "rpcCall" && data.method) {
      type = data.method;
    } else if (data.eventName !== undefined) {
      type = data.eventName;
    }

    switch (type) {
      case "INSUFFICIENT_FUNDS":
        console.log("[GameLoader] INSUFFICIENT_FUNDS received from game:", data.provider);
        handleInsufficientFunds();
        break;
      case "BET_TOO_HIGH":
        console.log("[GameLoader] BET_TOO_HIGH received from game:", data.provider);
        handleBetTooHigh(data);
        break;
      case "FETCH_ERROR": {
        const errorCode = data.message?.code || data.code || data.message?.error || "";
        if (errorCode === "PAYMENT_REQUIRED" || errorCode === "NSF" || errorCode === 1) {
          console.log("[GameLoader] Opening outOfCoins modal from FETCH_ERROR");
          handleInsufficientFunds();
        }
        break;
      }
      case "balance":
        break;
      case "bet":
        bet.value = (data.value * 100).toString();
        break;
      case "win":
        win.value = (data.value * 100).toString();
        break;
      case "validateCascadeOrCancelOverlay":
        sendRpcResponse(
          "validateCascadeOrCancelOverlay",
          { valid: true, shouldCancel: false },
          data.id,
        );
        break;
      case "getOperatorConfig":
      case "operatorLoaded":
        sendRpcResponse(type, { success: true }, data.id);
        break;
      case "gameStarted":
        gameStore.setGameLoaderReady(true);
        break;
      // case 'LOADER_READY':
      //   onLoaderReady()
      //   break
      case "NLC_LOADER_READY":
        gameStore.setGameLoaderReady(true);
        break;
      case "GO_TO_STORE":
        toggleShopOpen();
        break;
      case "netgame_balance":
        break;
      case "netgame_ready":
        break;
      case "netgame_message":
        break;
    }
  }
};

onMounted(() => {
  window.addEventListener("message", handleGameMessage);
  eventBus.on("ws:message:insufficient_funds_bet", handleInsufficientFunds);
  eventBus.on("ws:message:bet_too_high", handleBetTooHigh);
});

onUnmounted(() => {
  window.removeEventListener("message", handleGameMessage);
  eventBus.off("ws:message:insufficient_funds_bet", () => {});
  eventBus.off("ws:message:bet_too_high", () => {});
  gameStore.setIsPlaying(false);
  gameStore.setIsPortrait(true);
  gameStore.setGameLoaderReady(false);
});

// Hacksaw Game Loader Event Handlers
function onHacksawReady(): void {
  console.log("[GameLoader] Hacksaw game ready");
  gameStore.setGameLoaderReady(true);
}

function onHacksawLoad(): void {
  console.log("[GameLoader] Hacksaw game loaded");
  eventBus.emit("hideBottomBar");
  // Delay showing the bar slightly to ensure iframe is settled in DOM
  setTimeout(() => {
    // shouldShowBottomBarGame.value = true
  }, 100);
}

function onHacksawError(error: Error): void {
  console.error("[GameLoader] Hacksaw game error:", error);
  notificationStore.addNotification("error", `Error loading game: ${props.options?.gameName}`);
}

function onHacksawCashierNavigation(reason: string): void {
  console.log("[GameLoader] Hacksaw cashier navigation:", reason);
  handleInsufficientFunds();
}

function onHacksawLobbyNavigation(): void {
  console.log("[GameLoader] Hacksaw lobby navigation");
  // Navigate to lobby - handled by parent component
}

function onHacksawBetPlaced(amount: number): void {
  console.log("[GameLoader] Hacksaw bet placed:", amount);
  bet.value = (amount * 100).toString();
}

function onHacksawWin(amount: number): void {
  console.log("[GameLoader] Hacksaw win:", amount);
  win.value = (amount * 100).toString();
}

function onHacksawRoundStarted(): void {
  console.log("[GameLoader] Hacksaw round started");
}

function onHacksawRoundEnded(data: { winAmount: number }): void {
  console.log("[GameLoader] Hacksaw round ended:", data);
}

watch(
  () => iframeUrl.value,
  () => {
    if (iframeUrl.value) {
      gameStore.setIsPlaying(true);
    }
  },
);

watch(
  () => props.options?.gameName,
  (newName, oldName) => {
    if (newName && oldName && newName !== oldName) {
      isLoading.value = true;
      loadError.value = false;
      shouldShowBottomBarGame.value = false;
    }
  },
);

// Sync with global modal store for external closure
watch(
  () => modalsStore.show,
  (newShow) => {
    if (newShow !== "outOfCoins" && showOutOfCoins.value) {
      showOutOfCoins.value = false;
    }
    if (newShow === "outOfCoins" && !showOutOfCoins.value) {
      showOutOfCoins.value = true;
    }
  },
);
</script>

<template>
  <div class="relative w-full h-full">
    <!-- OutOfCoins Modal Overlay -->
    <!-- <div v-if="showOutOfCoins" class="absolute inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm">
      <OutOfCoins />
    </div> -->

    <!-- Main Game Content -->
    <div v-if="!showOutOfCoins" class="w-full h-full relative overflow-hidden">
      <!-- Hacksaw Game Loader -->
      <UniversalLoader
        :options="options"
        :game-name="options?.gameName || ''"
        :token="options?.accessToken || ''"
        :game-url="options?.gameUrl || ''"
        lobby-url="/"
        currency="USD"
        language="en"
        channel="mobile"
        mode="real"
        class="w-full h-full"
        @ready="onHacksawReady"
        @load="onHacksawLoad"
        allowfullscreen
        @error="onHacksawError"
        @cashier-navigation="onHacksawCashierNavigation"
        @lobby-navigation="onHacksawLobbyNavigation"
        @bet-placed="onHacksawBetPlaced"
        @win="onHacksawWin"
        @round-started="onHacksawRoundStarted"
        @round-ended="onHacksawRoundEnded"
      />
      <!-- <HacksawGameLoader
        v-if="provider === 'hacksaw'"
        :game-name="options?.gameName || ''"
        :token="options?.accessToken || ''"
        :game-url="options?.gameUrl || ''"
        lobby-url="/"
        currency="USD"
        language="en"
        channel="mobile"
        mode="real"
        class="w-full h-full"
        @ready="onHacksawReady"
        @load="onHacksawLoad"
        allowfullscreen
        @error="onHacksawError"
        @cashier-navigation="onHacksawCashierNavigation"
        @lobby-navigation="onHacksawLobbyNavigation"
        @bet-placed="onHacksawBetPlaced"
        @win="onHacksawWin"
        @round-started="onHacksawRoundStarted"
        @round-ended="onHacksawRoundEnded"
      />
      <RedtigerGameLoader
        v-else-if="provider === 'redtiger'"
        :game-name="options?.gameName.replace('RTG', '') || ''"
        :token="options?.accessToken || ''"
        :game-url="options?.gameUrl || ''"
        lobby-url="/"
        currency="USD"
        language="en"
        channel="mobile"
        mode="real"
        class="w-full h-full"
        @ready="onHacksawReady"
        @load="onHacksawLoad"
        @error="onHacksawError"
        @cashier-navigation="onHacksawCashierNavigation"
        @lobby-navigation="onHacksawLobbyNavigation"
        @bet-placed="onHacksawBetPlaced"
        @win="onHacksawWin"
        @round-started="onHacksawRoundStarted"
        @round-ended="onHacksawRoundEnded"
      />
      <NetgameFishLoader
        v-else-if="provider === 'CandyHeroesNG'"
        :game-name="options?.gameName || ''"
        :token="options?.accessToken || ''"
        :game-url="options?.gameUrl || ''"
        class="w-full h-full"
        @ready="onHacksawReady"
        @load="onHacksawLoad"
        @error="onHacksawError"
      />
      <NolimitGameLoader
        v-else-if="provider === 'nolimit'"
        :game-name="options?.gameName || ''"
        :token="options?.accessToken || ''"
        :game-url="options?.gameUrl || ''"
        :version="version || ''"
        class="w-full h-full"
        @ready="onHacksawReady"
        @load="onHacksawLoad"
        @error="onHacksawError"
      />
      <PragmaticGameLoader
        v-else-if="provider === 'pragmatic'"
        :game-name="options?.gameName || ''"
        :token="options?.accessToken || ''"
        :game-url="options?.gameUrl || ''"
        :version="version || ''"
        class="w-full h-full"
        @ready="onHacksawReady"
        @load="onHacksawLoad"
        @error="onHacksawError"
      />
      <KickassGameLoader
        v-else-if="provider === 'kickass'"
        :game-name="options?.gameName || ''"
        :token="options?.accessToken || ''"
        :game-url="options?.gameUrl || ''"
        class="w-full h-full"
        @ready="onHacksawReady"
        @load="onHacksawLoad"
        @error="onHacksawError"
      />
      <RelaxGameLoader
        v-else-if="provider === 'relax'"
        :game-name="options?.gameName || ''"
        :token="options?.accessToken || ''"
        class="w-full h-full"
        @ready="onHacksawReady"
        @load="onHacksawLoad"
        @error="onHacksawError"
      /> -->
      <!-- Legacy Game Loader for other providers -->
      <!-- <div v-else class="netgame-game-container w-full h-full z-0 flex flex-col justify-start"> -->
      <!-- <div v-if="isLoading" class="absolute inset-0 flex items-center justify-center bg-black z-50">
          <div class="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-purple-500"></div>
          <p class="ml-4 text-white text-xl">Loading {{ options?.gameName }}...</p>
        </div> -->

      <!-- <div class="flex-1 flex flex-col min-h-0">
          <iframe
            ref="gameIframe"
            :src="iframeUrl"
            frameborder="0"
            scrolling="no"
            sandbox="allow-scripts allow-same-origin allow-forms allow-modals"
            allowfullscreen
            class="w-full grow max-h-full object-contain"
            style=""
            title="NetGame Game"
            @load="onIframeLoad"
            @error="onIframeError"
          ></iframe>
        </div>
        <div v-if="loadError" class="absolute inset-0 flex flex-col items-center justify-center bg-gray-800 text-white p-4">
          <p class="text-xl text-red-500 mb-4">Failed to load game.</p>
          <p class="text-sm text-gray-400 mb-2">{{ loadErrorMessage }}</p>
          <button class="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-4 rounded" @click="retryLoadGame">Retry</button>
        </div>
      </div> -->
      <!-- <GameBar class="topbar-overlay" />

      <BottomBarGame v-if="shouldShowBottomBarGame" :bet="bet" :win="win" :height="controlBarHeight" :show-content="controlBarShowContent" style="z-index: 999" /> -->
    </div>
    <!-- <GameAnimation /> -->
  </div>
</template>

<style scoped>
.topbar-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  z-index: 100;
}

.netgame-game-container {
  /* position: relative; */
  width: 100%;
  background-color: #000;
  overflow: hidden;
}
</style>

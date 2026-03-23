<template>
  <!-- <UniversalGameLoader
    v-if="gameLaunchOptions"
    :gameName="gameName"
    :token="authStore.accessToken"
    :provider="gameDeveloper"
    :gameSession="gameStore.gameSession"
    :version="gameVersion"
    :class="[{ 'pointer-events-none': isGameInteractionBlocked }, !isMobile ? 'max-h-[85vh]; height: 85%' : '']"
  /> -->
  <GameLoader
    v-if="gameLaunchOptions"
    :options="{ gameName, accessToken: authStore.accessToken || '', gameUrl: gameUrl!, isPortrait }"
    :game-name="gameName"
    :token="authStore.accessToken"
    :provider="gameDeveloper"
    :game-session="gameStore.gameSession"
    :version="gameVersion"
    :class="{ 'pointer-events-none': isGameInteractionBlocked }"
    style="height: 100%; width: 100%"
  />
</template>

<script setup lang="ts">
// import GameLoader from '@/components/games/GameLoader.vue'

import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import GameLoader from "@/components/games/GameLoader.vue";
import { useEventManager } from "@/composables/useEventManager";
import { useGameSocket } from "@/composables/useGameSocket";
import { useAuthStore } from "@/stores/auth.store";
import { useGameStore } from "@/stores/game.store";
import { useModalsStore } from "@/stores/modal.store";

const gameSocket = useGameSocket();
const eventManager = useEventManager();
const gameStore = useGameStore();
const authStore = useAuthStore();
const modalsStore = useModalsStore();
const route = useRoute();
const router = useRouter();

const gameUrl = ref<string | null>(null);
const isPortrait = ref<boolean | true>(true);
const sessionToken = ref<string | null>(null);
const isInitializing = ref(true);
// Properly typed refs - route params can be undefined
const gameNameRaw = ref<string | undefined>(
  typeof route.params.gameName === "string" ? route.params.gameName : undefined,
);
const gameVersion = ref<string | undefined>(
  typeof route.params.version === "string" ? route.params.version : undefined,
);
const gameDeveloperRaw = ref<string | undefined>(
  typeof route.params.developer === "string" ? route.params.developer : undefined,
);
console.log(route.params);
// Computed that narrows the type - guaranteed to be string when component renders
const gameName = computed(() => gameNameRaw.value!);
const gameDeveloper = computed(() => gameDeveloperRaw.value!);
// Reactive state for insufficient funds handling
const isGameInteractionBlocked = ref(false);

// Event handler for insufficient funds bet event
function handleNSF(_payload: unknown) {
  try {
    console.log("[GameView] INSUFFICIENT_FUNDS_BET event received:", _payload);

    // Block game interactions to prevent further bets
    isGameInteractionBlocked.value = true;

    // Open the OutOfCoins modal
    modalsStore.open("outOfCoins");

    console.log("[GameView] OutOfCoins modal opened, game interactions blocked");
  } catch (error) {
    console.error("[GameView] Error handling INSUFFICIENT_FUNDS_BET event:", error);
  }
}
function handleSessionExpired() {
  try {
    console.log("[GameView] Session expired event received");

    // Block game interactions to prevent further bets
    isGameInteractionBlocked.value = true;

    // Open the OutOfCoins modal
    modalsStore.open("sessionExpired");

    console.log("[GameView] OutOfCoins modal opened, game interactions blocked");
  } catch (error) {
    console.error("[GameView] Error handling session expired event:", error);
  }
}
eventManager.on("gameplay.nsf", handleNSF);
eventManager.on("session:expired", handleSessionExpired);

// Construct the complete game launch options with all required fields
const gameLaunchOptions = computed(() => {
  // Return null if we don't have all the required data yet
  if (
    !gameNameRaw.value ||
    !gameUrl.value ||
    !sessionToken.value ||
    !authStore.userWithRelations ||
    !authStore.accessToken ||
    isInitializing.value
  ) {
    return null;
  }

  return {
    gameName: gameNameRaw.value,
    accessToken: authStore.accessToken,
    gameUrl: gameUrl.value,
  };
});

onMounted(async () => {
  // If user is not authenticated, redirect to home
  if (!authStore.isAuthenticated) {
    console.warn("GameView: User not authenticated, redirecting to home");
    router.push("/");
    return;
  }

  // If no game name in query, redirect to home
  if (!gameNameRaw.value) {
    console.warn("GameView: No game name provided, redirecting to home");
    router.push("/");
    return;
  }

  // Subscribe to INSUFFICIENT_FUNDS_BET event
  // eventManager.on(SyncEvents.INSUFFICIENT_FUNDS_BET, handleInsufficientFundsBet)
  console.log("[GameView] Subscribed to INSUFFICIENT_FUNDS_BET event");

  try {
    // Use the new launchGame action from the store to get the gameUrl
    // gameNameRaw.value is guaranteed to be string here (checked above)
    // gameVersion.value can be string | undefined (matches schema)
    const launchData = await gameStore.dispatchLaunchGame(
      gameNameRaw.value,
      gameDeveloper.value,
      gameVersion.value,
    );
    gameUrl.value = launchData.gameUrl;
    isPortrait.value = launchData.isPortrait;
    sessionToken.value = launchData.token;
    // gameSocket.connect(`/ws/games/${gameNameRaw.value}`)
    isInitializing.value = false;
  } catch (error) {
    console.error("GameView: Failed to launch game", error);
    router.push("/");
  }
});

onUnmounted(async () => {
  console.log("[GameView] Unsubscribed from INSUFFICIENT_FUNDS_BET event");
  gameSocket.disconnect();
  if (gameStore.gameSession) {
    await gameStore.dispatchGameLeave();
  }
});
</script>

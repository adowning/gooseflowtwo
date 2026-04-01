import { storeToRefs } from "pinia";
import { computed } from "vue";
import { useRoute } from "vue-router";
import { useAuthStore } from "../stores/auth.store";
import { useChatStore } from "../stores/chat.store";
import { useGameStore } from "../stores/game.store";
import { useModalsStore } from "../stores/modal.store";

/**
 * Routes where navigation elements (TopBar, FooterBar, ChatPanel) should be hidden.
 * These are typically fullscreen or immersive experiences.
 */
const FULLSCREEN_ROUTES = [
  "/game/enter",
  "/transaction",
  "/cashier",
  "/operators",
  "/blackjack",
  "/redtiger",
  "/nolimit",
  "/battles",
  "/races",
  "/profile",
  "/login",
] as const;

/**
 * Routes where navigation can be shown on top of the game once the loader is ready.
 * The TopBar will overlay the game iframe when isGameLoaderReady is true.
 * Note: Most game loaders include their own overlay bars, so this is typically empty.
 */
const GAME_OVERLAY_ROUTES: string[] = [];

/**
 * Composable that provides reactive visibility state for layout elements.
 * Consolidates all the v-if logic that was scattered across layout components.
 */
export function useLayoutVisibility() {
  const route = useRoute();
  const authStore = useAuthStore();
  const chatStore = useChatStore();
  const modalsStore = useModalsStore();
  const gameStore = useGameStore();

  const { isAuthenticated, userWithRelations } = storeToRefs(authStore);
  const { isChatOpen } = storeToRefs(chatStore);
  const { show: activeModal } = storeToRefs(modalsStore);
  const { isGameLoaderReady } = storeToRefs(gameStore);

  /**
   * Whether the current route is a fullscreen route that should hide navigation.
   */
  const isFullscreenRoute = computed(() => {
    const currentPath = route.path;
    return FULLSCREEN_ROUTES.some((routePath) => currentPath.includes(routePath));
  });

  /**
   * Whether the current route is a game overlay route where TopBar can appear on top of game.
   */
  const isGameOverlayRoute = computed(() => {
    const currentPath = route.path;
    return GAME_OVERLAY_ROUTES.some((routePath) => currentPath.includes(routePath));
  });

  /**
   * Whether the user context is valid (authenticated with a valid user object).
   */
  const hasValidUserContext = computed(() => {
    return (
      isAuthenticated.value &&
      userWithRelations.value !== null &&
      userWithRelations.value !== undefined
    );
  });

  /**
   * Whether the main navigation elements (TopBar, FooterBar) should be visible.
   * Hidden when:
   * - Not authenticated or no valid user
   * - On a fullscreen route (unless it's a game overlay route and the loader is ready)
   * - A modal is open
   * - Chat is open
   *
   * Special case: On game overlay routes, navigation is shown once NLC_LOADER_READY is received.
   */
const shouldShowNavigation = computed(() => {
  // Always show navigation on home route
  if (route.path === "/home" || route.path === "/") {
    return hasValidUserContext.value;
  }

  // for game overlay routes, show TopBar once the game loader signals readiness
  if (isGameOverlayRoute.value && isGameLoaderReady.value) {
    return hasValidUserContext.value && activeModal.value === null && !isChatOpen.value;
  }

  // Standard logic for other routes
  return (
    hasValidUserContext.value &&
    !isFullscreenRoute.value &&
    activeModal.value === null &&
    !isChatOpen.value
  );
});
  const shouldShowBottomBarGame = computed(() => {
    return isGameLoaderReady.value;
  });
  /**
   * Whether the BottomBarGame should be visible.
   * Same logic as navigation, but explicitly excludes chat open state
   * (since ChatPanel itself controls the isChatOpen state).
   */
  const shouldShowChat = computed(() => {
    return (
      hasValidUserContext.value &&
      !isFullscreenRoute.value &&
      activeModal.value === null &&
      !isChatOpen.value
    );
  });

  return {
    isFullscreenRoute,
    hasValidUserContext,
    shouldShowNavigation,
    shouldShowChat,
    shouldShowBottomBarGame,
  };
}

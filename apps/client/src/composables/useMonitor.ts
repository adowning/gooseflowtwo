import { useDocumentVisibility } from "@vueuse/core";
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useAuthStore } from "../stores/auth.store";

type SSROptions =
  | boolean
  | {
      clientWidth: number;
      clientHeight?: number;
    };

const IN_BROWSER = typeof window !== "undefined";

// Detect mobile via user agent (more reliable than width, as width changes with orientation)
function detectMobileUA(): boolean {
  if (!IN_BROWSER) return false;
  const ua = navigator.userAgent.toLowerCase();
  return /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini|mobile|tablet/.test(ua);
}

export function useMonitor(maxWidth = 768) {
  // Use UA detection as primary mobile check, width as fallback
  const isMobile = ref(IN_BROWSER ? detectMobileUA() || window.innerWidth < maxWidth : false);
  const visibility = useDocumentVisibility();
  const { isConnected, gameId, connect } = useGameSocket();
  const authStore = useAuthStore();

  console.log(isMobile.value);
  const containerMaxW =
    "xl:max-w-[480px] xl:mx-auto lg:max-w-[480px] lg:mx-auto md:max-w-[480px] md:mx-auto sm:max-w-[480px] sm:mx-auto xs:max-w-[480px] xs:mx-auto";
  const desktopMaxHeight =
    "xl:max-h-[720px] xl:mx-auto lg:max-h-[720px] lg:mx-auto md:max-h-[720px] md:mx-auto sm:max-h-[720px] sm:mx-auto xs:max-h-[720px] xs:mx-auto";
  const desktopMinHeight =
    "xl:min-h-[720px] xl:mx-auto lg:min-h-[720px] lg:mx-auto md:min-h-[720px] md:mx-auto sm:min-h-[720px] sm:mx-auto xs:min-h-[720px] xs:mx-auto";

  const handleResize = () => {
    // Keep mobile true if UA says it's mobile, otherwise use width
    isMobile.value = detectMobileUA() || window.innerWidth < maxWidth;
  };

  const isPageVisible = computed(() => visibility.value === "visible");

  watch(visibility, (current) => {
    console.log("[Monitor] Visibility changed:", {
      visibilityState: current,
      isPageVisible: isPageVisible.value,
      isConnected: isConnected.value,
    });

    if (current === "visible" && !isConnected.value) {
      console.log("[Monitor] User returned to app, triggering WebSocket reconnect...");
      if (authStore.userWithRelations) {
        // Reconnect by calling connect - the gameId will be retrieved from socket state
        const currentGameId = gameId.value;
        if (currentGameId) {
          connect(currentGameId);
        }
      }
    }
  });

  console.log("[Monitor] Initialized:", {
    visibilityState: visibility.value,
    isPageVisible: isPageVisible.value,
    isConnected: isConnected.value,
  });

  function getClientWidth(ssr?: SSROptions) {
    return IN_BROWSER && !ssr
      ? window.innerWidth
      : (typeof ssr === "object" && ssr.clientWidth) || 0;
  }

  onMounted(() => {
    window.addEventListener("resize", handleResize);
    handleResize();
  });

  onUnmounted(() => {
    window.removeEventListener("resize", handleResize);
  });

  return {
    isMobile,
    isPageVisible,
    containerMaxW,
    getClientWidth,
    desktopMaxHeight,
    desktopMinHeight,
  };
}

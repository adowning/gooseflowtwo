import { onMounted, onUnmounted, ref } from "vue";
import type {
  HacksawBridgeState,
  HacksawCommandPayload,
  HacksawCommandType,
  HacksawEventMessage,
  HacksawEventPayload,
  HacksawEventType,
} from "../types/hacksaw";

const eventManager = useEventManager();
/**
 * Composable for managing Hacksaw game bridge communication
 *
 * This handles the postMessage protocol between the parent window (Vue app)
 * and the Hacksaw game iframe, replicating the functionality of bridge.js
 */
export function useHacksawBridge(
  iframeRef: { value: HTMLIFrameElement | null },
  options: {
    onEvent?: <T extends HacksawEventType>(
      eventType: T,
      eventData?: HacksawEventPayload[T],
    ) => void;
    targetOrigin?: string;
  } = {},
) {
  const { onEvent, targetOrigin = "*" } = options;

  // Bridge state
  const state = ref<HacksawBridgeState>({
    isReady: false,
    isGameLoaded: false,
    isUserInteracted: false,
    isOngoingRound: false,
    currentBetAmount: 0,
    currentBalance: 0,
    configuredFeatureBuyItems: null,
  });

  // Track if we're listening for messages
  let isListening = false;

  // Debug logging
  const DEBUG = true;
  function debugLog(..._: unknown[]): void {
    if (DEBUG) {
      // console.log("[HacksawBridge Debug]", ...args);
    }
  }

  /**
   * Send a command to the game iframe
   */
  function sendCommand<T extends HacksawCommandType>(
    actionType: T,
    actionData?: HacksawCommandPayload[T],
  ): void {
    const iframe = iframeRef.value;
    if (!iframe?.contentWindow) {
      console.warn("[HacksawBridge] Cannot send command: iframe not ready");
      return;
    }

    const message = {
      actionType,
      ...(actionData !== undefined && { actionData }),
    };

    console.log("[HacksawBridge] Sending command:", actionType, actionData);
    iframe.contentWindow.postMessage(message, targetOrigin);
  }

  /**
   * Handle incoming messages from the game
   */
  function handleMessage(event: MessageEvent): void {
    debugLog("Raw message received:", event.origin, event.data);
    // console.log(typeof event.data);
    if (typeof event.data === "string" && event.data !== "") {
      console.log(event.data);
      const data = JSON.parse(event.data);
      if (data.bets) console.log(parseInt(data.bets[0].betAmount));
      console.log(event);
      if (data.bets !== undefined && data.bets[0] !== undefined) {
        if (data.bets[0].betAmount > 0)
          eventManager.emit("bet:placed", parseInt(data.bets[0].betAmount));
      }
      // Validate message data
      if (!data || typeof data !== "object") {
        debugLog("Invalid message data - not an object", event.data);
        return;
      }

      const eventData = data as HacksawEventMessage;
      console.info("Parsed message:", eventData);

      // Only process Hacksaw events
      if (
        !eventData ||
        typeof eventData !== "object" ||
        !eventData.eventType ||
        typeof eventData.eventType !== "string" ||
        !eventData.eventType.startsWith("on")
      ) {
        // console.warn("Skipping non-Hacksaw event:", event);
        return;
      }

      console.log("[HacksawBridge] Received event:", eventData.eventType, eventData);

      // Update internal state based on event
      updateState(eventData.eventType as HacksawEventType, eventData);

      // Notify parent component
      if (onEvent) {
        onEvent(eventData.eventType as HacksawEventType, eventData);
      }
    }
  }

  /**
   * Update internal bridge state based on events
   */
  function updateState<T extends HacksawEventType>(
    eventType: T,
    eventData?: HacksawEventPayload[T],
  ): void {
    switch (eventType) {
      case "onIntegrateReady":
        state.value.isReady = true;
        break;

      case "onGameLoaded":
        state.value.isGameLoaded = true;
        break;

      case "onUserInteracted":
        state.value.isUserInteracted = true;
        break;

      case "onRoundStarted":
        state.value.isOngoingRound = true;
        if (eventData && "betAmount" in (eventData as Record<string, unknown>)) {
          const betStr = (eventData as Record<string, string>).betAmount;
          state.value.currentBetAmount = parseFloat(betStr || "0");
        }
        break;

      case "onRoundEnded":
        state.value.isOngoingRound = false;
        break;

      case "onBalanceUpdated":
        if (eventData && "amount" in (eventData as Record<string, unknown>)) {
          const balanceStr = (eventData as Record<string, string>).amount;
          state.value.currentBalance = parseFloat(balanceStr || "0");
        }
        break;

      case "onUpdateBetAmount":
        if (eventData && "amount" in (eventData as Record<string, unknown>)) {
          const betStr = (eventData as Record<string, string>).amount;
          state.value.currentBetAmount = parseFloat(betStr || "0");
        }
        break;

      case "onGameEnabled":
        // Game resumed
        break;

      case "onGameDisabled":
        // Game paused
        break;
    }
  }

  /**
   * Setup user interaction listeners
   * Hacksaw needs to know when user has interacted for audio autoplay policies
   */
  function setupUserInteractionListeners(): void {
    const events = ["click", "touchstart", "keydown"];

    const handleInteraction = (): void => {
      if (!state.value.isUserInteracted) {
        state.value.isUserInteracted = true;
        // Notify game that user has interacted
        // This is typically handled by the game detecting clicks itself
        // but we track it for state management
      }

      // Remove listeners after first interaction
      events.forEach((event) => {
        window.removeEventListener(event, handleInteraction);
      });
    };

    events.forEach((event) => {
      window.addEventListener(event, handleInteraction, { once: true });
    });
  }

  /**
   * Game control commands
   */
  const commands = {
    disableGame: () => sendCommand("disableGame"),
    enableGame: () => sendCommand("enableGame"),
    disableTurbo: () => sendCommand("disableTurbo"),
    enableTurbo: () => sendCommand("enableTurbo"),
    disableSuperTurbo: () => sendCommand("disableSuperTurbo"),
    enableSuperTurbo: () => sendCommand("enableSuperTurbo"),
    stopAutoplay: () => sendCommand("stopAutoplay"),
    resetAutoplay: () => sendCommand("resetAutoplay"),
    placeBet: () => sendCommand("placeBet"),
    updateInGameBalance: () => sendCommand("updateInGameBalance"),

    setBetAmount: (data: {
      action: "increase" | "decrease" | "fromValue" | "index";
      amount?: string;
      index?: number;
    }) => sendCommand("setBetAmount", data),

    toggleSound: (soundOn: boolean) => sendCommand("toggleSound", { soundOn }),

    showDialog: (identifier: string, message?: string) =>
      sendCommand("showDialog", { identifier, message }),

    showDialogAdv: (identifier: string, message?: string) =>
      sendCommand("showDialogAdv", { identifier, message }),

    showNotification: (message: string, type?: "info" | "warning" | "error" | "success") =>
      sendCommand("showNotification", { message, type }),

    navigateTo: (url: string, options?: { top?: boolean; parent?: boolean }) =>
      sendCommand("navigateTo", { url, ...options }),

    customNavigateTo: (navValue: string, options?: { top?: boolean; parent?: boolean }) =>
      sendCommand("customNavigateTo", { navValue, ...options }),
  };

  /**
   * Start listening for messages
   */
  function startListening(): void {
    if (isListening) return;

    window.addEventListener("message", handleMessage);
    isListening = true;
    setupUserInteractionListeners();

    console.log("[HacksawBridge] Started listening for messages");
  }

  /**
   * Stop listening for messages
   */
  function stopListening(): void {
    if (!isListening) return;

    window.removeEventListener("message", handleMessage);
    isListening = false;

    console.log("[HacksawBridge] Stopped listening for messages");
  }

  // Start listening immediately on composable setup to catch early messages
  // This is critical because the game iframe may send onIntegrateReady before onMounted fires
  startListening();

  // Auto-start/stop based on component lifecycle
  onMounted(() => {
    debugLog("Component mounted, ensuring listener is active");
    if (!isListening) {
      startListening();
    }
  });

  onUnmounted(() => {
    stopListening();
  });

  return {
    state,
    commands,
    sendCommand,
    startListening,
    stopListening,
  };
}

export default useHacksawBridge;

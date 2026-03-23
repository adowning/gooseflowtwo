/**
 * useGameSocket.ts
 * A flexible WebSocket wrapper that handles JSON protocols, authentication, and event dispatching.
 * Integrated with shared types from @cashflow/core.
 */

import { type UseWebSocketOptions, useWebSocket } from "@vueuse/core";
import { computed, type Ref, ref, unref } from "vue";

export interface GameSocketOptions extends UseWebSocketOptions {
  url?: string;
  auth?: {
    token?: string | (() => string | null);
    attachAs?: "query" | "header"; // 'header' is not supported by standard WebSocket in browser, usually query param
    queryParam?: string;
  };
}

interface SocketMessage<K extends keyof EventPayloads = keyof EventPayloads> {
  type: K;
  payload: EventPayloads[K];
}

import type { EventPayloads } from "@cashflow/api/types";
import { createSharedComposable } from "@vueuse/core";

function _useGameSocket(
  endpoint?: string | Ref<string | undefined>,
  options: GameSocketOptions = {},
) {
  // State
  // We use a strictly typed map for listeners
  const listeners = new Map<keyof EventPayloads, Set<(data: any) => void>>();
  const internalStatus = ref<"DISCONNECTED" | "CONNECTING" | "CONNECTED">("DISCONNECTED");
  const activeGameId = ref<string | null>(null);

  // Resolve URL including auth
  const resolveUrl = () => {
    let urlStr = unref(endpoint) || options.url || "";

    // 1. Resolve Base URL
    if (!urlStr) {
      const baseUrl = import.meta.env.VITE_WEBSOCKET_URL || "ws://localhost:3000";
      if (activeGameId.value && activeGameId.value.startsWith("/ws/games/")) {
        urlStr = `${baseUrl}${activeGameId.value}`;
      } else if (activeGameId.value) {
        urlStr = `${baseUrl}/ws/games/${activeGameId.value}`;
      } else {
        urlStr = `${baseUrl}/ws/user?gameSessionId=Lobby`;
      }
    }

    // 2. Resolve Auth Token
    let token: string | null = null;
    if (options.auth?.token) {
      token = typeof options.auth.token === "function" ? options.auth.token() : options.auth.token;
    } else {
      // Fallback: Try to get from localStorage if not provided (Legacy/Default behavior)
      // Ideally this should be removed and passed explicitly, but keeping for backward compat with warning
      try {
        const authData = localStorage.getItem("auth-store");
        if (authData) {
          const parsed = JSON.parse(authData);
          token = (parsed as { accessToken?: string }).accessToken || null;
        }
      } catch {
        // Ignore JSON parse errors
      }
    }

    // 3. Construct Final URL
    try {
      const urlObj = new URL(urlStr);
      if (token) {
        const paramName = options.auth?.queryParam || "token";
        urlObj.searchParams.append(paramName, token);
      }

      // Append gameSessionId if active and not already present
      if (activeGameId.value && !urlObj.searchParams.has("gameSessionId")) {
        urlObj.searchParams.append("gameSessionId", activeGameId.value);
      }

      return urlObj.toString();
    } catch (e) {
      console.warn("[GameSocket] Invalid URL construction", e);
      return urlStr;
    }
  };

  // We use immediate: false to allow manual connection via connect()
  // unless autoConnect is explicitly true in options
  const {
    status: wsStatus,
    send: wsSend,
    close,
  } = useWebSocket(resolveUrl, {
    ...options,
    immediate: options.autoConnect ?? false,
    onConnected: (ws) => {
      internalStatus.value = "CONNECTED";
      options.onConnected?.(ws);
    },
    onDisconnected: (ws, event) => {
      internalStatus.value = "DISCONNECTED";
      options.onDisconnected?.(ws, event);
    },
    onError: (ws, event) => {
      options.onError?.(ws, event);
    },
    onMessage: (ws, event) => {
      try {
        const parsed = JSON.parse(event.data) as SocketMessage;
        console.log("[GameSocket] Raw message:", parsed);
        const handlers = listeners.get(parsed.type);
        if (handlers) {
          console.log(`[GameSocket] Handling message type: ${String(parsed.type)}`);
          handlers.forEach((handler) => handler(parsed.payload));
        }
      } catch (e) {
        console.error("[GameSocket] Failed to parse message:", e);
      }
      options.onMessage?.(ws, event);
    },
  });

  console.log("CONNNECTING TO WEBBSOCKET");
  // External Actions
  const connect = (gameId?: string) => {
    if (gameId) {
      activeGameId.value = gameId;
    }

    // If already connected or connecting, close first to reconnect to new URL
    if (internalStatus.value === "CONNECTED" || internalStatus.value === "CONNECTING") {
      close();
    }

    internalStatus.value = "CONNECTING";
    // open()
  };

  const disconnect = () => {
    close();
    internalStatus.value = "DISCONNECTED";
  };

  // Strictly typed emit
  const sendMessage = <K extends keyof EventPayloads>(type: K, payload: EventPayloads[K]) => {
    const msg = JSON.stringify({
      type,
      payload,
    });
    wsSend(msg);
  };

  // Subscribe to message types with strict typing
  const onMessage = <K extends keyof EventPayloads>(
    type: K,
    callback: (data: EventPayloads[K]) => void,
  ) => {
    if (!listeners.has(type)) {
      listeners.set(type, new Set());
    }

    const set = listeners.get(type)!;
    set.add(callback as (data: any) => void);

    // Return unsubscribe function
    return () => {
      set.delete(callback as (data: any) => void);
      if (set.size === 0) {
        listeners.delete(type);
      }
    };
  };

  // Compatibility status for App.vue (UPPERCASE)
  const status = computed(() => {
    switch (internalStatus.value) {
      case "CONNECTED":
        return "CONNECTED";
      case "CONNECTING":
        return "CONNECTING";
      default:
        return "DISCONNECTED";
    }
  });

  return {
    state: computed(() => ({
      status: internalStatus.value.toLowerCase() as "connected" | "disconnected" | "connecting",
      isConnected: internalStatus.value === "CONNECTED",
    })),
    isConnected: computed(() => internalStatus.value === "CONNECTED"),
    gameId: activeGameId,
    status,
    wsStatus, // raw UseWebSocket status
    listeners,

    connect,
    disconnect,
    sendMessage,
    onMessage,

    // Alias for compatibility if needed
    send: sendMessage,
  };
}

export const useGameSocket = createSharedComposable(_useGameSocket);

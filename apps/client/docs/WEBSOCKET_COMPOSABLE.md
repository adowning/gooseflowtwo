# useGameSocket - Robust WebSocket Composable

## Overview

`useGameSocket` is a composable that provides robust WebSocket connection management with configurable retries, authentication, and typesafe message handling for the Cashflow client.

## Features

- ✅ **Configurable retry logic** with exponential backoff and jitter
- ✅ **Cookie-based authentication** via Better Auth (uses localStorage token)
- ✅ **Typesafe commands** from `@cashflow/config/messaging.ts`
- ✅ **VueUse integration** using `@vueuse/core` for connection management
- ✅ **EventManager integration** - all WebSocket messages converted to platform events
- ✅ **Auto-connect on authentication** - connects when user logs in
- ✅ **Auto-disconnect on logout** - disconnects when user logs out
- ✅ **Comprehensive message protocol** adherence
- ✅ **Heartbeat/ping-pong** for connection health
- ✅ **Connection state management** with reactive state
- ✅ **Message handlers** for direct subscriptions to specific message types

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     Vue Component                               │
│                      useGameSocket()                          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│              WebSocketConnectionManager (Singleton)            │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  Vueuse useWebSocket()                                   │   │
│  │  - Auto connect/reconnect                                │   │
│  │  - Heartbeat management                                  │   │
│  │  - Connection state                                     │   │
│  └─────────────────────────────────────────────────────────┘   │
│                              │                                  │
│                              ▼                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  Message Routing                                        │   │
│  │  - Parse incoming messages                              │   │
│  │  - Emit to EventManager (ws:message:type)               │   │
│  │  - Call direct handlers (onMessage)                     │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    EventManager                                 │
│           (Platform-wide event bus)                            │
│  ws:message:deduct_credit                                      │
│  ws:message:increment_credit                                   │
│  ws:message:balance_update                                     │
│  ws:message:xp_increase                                        │
│  ...                                                           │
└─────────────────────────────────────────────────────────────────┘
```

## Basic Usage

### In a Vue Component

```vue
<script setup lang="ts">
import { useGameSocket } from "@/composables/useGameSocket";

const { state, isConnected, sendMessage, messages } = useGameSocket();

// Send a typed message
const sendPing = () => {
  sendMessage(messages.Ping, { timestamp: Date.now() });
};

// React to connection state
watch(isConnected, (connected) => {
  console.log("WebSocket connected:", connected);
});
</script>

<template>
  <div>
    <p>Connection status: {{ state.status }}</p>
    <p>Retry count: {{ state.retryCount }}</p>
    <button @click="sendPing">Send Ping</button>
  </div>
</template>
```

### Direct Message Handling

```vue
<script setup lang="ts">
import { useGameSocket } from "@/composables/useGameSocket";
import type { DeductCreditsType } from "@cashflow/config/messaging";

const { onMessage } = useGameSocket();

// Handle specific message types
const unsubscribe = onMessage<DeductCreditsType>("DEDUCT_CREDIT", (payload) => {
  console.log("Credits deducted:", payload);
  // Update your UI or store
});

// Cleanup when component unmounts
onUnmounted(() => {
  unsubscribe();
});
</script>
```

### Using EventManager

```vue
<script setup lang="ts">
import { useGameSocket } from "@/composables/useGameSocket";
import { useEventManager } from "@/composables/useEventManager";

const { eventManager } = useGameSocket();
const { on } = useEventManager();

// Listen for balance updates via EventManager
on("ws:message:balance_update", (payload) => {
  console.log("Balance updated:", payload);
});

// Listen for connection state changes
on("ws:connection:state", ({ status, isConnected }) => {
  console.log("Connection state changed:", status, isConnected);
});
</script>
```

## Configuration

### Default Configuration

```typescript
{
  url: 'ws://localhost:5173/ws/user?topics=user,gameplay,vip', // or from VITE_WEBSOCKET_URL
  retry: {
    maxAttempts: 10,
    initialDelayMs: 1000,
    maxDelayMs: 30000,
    retryOnClose: true
  },
  auth: {
    getAuthToken: () => localStorage.getItem('auth-store')?.accessToken,
    attachAs: 'query',
    queryParam: 'token'
  },
  autoConnect: true,
  heartbeatInterval: 30000
}
```

### Custom Configuration

```vue
<script setup lang="ts">
import { useGameSocket } from "@/composables/useGameSocket";

const { state, connect, disconnect } = useGameSocket({
  url: "wss://api.example.com/ws",
  retry: {
    maxAttempts: 5,
    initialDelayMs: 2000,
    maxDelayMs: 60000,
    retryOnClose: true,
  },
  autoConnect: false, // Manual connection
});

// Connect manually
connect();
</script>
```

## Available Message Types

All message types from `@cashflow/config/messaging.ts` are available:

### Balance & Credits

- `DEDUCT_CREDIT` - When credits are deducted (bet, purchase)
- `INCREMENT_CREDIT` - When credits are added (win, deposit)
- `BALANCE_UPDATE` - Generic balance update
- `INSUFFICIENT_FUNDS_BET` - When a bet fails due to insufficient funds

### XP & Leveling

- `XP_INCREASE` - When player earns XP with level up/rank up info

### Game Events

- `WIN_TO_HOLD` - Win to be held (before showing)
- `WIN_TO_SHOW` - Win to be displayed to player
- `GAME_RELOAD` - Instruct client to reload game

### Notifications

- `NOTIFICATION` - Server notification (info, warning, error)
- `ERROR` - Protocol-level error message

### Connection Health

- `PING` - Heartbeat ping
- `PONG` - Heartbeat pong response

### Chat

- `CHAT_MESSAGE` - Incoming chat message
- `USER_JOINED` - User joined room
- `USER_LEFT` - User left room

### Examples

#### Handle Deduct Credits

```typescript
const { onMessage, messages } = useGameSocket();

onMessage("DEDUCT_CREDIT", (payload: DeductCreditsType) => {
  console.log(`Deducted ${payload.decrementAmount} credits`);
  console.log(`Old balance: ${payload.oldCreditBalance}`);
  console.log(`New balance: ${payload.newCreditBalance}`);
});
```

#### Handle XP Increase

```typescript
onMessage("XP_INCREASE", (payload: XpIncreaseType) => {
  console.log(`XP increased by ${payload.xpEarned}`);
  console.log(`Level: ${payload.oldLevel} → ${payload.newLevel}`);
  if (payload.levelUp) {
    console.log(`🎉 Level up! Bonus: ${payload.levelUpBonus}`);
  }
});
```

#### Handle Win

```typescript
onMessage("WIN_TO_SHOW", (payload: WinToShowType) => {
  console.log(`Round ${payload.roundId} complete`);
  console.log(`Wager: ${payload.wagerAmount}, Win: ${payload.winAmount}`);
  console.log(`Balance: ${payload.oldCreditBalance} → ${payload.newCreditBalance}`);
});
```

## Connection State Management

```typescript
const { state, isConnected, status, retryCount, lastConnectedAt, lastError } = useGameSocket();

// Connection states: 'connecting' | 'connected' | 'disconnected' | 'reconnecting' | 'error'

watch(state, (currentState) => {
  console.log("State:", currentState.status);
  console.log("Is connected:", currentState.isConnected);
  console.log("Retry count:", currentState.retryCount);
  console.log("Last connected:", currentState.lastConnectedAt);
  console.log("Last error:", currentState.lastError);
});
```

## Sending Messages

### Using Typesafe Message Schemas

```typescript
import { useGameSocket } from "@/composables/useGameSocket";

const { sendMessage, messages } = useGameSocket();

// Join a room
sendMessage(messages.JoinRoom, { roomId: "blackjack-table-1" });

// Send chat message
sendMessage(messages.ChatMessage, {
  text: "Hello everyone!",
  roomId: "lobby",
});
```

### Connection Events

```typescript
const { eventManager } = useGameSocket();

// Listen for connection state changes
eventManager.on("ws:connection:state", ({ status, isConnected, error }) => {
  console.log("Status:", status);
  console.log("Connected:", isConnected);
  if (error) {
    console.error("Error:", error.message);
  }
});

// Listen for latency (pong response time)
eventManager.on("ws:latency", (latency) => {
  console.log(`WebSocket latency: ${latency}ms`);
});
```

## Integration with Stores

### Auth Store Integration

The WebSocket automatically connects when the user becomes authenticated:

```typescript
// stores/index.ts
import { appWebSocket } from "@/composables/useGameSocket";

export async function setupStore(app: any) {
  const authStore = useAuthStore();
  await authStore.initializeAuth();

  if (authStore.isAuthenticated) {
    appWebSocket.connect();
  } else {
    // Watch for authentication changes
    authStore.$subscribe((mutation, state) => {
      if (state.isAuthenticated) {
        appWebSocket.connect();
      } else if (!state.isAuthenticated) {
        appWebSocket.disconnect();
      }
    });
  }
}
```

### Store Event Listeners

```typescript
// stores/transaction.store.ts
import { useGameSocket } from "@/composables/useGameSocket";

export const useTransactionStore = defineStore("transaction", () => {
  const { eventManager } = useGameSocket();

  const initEventListeners = () => {
    // Listen for balance updates
    eventManager.on("ws:message:balance_update", (payload) => {
      // Update store state
      updateBalance(payload.newCreditBalance);
    });

    // Listen for credit deductions
    eventManager.on("ws:message:deduct_credit", (payload) => {
      // Create transaction record
      addTransaction({
        type: "debit",
        amount: payload.decrementAmount,
        balanceAfter: payload.newCreditBalance,
      });
    });
  };

  return { initEventListeners };
});
```

## API Reference

### Composable Return Values

| Property          | Type                                | Description                  |
| ----------------- | ----------------------------------- | ---------------------------- |
| `state`           | `Ref<WebSocketState>`               | Full connection state        |
| `isConnected`     | `Ref<boolean>`                      | Connection status            |
| `status`          | `Ref<string>`                       | Current status string        |
| `retryCount`      | `Ref<number>`                       | Current retry attempt count  |
| `lastConnectedAt` | `Ref<number \| null>`               | Timestamp of last connection |
| `lastError`       | `Ref<Error \| null>`                | Last error encountered       |
| `connect()`       | `() => void`                        | Connect to WebSocket         |
| `disconnect()`    | `() => void`                        | Disconnect from WebSocket    |
| `reconnect()`     | `() => void`                        | Force reconnect              |
| `sendMessage()`   | `<T>(schema, payload) => void`      | Send a typed message         |
| `onMessage()`     | `<T>(type, handler) => unsubscribe` | Subscribe to message type    |
| `onceMessage()`   | `<T>(type, handler) => void`        | Handle message once          |
| `eventManager`    | `IEventManagerService`              | EventManager instance        |
| `messages`        | `typeof Messages`                   | All message schemas          |

### WebSocketState Interface

```typescript
interface WebSocketState {
  status: "connecting" | "connected" | "disconnected" | "reconnecting" | "error";
  isConnected: boolean;
  retryCount: number;
  lastConnectedAt: number | null;
  lastError: Error | null;
}
```

## Error Handling

```vue
<script setup lang="ts">
import { useGameSocket } from "@/composables/useGameSocket";

const { state, lastError } = useGameSocket();

watch(lastError, (error) => {
  if (error) {
    console.error("WebSocket error:", error);
    // Show user-friendly message
    showErrorToast("Connection lost. Reconnecting...");
  }
});
</script>

<template>
  <div v-if="state.status === 'error'" class="error-banner">
    Connection error. Retrying... (attempt {{ state.retryCount }})
  </div>
</template>
```

## Best Practices

1. **Use EventManager for global events** - Most components should listen via EventManager
2. **Use onMessage for component-specific handling** - Only when you need direct access to payload
3. **Cleanup listeners** - Always unsubscribe from onMessage in onUnmounted
4. **Handle connection state** - Show UI feedback for connecting/reconnecting states
5. **Don't manually manage connection** - Let the composable handle it via auth state
6. **Use typesafe messages** - Always use message schemas from `@cashflow/config/messaging.ts`

## Environment Variables

```bash
# WebSocket URL (optional, defaults to current origin)
VITE_WEBSOCKET_URL=ws://localhost:3000/ws
```

## Troubleshooting

### Connection Fails

1. Check auth token exists in localStorage (key: `auth-store`)
2. Verify WebSocket URL is correct
3. Check browser console for error messages
4. Verify server WebSocket endpoint is running

### Messages Not Received

1. Verify EventManager listener names: `ws:message:<type_lower>`
2. Check message type matches exactly (case-sensitive)
3. Ensure component hasn't unmounted before message arrives

### Frequent Disconnections

1. Check retry configuration
2. Verify network stability
3. Check server heartbeat settings
4. Monitor `lastError` for specific issues

## Migration from Old Implementation

If you're migrating from the old `wsclient.ts` + `sync-manager.ts`:

1. **Remove old imports:**

   ```typescript
   // Remove
   import { createWsrClient } from "@/libs/wsclient";
   import { syncManager } from "@/libs/sync-manager";
   ```

2. **Use new composable:**

   ```typescript
   import { useGameSocket } from "@/composables/useGameSocket";

   const { eventManager, sendMessage, messages } = useGameSocket();
   ```

3. **Update message listeners:**

   ```typescript
   // Old: syncManager.deductCredits = (payload) => { ... }
   // New:
   eventManager.on('ws:message:deduct_credit', (payload) => { ... })
   // Or:
   onMessage('DEDUCT_CREDIT', (payload) => { ... })
   ```

4. **Update message sending:**
   ```typescript
   // Old: syncManager.sendDeductCredits(amount)
   // New:
   sendMessage(messages.DeductCredits, { decrementAmount: amount });
   ```

## Complete Example

```vue
<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from "vue";
import { useGameSocket } from "@/composables/useGameSocket";
import { useEventManager } from "@/composables/useEventManager";

const { state, sendMessage, messages, onMessage } = useGameSocket();
const { on, off } = useEventManager();

const balance = ref(0);
const latency = ref(0);
const messagesReceived = ref(0);

// Subscribe to balance updates via EventManager
on("ws:message:balance_update", (payload) => {
  balance.value = payload.newCreditBalance;
});

// Subscribe to latency
on("ws:latency", (ms) => {
  latency.value = ms;
});

// Direct message handler
const unsubscribe = onMessage("CHAT_MESSAGE", (payload) => {
  messagesReceived.value++;
  console.log("Chat message:", payload.text);
});

// Watch connection state
watch(
  () => state.status,
  (status) => {
    console.log("Connection status:", status);
  },
);

onUnmounted(() => {
  unsubscribe();
  off("ws:message:balance_update");
  off("ws:latency");
});
</script>

<template>
  <div>
    <div class="connection-status">
      <span
        :class="{
          connected: state.isConnected,
          connecting: state.status === 'connecting',
          reconnecting: state.status === 'reconnecting',
          error: state.status === 'error',
        }"
      >
        {{ state.status }}
      </span>
    </div>

    <div class="stats">
      <p>Balance: {{ balance }}</p>
      <p>Latency: {{ latency }}ms</p>
      <p>Messages received: {{ messagesReceived }}</p>
      <p>Retry count: {{ state.retryCount }}</p>
    </div>

    <div v-if="state.status === 'error'" class="error">
      Connection error: {{ state.lastError?.message }}
    </div>
  </div>
</template>

<style scoped>
.connected {
  color: green;
}
.connecting {
  color: orange;
}
.reconnecting {
  color: yellow;
}
.error {
  color: red;
}
</style>
```

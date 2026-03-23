// PATH: apps/client/src/composables/EventManager.ts
import type { EventHandler, EventPayloads } from "@cashflow/core/events";
import { EventBus } from "./bus";

// ============================================================================
// Singleton Export
// ============================================================================

// We export a CONST instance.
// Note: In a Nuxt SSR environment, you might want to provide this via a Plugin instead.
// For a standard Client-Side Vue/Vite app, this is safe and standard.
const instance = new EventBus();

export function useEventManager() {
  return {
    on: <K extends keyof EventPayloads>(event: K, handler: EventHandler<K>) =>
      instance.on(event, handler),

    emit: <K extends keyof EventPayloads>(event: K, payload: EventPayloads[K]) =>
      instance.emit(event, payload),

    off: <K extends keyof EventPayloads>(event: K, handler: EventHandler<K>) =>
      instance.off(event, handler),

    removeAllEvent: () => {
      instance.removeAllListeners();
    },
  };
}

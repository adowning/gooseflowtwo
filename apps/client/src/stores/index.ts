import { createPinia } from "pinia";
import { createPersistedState } from "pinia-plugin-persistedstate";
import { useAuthStore } from "./auth.store";

const pinia = createPinia();

import type { App } from "vue";

export async function setupStore(app: App) {
  pinia.use(
    createPersistedState({
      key: (storeKey) => `${storeKey}`,
      storage: localStorage,
    }),
  );

  app.use(pinia);

  const authStore = useAuthStore();

  await authStore.initializeAuth();

  if (authStore.isAuthenticated) {
    await authStore.refreshUserData();
  }

  // Initialize VIP store event listeners for XP updates
  // Must be called after WebSocket connects to receive events
  return pinia;
}

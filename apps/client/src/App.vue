<script setup lang="ts">
import { Fullscreen } from "@boengli/capacitor-fullscreen";
// import { getCurrentAppVersion } from './libs/updater'
import { Capacitor } from "@capacitor/core";
import { storeToRefs } from "pinia";
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import DefaultLayout from "@/layouts/DefaultLayout.vue";
import { useAuthStore } from "@/stores/auth.store";
import { useBonusStore } from "@/stores/bonus.store";
import { useGameStore } from "@/stores/game.store";
import { useImageLoadingStore } from "@/stores/imageLoading.store";
import { useGameSocket } from "./composables/useGameSocket";
import {
  doUpdate,
  getCurrentBundle,
  getDeviceId,
  getVersionCode,
  getVersionName,
  isNewBundleAvailable,
} from "./libs/updater";
import { useChatStore } from "./stores/chat.store";
import { useModalsStore } from "./stores/modal.store";
import { useStreamStore } from "./stores/stream.store";

const modalsStore = useModalsStore();
useStreamStore(); // Initialize the stream store to handle SSE events globally
// consumeEventStream()
const APP_CONFIG = {
  appId: "com.futex.cashflow",
  platform: "android",
  currentVersion: "1.0.0",
  serverUrl: window.location.origin,
};

const authStore = useAuthStore();
const imageLoadingStore = useImageLoadingStore();
const router = useRouter();
const chatStore = useChatStore();
const gameStore = useGameStore();
const bonusStore = useBonusStore();
const MIN_LOADING_DISPLAY_TIME_MS = 700;

const { isAuthenticated, userWithRelations, initialAuthCheckComplete } = storeToRefs(authStore);
const { areImagesLoading, initialScanPerformedOnView } = storeToRefs(imageLoadingStore);

const underlyingOperationsLoading = computed(() => {
  if (!initialAuthCheckComplete.value) return true;
  if (isAuthenticated.value && !userWithRelations.value) return true;
  if (!initialScanPerformedOnView.value) return true;
  if (areImagesLoading.value) return true;
  return false;
});

const { status } = useGameSocket();

const isConnected = computed(() => status.value === "CONNECTED");

const showLoaderDueToMinTime = ref(false);
let loadingStartTime: number | null = null;
let minTimeTimeoutId: ReturnType<typeof setTimeout> | null = null;

watch(
  underlyingOperationsLoading,
  (isLoadingNow, wasLoadingBefore) => {
    if (isLoadingNow && !wasLoadingBefore) {
      loadingStartTime = Date.now();
      showLoaderDueToMinTime.value = false;
      if (minTimeTimeoutId) {
        clearTimeout(minTimeTimeoutId);
        minTimeTimeoutId = null;
      }
    } else if (!isLoadingNow && wasLoadingBefore) {
      if (loadingStartTime) {
        const elapsedTime = Date.now() - loadingStartTime;
        if (elapsedTime < MIN_LOADING_DISPLAY_TIME_MS) {
          const remainingTime = MIN_LOADING_DISPLAY_TIME_MS - elapsedTime;
          showLoaderDueToMinTime.value = true;
          minTimeTimeoutId = setTimeout(() => {
            showLoaderDueToMinTime.value = false;
            minTimeTimeoutId = null;
          }, remainingTime);
        } else {
          showLoaderDueToMinTime.value = false;
        }
      }
      loadingStartTime = null;
    }
  },
  { immediate: true },
);
const platform = Capacitor.getPlatform();

onMounted(async () => {
  chatStore.setChatOpen(false);
  if (platform === "ios" || platform === "android") {
    try {
      await Fullscreen.activateImmersiveMode();
      console.log("Fullscreen enabled");
    } catch (error) {
      console.error("Error enabling fullscreen:", error);
    }
  }
});

watch(
  () => router.currentRoute.value,
  async (newRoute, oldRoute) => {
    if (newRoute.path !== oldRoute?.path || oldRoute === undefined) {
      console.log(`App.vue: Route changed to ${newRoute.path}. Checking images.`);
      imageLoadingStore.resetImageLoadingState();
      await nextTick();
      imageLoadingStore.trackImagesInView();
    }
    if (newRoute.path === "/home" && newRoute.path !== oldRoute?.path) {
      modalsStore.show = null;
    }

    if (newRoute.path !== oldRoute?.path && newRoute.path === "/home" && !isAuthenticated.value) {
      console.log("User is not authenticated. Redirecting to Login.");
      router.push({ name: "Login" });
    }
    if (newRoute.path === "/login" && isAuthenticated.value) {
      console.log("User is already authenticated. Redirecting to Home.");
      router.push({ name: "Home" });
    }
    if (isAuthenticated.value && initialAuthCheckComplete.value && newRoute.path === "/home") {
      console.log("Hydrating Stores.");
      const promises = [
        gameStore.dispatchGameBigWins(),
        bonusStore.fetchPlayerData(),

        // gameStore.dispatchGetAllGames(),
      ];
      await Promise.all(promises);

      // if (bonusStore.streakStatus?.canSpin || bonusStore.pendingRewards.length > 0) {
      //   modalsStore.open('bonus')
      // }

      if (platform === "ios" || platform === "android") {
        // console.log(getCurrentAppVersion())
        getDeviceId();
        console.log(await getCurrentBundle());
        console.log(await isNewBundleAvailable());
        console.log(await getVersionCode());
        console.log(await getVersionName());
        if (await isNewBundleAvailable()) {
          await doUpdate();
        }
      }
    }
  },
  { deep: true, immediate: true },
);

// watch(
//   initialAuthCheckComplete,
//   async (isDone) => {
//     if (isDone) {
//       try {
//         if (isAuthenticated.value) {
//           console.log("Hydrating Stores.")
//           const promises = [
//             gameStore.dispatchGameBigWins(),
//             gameStore.dispatchGetAllGames(),
//           ]
//           await Promise.all(promises)
//         }
//       } catch (e) {
//         console.error("Store hydration failed:", e)
//       }
//     } else {
//       disconnect()
//     }
//   },
//   { immediate: true }
// )
</script>

<template>
  <div id="app" class="onacona">
    <DefaultLayout>
      <div style="z-index: 999999; position: absolute; top: -2px; left: -2px; width: 25px">
        <img v-if="isConnected" src="/images/common/connection-high.webp" alt="on" />
        <img v-else src="/images/common/connection-off.webp" alt="off" />
      </div>
      <RouterView v-slot="{ Component, route }">
        <transition name="page-fade">
          <component :is="Component" :key="route.path" />
        </transition>
      </RouterView>
    </DefaultLayout>
  </div>

  <UpdateNotification
    :app-id="APP_CONFIG.appId"
    :platform="APP_CONFIG.platform"
    :current-version="APP_CONFIG.currentVersion"
    :server-url="APP_CONFIG.serverUrl"
  />
</template>

<style>
.page-fade-enter-active,
.page-fade-leave-active {
  transition: opacity 0.3s ease;
}

.page-fade-enter-from,
.page-fade-leave-to {
  opacity: 0;
}

#app {
  color: white;
  min-height: 100vh;
  width: 100vw;
  margin: 0;
  padding: 0;
  box-sizing: border-box;
  font-family: "Roboto", sans-serif;
  overflow: hidden;
}

.error-message {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  background-color: red;
  color: white;
  padding: 10px 20px;
  border-radius: 5px;
  z-index: 10000;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.fade-loader-enter-active,
.fade-loader-leave-active {
  transition: opacity 0.3s ease;
}

.fade-loader-enter-from,
.fade-loader-leave-to {
  opacity: 0;
}

:root {
  /* --maz-color-primary-50: hsl(210deg 100% 95%);
  --maz-color-primary-100: hsl(210deg 100% 87%);
  --maz-color-primary-200: hsl(210deg 100% 79%);
  --maz-color-primary-300: hsl(210deg 100% 71%);
  --maz-color-primary-400: hsl(210deg 100% 64%);
  --maz-color-primary: hsl(210deg 100% 56%);
  --maz-color-primary-600: hsl(210deg 79% 46%);
  --maz-color-primary-700: hsl(210deg 78% 36%);
  --maz-color-primary-800: hsl(210deg 79% 26%);
  --maz-color-primary-900: hsl(210deg 79% 17%);
  --maz-color-primary-alpha: hsl(210deg 100% 56% / 60%);
  --maz-color-primary-alpha-20: hsl(210deg 100% 56% / 20%);
  --maz-color-primary-alpha-10: hsl(210deg 100% 56% / 10%);
  --maz-color-primary-alpha-05: hsl(210deg 100% 56% / 05%);
  --maz-color-primary-contrast: hsl(0deg 0% 100%);

  --maz-color-secondary-50: hsl(164deg 65% 93%);
  --maz-color-secondary-100: hsl(164deg 66% 84%);
  --maz-color-secondary-200: hsl(164deg 66% 75%);
  --maz-color-secondary-300: hsl(164deg 66% 65%);
  --maz-color-secondary-400: hsl(164deg 66% 56%);
  --maz-color-secondary: hsl(164deg 76% 46%);
  --maz-color-secondary-600: hsl(164deg 76% 38%);
  --maz-color-secondary-700: hsl(164deg 77% 30%);
  --maz-color-secondary-800: hsl(164deg 77% 22%);
  --maz-color-secondary-900: hsl(164deg 77% 14%);
  --maz-color-secondary-alpha: hsl(164deg 76% 46% / 60%);
  --maz-color-secondary-alpha-20: hsl(164deg 76% 46% / 20%);
  --maz-color-secondary-alpha-10: hsl(164deg 76% 46% / 10%);
  --maz-color-secondary-alpha-05: hsl(164deg 76% 46% / 05%);
  --maz-color-secondary-contrast: hsl(0deg 0% 100%);

  --maz-color-info-50: hsl(188deg 53% 93%);
  --maz-color-info-100: hsl(188deg 54% 82%);
  --maz-color-info-200: hsl(188deg 53% 72%);
  --maz-color-info-300: hsl(188deg 53% 61%);
  --maz-color-info-400: hsl(188deg 53% 51%);
  --maz-color-info: hsl(188deg 78% 41%);
  --maz-color-info-600: hsl(188deg 78% 34%);
  --maz-color-info-700: hsl(188deg 78% 26%);
  --maz-color-info-800: hsl(188deg 78% 19%);
  --maz-color-info-900: hsl(188deg 77% 12%);
  --maz-color-info-alpha: hsl(188deg 78% 41% / 60%);
  --maz-color-info-alpha-20: hsl(188deg 78% 41% / 20%);
  --maz-color-info-alpha-10: hsl(188deg 78% 41% / 10%);
  --maz-color-info-alpha-05: hsl(188deg 78% 41% / 05%);
  --maz-color-info-contrast: hsl(0deg 0% 100%);

  --maz-color-success-50: hsl(80deg 63% 94%);
  --maz-color-success-100: hsl(80deg 61% 85%);
  --maz-color-success-200: hsl(80deg 60% 76%);
  --maz-color-success-300: hsl(80deg 61% 68%);
  --maz-color-success-400: hsl(80deg 61% 59%);
  --maz-color-success: hsl(80deg 61% 50%);
  --maz-color-success-600: hsl(80deg 61% 41%);
  --maz-color-success-700: hsl(80deg 60% 33%);
  --maz-color-success-800: hsl(80deg 60% 24%);
  --maz-color-success-900: hsl(80deg 61% 15%);
  --maz-color-success-alpha: hsl(80deg 61% 50% / 60%);
  --maz-color-success-alpha-20: hsl(80deg 61% 50% / 20%);
  --maz-color-success-alpha-10: hsl(80deg 61% 50% / 10%);
  --maz-color-success-alpha-05: hsl(80deg 61% 50% / 05%);
  --maz-color-success-contrast: hsl(210deg 8% 14%);

  --maz-color-warning-50: hsl(40deg 100% 95%);
  --maz-color-warning-100: hsl(40deg 97% 88%);
  --maz-color-warning-200: hsl(40deg 98% 81%);
  --maz-color-warning-300: hsl(40deg 97% 73%);
  --maz-color-warning-400: hsl(40deg 98% 66%);
  --maz-color-warning: hsl(40deg 97% 59%);
  --maz-color-warning-600: hsl(40deg 68% 49%);
  --maz-color-warning-700: hsl(40deg 67% 38%);
  --maz-color-warning-800: hsl(40deg 68% 28%);
  --maz-color-warning-900: hsl(40deg 67% 18%);
  --maz-color-warning-alpha: hsl(40deg 97% 59% / 60%);
  --maz-color-warning-alpha-20: hsl(40deg 97% 59% / 20%);
  --maz-color-warning-alpha-10: hsl(40deg 97% 59% / 10%);
  --maz-color-warning-alpha-05: hsl(40deg 97% 59% / 05%);
  --maz-color-warning-contrast: hsl(217deg 19% 27%);

  --maz-color-danger-50: hsl(1deg 100% 96%);
  --maz-color-danger-100: hsl(1deg 100% 91%);
  --maz-color-danger-200: hsl(2deg 100% 86%);
  --maz-color-danger-300: hsl(1deg 100% 81%);
  --maz-color-danger-400: hsl(1deg 100% 76%);
  --maz-color-danger: hsl(1deg 100% 71%);
  --maz-color-danger-600: hsl(1deg 58% 58%);
  --maz-color-danger-700: hsl(1deg 41% 46%);
  --maz-color-danger-800: hsl(1deg 42% 34%);
  --maz-color-danger-900: hsl(1deg 41% 21%);
  --maz-color-danger-alpha: hsl(1deg 100% 71% / 60%);
  --maz-color-danger-alpha-20: hsl(1deg 100% 71% / 20%);
  --maz-color-danger-alpha-10: hsl(1deg 100% 71% / 10%);
  --maz-color-danger-alpha-05: hsl(1deg 100% 71% / 05%);
  --maz-color-danger-contrast: hsl(0deg 0% 100%);

  --maz-color-white: hsl(0deg 0% 100%);
  --maz-color-white-contrast: hsl(0deg 0% 0%);

  --maz-color-black: hsl(0deg 0% 0%);
  --maz-color-black-contrast: hsl(0deg 0% 100%);

  --maz-color-text-light: hsl(0deg 0% 85%);
  --maz-color-muted-light: hsl(0deg 0% 0% / 54%);

  --maz-color-text-dark: #f805af;
  --maz-color-muted-dark: #f805af79;

  --maz-bg-overlay: hsl(0deg 0% 0% / 30%);

  --maz-bg-color-light-lighter: hsl(0deg 0% 97%);
  --maz-bg-color-light-light: hsl(0deg 0% 94%);
  --maz-bg-color-light: hsl(0deg 0% 100%);
  --maz-bg-color-light-dark: hsl(0deg 0% 91%);
  --maz-bg-color-light-darker: hsl(0deg 0% 88%);

  --maz-bg-color-dark-lighter: #7133f7;
  --maz-bg-color-dark-light: #662fe1;
  --maz-bg-color-dark: #0e0449;
  --maz-bg-color-dark-dark: #0e1246;
  --maz-bg-color-dark-darker: #080b2a;

  --maz-border-color: hsl(220deg 13.04% 90.98%);
  --maz-border-width: 0.063rem;
  --maz-border-radius: 2rem;
  --maz-font-family: system-ui, -apple-system, blinkmacsystemfont, 'Segoe UI', roboto, oxygen, ubuntu, cantarell, 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif; */
}
</style>

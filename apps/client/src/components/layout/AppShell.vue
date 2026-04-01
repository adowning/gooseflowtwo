<script setup lang="ts">
import RewardsToast from '@/components/rewards/RewardsToast.vue'
import { useLayoutVisibility } from '@/composables/useLayoutVisibility'
import { useMonitor } from '@/composables/useMonitor'
import { useGameStore } from '@/stores/game.store'
import ChatView from '@/views/chat/ChatView.vue'

const { isMobile } = useMonitor()
const { shouldShowNavigation, isFullscreenRoute } = useLayoutVisibility()
const gameStore = useGameStore()
</script>

<template>
  <!-- Desktop Layout - Centered container with decorative wrapper -->
  <div v-if="!isMobile" class="desktop-wrapper" :class="{ 'landscape-mode': !gameStore.isPortrait && (gameStore.isGameLoading || gameStore.isPlaying) }">
    <div class="if-wrapper" :class="{ 'landscape-mode': !gameStore.isPortrait && (gameStore.isGameLoading || gameStore.isPlaying) }">
      <div style="display: inline-block; width: auto; margin: 0 auto; position: relative; border: 0px solid black; border-radius: 10px">
        <div class="scale-container">
          <div class="app-content" :class="{ 'landscape-mode': !gameStore.isPortrait && (gameStore.isGameLoading || gameStore.isPlaying) }">
            <ShowToasts />
            <RewardsToast />
            <TopBar v-if="shouldShowNavigation && !isFullscreenRoute" />
            <slot />
            <ChatView />
            <FooterBar v-if="shouldShowNavigation && !isFullscreenRoute" />
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Mobile Layout - Full viewport, no decorative wrapper -->
  <div v-else class="mobile-section" :class="{ 'fullscreen-mode': isFullscreenRoute }">
    <ShowToasts />
    <RewardsToast />
    <TopBar v-if="shouldShowNavigation && !isFullscreenRoute" />
    <div v-if="!isFullscreenRoute" class="nav-spacer" />
    <div class="slot-container" :class="{ 'fullscreen-slot': isFullscreenRoute }">
      <slot />
    </div>
    <div v-if="!isFullscreenRoute" class="footer-spacer" />
    <ChatView v-if="!isFullscreenRoute" />

    <FooterBar v-if="shouldShowNavigation && !isFullscreenRoute" />
  </div>
</template>

<style scoped>
/* Import Roboto font */
@import url('https://fonts.googleapis.com/css2?family=Roboto:wght@400;700;900&display=swap');

/*
 * Desktop Wrapper - Full width, full screen background
 */
.desktop-wrapper {
  background-color: #06064f;
  background-image: url('https://www.bigfishcasino.com/_next/static/media/skyline.ca46c0a5.jpeg'), linear-gradient(rgb(0, 0, 60), rgb(7, 7, 84));
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  background-attachment: fixed;
  min-height: 100vh;
  min-width: 100vw;
  margin: 0;
  padding: 0;
  box-sizing: border-box;
  font-family: 'Roboto', sans-serif;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 3.75vh;
}

.desktop-wrapper.landscape-mode {
  align-items: center;
  padding-top: 0;
}

/*
 * ifWrapper - 1200px wide container, centered
 * Contains the centered app/iframe
 */
.if-wrapper {
  background-image: url('/images/frosted_glass.webp');
  height: 75vh;
  width: 47.81vh;
  display: flex;
  align-items: start;
  justify-content: start;
  -webkit-text-size-adjust: 100%;
  tab-size: 4;
  font-feature-settings: normal;
  font-variation-settings: normal;
  -webkit-tap-highlight-color: transparent;
  line-height: inherit;
  -webkit-font-smoothing: antialiased;
  --tw-bg-opacity: 1;
  width: 90%;
  box-sizing: border-box;
  display: block;
  vertical-align: top;
  border: 1px solid rgb(107, 121, 205);
  border-radius: 30px;
  box-shadow: rgba(0, 0, 0, 0.8) 0px 0px 24px 0px;
}

.if-wrapper.landscape-mode {
  height: auto;
  width: auto;
  max-width: 95vw;
}

/*
 * scaleContainer - Black background container with shadow
 */
.scale-container {
  display: inline-block;
  width: auto;
  margin: 0 auto;
  position: relative;
  background: black;
  box-shadow: rgb(51, 51, 51) 0px 5px 50px;
  transform-origin: left top;
  overflow: hidden;
}

/*
 * App Content - 480x720 matching canvas dimensions
 */
.app-content {
  aspect-ratio: 480/720;
  overflow: hidden;
  height: 75vh;
  background-image: url('/images/starsbg.webp');
  background-size: 100% 100%;
  background-origin: border-box;
  background-position: center;
  background-repeat: no-repeat;
  background-color: #0a0a2e;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
}

.app-content.landscape-mode {
  aspect-ratio: 16 / 9;
  width: 854px;
  max-width: 90vw;
  height: auto;
}

.mobile-viewport {
  /* 1. Force Height */
  /* height: 85vh; */
  background-image: url('/images/starsbg.webp');
  background-size: cover;
  background-position: center;
  /* 2. Force Width explicitly based on height (85 * 9/16 = ~47.8) */
  width: 47.81vh;

  /* 3. Center it */
  margin: 0 auto;

  /* 4. Ensure it sits on top and doesn't stretch */
  position: relative;
  display: block;

  /* 5. Cut off anything that tries to stick out */
  overflow: hidden;

  /* Optional: Add a border so you can see the frame while debugging */
}

/*
 * Mobile Section - Full viewport layout
 */
.mobile-section {
  background-image: url('/images/starsbg.webp');
  background-size: cover;
  background-position: center;
  min-height: 100dvh;
  font-family: 'Roboto', sans-serif;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: start;
  margin: auto;
  padding: 0;
  position: relative;
  width: 100vw;
  height: 100dvh;
  overflow: hidden;
}

/* Spacer for TopBar height */
.nav-spacer {
  min-height: 64px;
}

/* Spacer for FooterBar height on mobile */
.footer-spacer {
  min-height: 40px;
}

/* Slot container */
.slot-container {
  flex: 1;
  position: relative;
  overflow: hidden;
  width: 100%;
}

/* Fullscreen mode - no scroll */
.slot-container.fullscreen-slot {
  overflow: hidden;
}

/* Fullscreen mode for mobile section */
.mobile-section.fullscreen-mode {
  overflow: hidden;
}
</style>

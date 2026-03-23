<script setup lang="ts">
import { onMounted, ref } from "vue";

// DEBUG: Diagnostic logging for black screen issue

const props = withDefaults(
  defineProps<{
    gameName: string;
    token: string;
    lobbyUrl?: string;
    currency?: string;
    language?: string;
    channel?: "desktop" | "mobile";
    mode?: "real" | "demo";
  }>(),
  {
    lobbyUrl: () => "/",
    currency: "USD",
    language: "en",
    channel: "mobile",
    mode: "real",
  },
);
const afterLoad = ref(false);
const bet = ref("0");
const win = ref("0");

const isLoading = ref(true);

// Generate the HTML content for the iframe

const emit = defineEmits(["load", "ready"]);

function onFrameLoad() {
  console.log("[RelaxGameLoader] Iframe loaded");
  isLoading.value = false;
  emit("load");
}

onMounted(() => {
  console.log("[RelaxGameLoader] Component mounted, iframe will load game");
});
</script>

<template>
  <div class="games-container">
    <!-- <TopBar class="topbar-overlay" /> -->
    <iframe
      class="game-iframe"
      :src="`https://relax.cashflowcasino.com/casino/games-mt/${props.gameName}/index.html?channel=web&gameid=${props.gameName}&moneymode=fun&jurisdiction=MT&partnerid=1&&apex=1&gameurl=https%3A%2F%2Fd2drhksbtcqozo.cloudfront.net%2Fcasino%2Flauncher.html`"
      allow="
        autoplay;
        fullscreen;
        clipboard-write;
        gamepad;
        picture-in-picture;
        accelerometer;
        gyroscope;
      "
      allowfullscreen
      frameborder="0"
      scrolling="no"
      @load="onFrameLoad"
    />
    <GameBar class="topbar-overlay" />
    <BottomBarGame
      v-if="afterLoad"
      class="bottombar-overlay"
      :bet="bet"
      :win="win"
      height="10px"
      :show-content="false"
    />

    <!-- <iframe
      ref="gameFrame"
      class="game-iframe"
      :src="iframeBlobUrl"
      allow="autoplay; fullscreen; clipboard-write; gamepad; picture-in-picture; accelerometer; gyroscope"
      allowfullscreen
      frameborder="0"
      scrolling="no"
      @load="onFrameLoad"
    /> -->
  </div>
</template>

<style scoped>
.topbar-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  z-index: 100;
}
.bottombar-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  z-index: 100;
}
.games-container {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
}
.game-iframe {
  background: transparent;
  width: 100%;
  height: 100%;
  min-height: 100%;
  border: none;
  position: relative;
  overflow: hidden;
  display: block;
}
.topbar-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  z-index: 100;
}
</style>

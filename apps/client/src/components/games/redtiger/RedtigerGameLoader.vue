<script setup lang="ts">
import { onMounted, ref } from "vue";

// DEBUG: Diagnostic logging for black screen issue

const props = withDefaults(
  defineProps<{
    gameName: string;
    token: string;
    gameUrl: string;
    lobbyUrl?: string;
    currency?: string;
    language?: string;
    channel?: "desktop" | "mobile";
    mode?: "real" | "demo";
    rgsApiBase?: string;
  }>(),
  {
    lobbyUrl: () => "/",
    currency: "USD",
    language: "en",
    channel: "mobile",
    mode: "real",
    rgsApiBase: "https://rgs-demo.hacksawgaming.com/api",
  },
);

const isLoading = ref(true);
const gameUrl = props.gameUrl;

const emit = defineEmits(["load", "ready"]);

function onFrameLoad() {
  console.log("[RedTigerGameLoader] Iframe loaded");
  isLoading.value = false;

  emit("load");
}
const afterLoad = ref(false);
const bet = ref<string>("0");
const win = ref<string>("0");
onMounted(() => {
  console.log("[RedTigerGameLoader] Component mounted, iframe will load game");
});
</script>

<template>
  <div class="games-container">
    <!-- <TopBar class="topbar-overlay" /> -->
    <iframe
      class="game-iframe"
      :src="gameUrl"
      allow="autoplay; clipboard-write; gamepad; picture-in-picture; accelerometer; gyroscope"
      frameborder="0"
      scrolling="no"
      @load="onFrameLoad"
    />
  </div>
  <GameBar class="topbar-overlay" />
  <BottomBarGame
    v-if="afterLoad"
    class="bottombar-overlay"
    :bet="bet"
    :win="win"
    height="10px"
    :show-content="false"
  />
</template>

<style scoped>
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

  position: absolute;
  /* top: 30px; */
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

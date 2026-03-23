<script setup lang="ts">
import { storeToRefs } from "pinia";
import { onMounted } from "vue";
import { useMonitor } from "@/composables/useMonitor";
import { useGameStore } from "@/stores/game.store";
import { useModalsStore } from "@/stores/modal.store";

const { isMobile } = useMonitor();
const gameStore = useGameStore();
const modalsStore = useModalsStore();
const { allGames, bigWinSpins } = storeToRefs(gameStore);

onMounted(async () => {
  // Ensure any lingering modals (e.g. from game session) are closed when returning to home
  modalsStore.close();

  if (allGames.value.length === 0) {
    await gameStore.dispatchGetAllGames(1, 75);
  }
  if (bigWinSpins.value.length === 0) {
    await gameStore.dispatchGameBigWins();
  }
});

// Handle scroll events from FilterBar
</script>
<template>
  <div class="relative w-full flex flex-col grow">
    <BackGround />
    <div class="flex flex-col grow w-full justify-between relative z-10">
      <LiveWin v-if="bigWinSpins !== undefined && bigWinSpins?.length > 0" />
      <!-- <div v-if="bigWinSpins !== undefined && bigWinSpins?.length > 0 && isMobile" class="h-[1.75vh]" /> -->

      <div class="flex flex-col">
        <GameCarousel
          v-if="allGames !== undefined && allGames?.length > 0"
          :style="`${isMobile ? 'margin-top: 0px' : 'margin-top: 0px'}`"
        />
      </div>

      <div
        class="flex flex-col grow"
        :class="`${isMobile ? 'justify-center' : 'mt-2 justify-start'}`"
      >
        <!-- <div v-if="isMobile" class="flex flex-col min-h-[8vh] justify center"></div> -->
        <AdCarousel style="margin-top: 0px" />
        <!-- <div v-if="!isMobile" class="h-[4vh]" /> -->
        <!-- <div v-if="isMobile" class="h-[1vh] flex grow-1" /> -->
      </div>
    </div>
  </div>
</template>

```
<script setup lang="ts">
import { computed } from "vue"; // 'ref' was unused and removed
import { useGameStore } from "@/stores/game.store";
import LiveWinItem from "./LiveWinItem.vue";

const gameStore = useGameStore();
const sourceWinners = computed(() => gameStore.bigWinSpins || []);
let x = 0;
const mappedWinners = computed(() =>
  sourceWinners.value.map((item: any) => ({
    id: x++,
    imageUrl: `https://images.cashflowcasino.com/${item.gameName}.webp`,
    gameName: item.gameName,
    name: item.playerName,
    amount: item.creditsWon?.toString() ?? "0",
    location: "Anytown, USA",
    timestamp: item.createdAt,
  })),
);

const contentFilledWinners = computed(() => {
  const minItemsToFill = 10; // A reasonable minimum to ensure the container width is always exceeded.
  const winnersList = mappedWinners.value;
  if (!winnersList.length) return [];
  const newWinnerList = [];
  while (newWinnerList.length < minItemsToFill) {
    newWinnerList.push(...winnersList);
  }
  return newWinnerList;
});

const displayWinners = computed(() => {
  return [...contentFilledWinners.value, ...contentFilledWinners.value];
});
</script>

<template>
  <div
    v-if="displayWinners.length > 10"
    class="marquee-container w-full overflow-hidden relative group"
  >
    <ul class="marquee-content flex list-none m-0 p-0 will-change-transform gap-2">
      <LiveWinItem
        v-for="winner in displayWinners"
        :key="Math.random() + winner.id"
        :winner="winner"
        style="max-width: 280px"
      />
    </ul>
  </div>
</template>

<style scoped>
.marquee-container {
  -webkit-mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent);
  mask-image: linear-gradient(to right, transparent, black 10%, black 90%, transparent);
  margin-top: 0px;
}

.marquee-content {
  display: inline-flex;
  flex-wrap: nowrap;
  animation: scroll-left 95s linear infinite;
}

@keyframes scroll-left {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(-50%);
  }
}
</style>

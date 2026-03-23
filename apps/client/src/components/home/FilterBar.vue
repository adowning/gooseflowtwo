<script lang="ts" setup>
import { storeToRefs } from "pinia";
import { ref } from "vue";
import { useGameStore } from "@/stores/game.store";

const gameStore = useGameStore();
const { gameFilterText } = storeToRefs(gameStore);

const display = ref(true);
const shakeIt = ref(false);

// Define emits for carousel scrolling
const emit = defineEmits<{
  scrollLeft: [];
  scrollRight: [];
}>();

// Handle arrow clicks
const handleScrollLeft = () => {
  emit("scrollLeft");
};

const handleScrollRight = () => {
  emit("scrollRight");
};

const setFilter = (category: string) => {
  gameStore.setGameFilterText(category);
};
</script>

<template>
  <div class="flex flex-row justify-center pt-6 w-full">
    <div
      v-show="display"
      class="animate__animated animate__slideInUp flex"
      style="
        background-color: white !important;
        z-index: 21;
        background-repeat: no-repeat;
        background-color: transparent;
        justify-content: center;
        max-height: 40px;
        align-items: center;
      "
    >
      <img
        src="/images/filterbar/side-arrow-prev.avif"
        class="pr-5 flex cursor-pointer"
        style="text-align: center"
        @click="handleScrollLeft"
      />
      <div
        class="animate__animated animate__slideInUp bottomDropper ml-3 flex p-0 cursor-pointer"
        :class="{ 'filter-active': gameFilterText === '' }"
        @click="setFilter('')"
      >
        <AllIcon :shake="shakeIt" :active="gameFilterText === ''" />
      </div>
      <div
        class="animate__animated animate__slideInUp bottomDropper flex p-0 cursor-pointer"
        :class="{ 'filter-active': gameFilterText === 'fish' }"
        @click="setFilter('fish')"
      >
        <FishIcon :shake="shakeIt" :active="gameFilterText === 'fish'" />
      </div>
      <div
        class="animate__animated animate__slideInUp bottomDropper flex p-0 cursor-pointer"
        :class="{ 'filter-active': gameFilterText === 'slots' }"
        @click="setFilter('slots')"
      >
        <SlotsIcon :shake="shakeIt" :active="gameFilterText === 'slots'" />
      </div>
      <div
        class="animate__animated animate__slideInUp bottomDropper flex justify-center align-middle"
      />
      <img
        src="/images/filterbar/side-arrow.avif"
        class="ml-0 pl-0 flex cursor-pointer"
        style="text-align: center"
        @click="handleScrollRight"
      />
    </div>
  </div>
</template>

<style scoped>
.bottomDropper {
  --animate-duration: 0.3s;
}

.div --active {
  background-color: transparent;
}

.div --active {
  background-color: transparent;
  margin-top: 5px;
}

.van-tabbar {
  height: 42px;
  font-family: "bungeecolor";
}
</style>

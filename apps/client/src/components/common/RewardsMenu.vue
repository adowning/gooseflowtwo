<template>
  <div
    id="menu"
    class="absolute bottom-0 left-0 right-0 h-[90%] bg-[#161740] backdrop-blur-md z-40 flex flex-col animate__animated animate__fadeInUp animate__faster transition-transform duration-800 ease-in-out"
    :class="{ 'translate-y-full': !isOpen }"
  >
    <!-- Menu Header -->
    <div
      class="flex-shrink-0 flex justify-between items-center p-3 border-b border-gray-700 bg-black/20"
    >
      <h2 class="text-white text-lg font-bold flex items-center">
        Available Rewards
        <span class="ml-2 bg-pink-500 text-white text-xs font-bold px-2 py-1 rounded-full">11</span>
      </h2>
      <button class="text-gray-400 hover:text-white transition-colors" @click="closeMenu">
        <svg
          class="w-6 h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M6 18L18 6M6 6l12 12"
          ></path>
        </svg>
      </button>
    </div>
    <!-- Menu List -->
    <div class="flex-grow overflow-y-auto px-3 menu-list divide-y divide-gray-700/50">
      <!-- List items based on your screenshot -->
      <div class="flex items-center justify-between py-3">
        <div class="flex items-center">
          <img
            src="https://placehold.co/32x32/facc15/000000?text=🏆"
            class="w-8 h-8 mr-3 rounded"
          />
          <div>
            <p class="text-white font-semibold text-sm">Complete tasks and earn rewards!</p>
            <p class="text-yellow-400 text-xs font-bold">💰 50,000</p>
          </div>
        </div>
        <button
          class="bg-pink-500 hover:bg-pink-600 text-white font-bold py-1 text-sm rounded-full transition-colors w-24 flex-shrink-0"
        >
          START
        </button>
      </div>
      <div class="flex items-center justify-between py-3">
        <div class="flex items-center">
          <img
            src="https://placehold.co/32x32/fca5a5/000000?text=🎁"
            class="w-8 h-8 mr-3 rounded"
          />
          <div>
            <p class="text-white font-semibold text-sm">Log in daily</p>
            <p class="text-gray-400 text-xs">Get guaranteed free rewards</p>
          </div>
        </div>
        <button
          class="bg-pink-500 hover:bg-pink-600 text-white font-bold py-1 text-sm rounded-full transition-colors w-24 flex-shrink-0"
        >
          CLAIM
        </button>
      </div>
      <div class="flex items-center justify-between py-3">
        <div class="flex items-center">
          <img
            src="https://placehold.co/32x32/818cf8/000000?text=🎰"
            class="w-8 h-8 mr-3 rounded"
          />
          <div>
            <p class="text-gray-400 text-xs uppercase">Game of the week</p>
            <p class="text-white font-semibold text-sm">The Big Race: Hold 'N' Link</p>
          </div>
        </div>
        <button
          class="bg-pink-500 hover:bg-pink-600 text-white font-bold py-1 text-sm rounded-full transition-colors w-24 flex-shrink-0"
        >
          PLAY
        </button>
      </div>
      <div class="flex items-center justify-between py-3">
        <div class="flex items-center">
          <img
            src="https://placehold.co/32x32/fcd34d/000000?text=🏁"
            class="w-8 h-8 mr-3 rounded"
          />
          <div>
            <p class="text-white font-semibold text-sm">Race: Neon Trail</p>
            <p class="text-gray-400 text-xs">Split the Grand Prize</p>
          </div>
        </div>
        <button
          class="bg-pink-500 hover:bg-pink-600 text-white font-bold py-1 text-sm rounded-full transition-colors w-24 flex-shrink-0"
        >
          PLAY
        </button>
      </div>
      <div class="flex items-center justify-between py-3">
        <div class="flex items-center">
          <img
            src="https://placehold.co/32x32/a78bfa/000000?text=🎡"
            class="w-8 h-8 mr-3 rounded"
          />
          <div>
            <p class="text-white font-semibold text-sm">Funrize Wheel</p>
            <p class="text-gray-400 text-xs">Max win 💰 220,000</p>
          </div>
        </div>
        <button
          class="bg-pink-500 hover:bg-pink-600 text-white font-bold py-1 text-sm rounded-full transition-colors w-24 flex-shrink-0"
        >
          SPIN
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";

const { emit, on, off } = useEventManager();
const componentId = Symbol("RewardsMenu"); // Unique ID for this component instance

const isOpen = ref(true);

// Emits an event to close the menu
const closeMenu = () => {
  emit("rewardsMenuOpen", false);
};

// Toggles the menu's visibility based on the 'rewardsOpen' event
const handleOpen = (payload: boolean) => {
  isOpen.value = payload;
};

onMounted(() => {
  on("rewardsMenuOpen", handleOpen, componentId);
});

onBeforeUnmount(() => {
  // Clean up listener to prevent memory leaks
  off("rewardsMenuOpen", componentId);
});
</script>

<style scoped>
/* Custom scrollbar for the menu list */
.menu-list::-webkit-scrollbar {
  width: 4px;
}

.menu-list::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
}

.menu-list::-webkit-scrollbar-thumb {
  background: #f472b6;
  border-radius: 2px;
}
</style>

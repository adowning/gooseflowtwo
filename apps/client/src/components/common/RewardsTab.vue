<template>
  <div
    v-if="showTab"
    id="rewards-tab"
    class="group cursor-pointer absolute bottom-22 right-0 z-20 bg-gradient-to-t from-[#2f1bab] to-[#5554f9] rounded-l-2xl shadow-lg flex flex-col items-center justify-center p-1"
    @click="openMenu"
  >
    <!-- Wrapper to position the badge relative to the image -->
    <div class="relative">
      <!-- The gift box image, wobbling -->
      <img
        ref="rewardImage"
        src="https://funrize.com/cdn-cgi/image/q=75,onerror=redirect,f=avif,w=84,h=84/nuxt-img/reward-header.webp"
        alt="Reward Box"
        class="h-10 w-10 pl-1 pt-1 transition-transform duration-300 group-hover:scale-110 animate__animated"
      />
      <!-- Notification counter badge -->
      <div
        class="absolute top-0 right-0 ml-8 bg-pink-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold border-1 border-white"
        style="transform: translateX(7px)"
      >
        11
      </div>
    </div>
    <!-- Rewards Label -->
    <span class="text-white font-bold fugazone tracking-tighter text-xs uppercase ml-1 mt-1"
      >Rewards</span
    >
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { useEventManager } from "@/composables/useEventManager";

const { emit, on, off } = useEventManager();

const showTab = ref(true);
const rewardImage = ref<HTMLImageElement | null>(null);
let animationTimeout: number;
const componentId = Symbol("RewardsTab"); // Unique ID for this component instance

// Emits an event to open the rewards menu
const openMenu = () => {
  emit("rewardsMenuOpen", true);
};

// Toggles the visibility of this tab based on the 'hideBars' event
const handleHide = (payload: boolean) => {
  showTab.value = !payload;
};

// Creates a manual animation loop with a delay
const startWobbleLoop = () => {
  if (!rewardImage.value) return;

  clearTimeout(animationTimeout);
  rewardImage.value.classList.add("animate__swing");

  const onAnimationEnd = () => {
    if (rewardImage.value) {
      rewardImage.value.classList.remove("animate__swing");
    }
    // Wait 2 seconds before the next animation
    animationTimeout = window.setTimeout(startWobbleLoop, 2000);
  };

  rewardImage.value.addEventListener("animationend", onAnimationEnd, {
    once: true,
  });
};

onMounted(() => {
  on("hideBars", handleHide, componentId);
  // Ensure the element is rendered before starting the animation
  nextTick(() => {
    startWobbleLoop();
  });
});

onBeforeUnmount(() => {
  // Clean up listener and timeout to prevent memory leaks
  off("hideBars", componentId);
  clearTimeout(animationTimeout);
});
</script>

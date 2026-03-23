<script setup lang="ts"></script>

<template>
  <div
    class="relative mt-6 flex-shrink-0 w-[100%] max-w-sm mx-auto bg-gradient-to-br from-[#23003c] to-[#151531] rounded-2xl p-2 text-center shadow-lg"
  >
    <div class="relative w-full max-w-sm mx-auto aspect-square rounded-2xl">
      <img
        src="https://images.cashflowcasino.com/frvip/status-portal-scene.webp"
        alt="Portal Scene"
        class="absolute inset-0 bottom--12 pt-30 px4 w-full h-full object-contain rounded-2xl"
      />

      <img
        src="https://images.cashflowcasino.com/frvip/particles-1.webp"
        alt="Particles"
        class="absolute inset-0 w-2/3 left-[14%] h-full object-contain mix-blend-screen opacity-50 animate-pulse"
      />
      <img
        src="https://images.cashflowcasino.com/frvip/particles-2.webp"
        alt="Particles"
        class="absolute inset-0 w-2/3 h-full left-[18%] object-contain mix-blend-screen opacity-50 animate-spin-slow"
      />

      <div
        class="absolute mb-12 inset-0 flex items-center justify-center animate__animated animate__zoomIn"
      >
        <img
          src="https://images.cashflowcasino.com/frvip/blocked.webp"
          alt="Content Locked"
          class="w-2/5 animate-hover"
        />
      </div>
      <div class="relative inline-block mb-4">
        <h3 class="text-6xl font-bold ocanoca text-gold" style="color: gold">Bronze</h3>
        <p class="text-lg text-gray-400">Level 1</p>
        <div class="mt-12 grid grid-cols-4 gap-2" style="margin-top: 240px">
          <div class="flex flex-col items-center">
            <img
              src="https://images.cashflowcasino.com/frvip/wheel-bronze.webp"
              alt="Coins Icon"
              class="w-10 h-10 mb-1"
            />
            <p class="text-xs text-gray-300">up to</p>
            <p class="text-sm font-semibold text-white">$ 5.00</p>
          </div>
          <div class="flex flex-col items-center">
            <img
              src="https://images.cashflowcasino.com/frvip/spin.webp"
              alt="Clover Icon"
              class="w-10 h-10 mb-1"
            />
            <p class="text-xs text-gray-300">Lucky</p>
            <p class="text-sm font-semibold text-white">Spin</p>
          </div>
          <div class="flex flex-col items-center">
            <img
              src="https://images.cashflowcasino.com/frvip/offers.webp"
              alt="Gift Box Icon"
              class="w-10 h-10 mb-1"
            />
            <p class="text-xs text-gray-300">Exclusive</p>
            <p class="text-sm font-semibold text-white">Offers</p>
          </div>
          <div class="flex flex-col items-center">
            <div class="relative">
              <img
                src="https://images.cashflowcasino.com/frvip/playback.webp"
                alt="Percent Icon"
                class="w-10 h-10 mb-1"
              />
              <span
                class="absolute top-0 right-0 text-[10px] font-bold bg-green-500 text-white rounded-full px-1"
                >5%</span
              >
            </div>
            <p class="text-xs text-gray-300">Daily</p>
            <p class="text-sm font-semibold text-white">PlayBack</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes hover {
  0%,
  100% {
    transform: translateY(-4%);
  }
  50% {
    transform: translateY(4%);
  }
}

@keyframes spin-slow {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.animate-hover {
  animation: hover 4s ease-in-out infinite;
}

.animate-spin-slow {
  animation: spin-slow 25s linear infinite;
}
</style>

<script setup lang="ts">
import GlassButton from "@/components/common/GlassButton.vue";
</script>

<template>
  <div
    class="racing-titans-card relative w-full min-h-[600px] max-w-[420px] rounded-[2rem] text-white shadow-2xl overflow-hidden font-sans"
  >
    <!-- Background Gradient Overlay -->
    <div
      class="absolute inset-0 bg-gradient-to-br from-[#4b148c] via-[#9c27b0] to-[#f57c00] opacity-100"
    ></div>

    <!-- Subtle Pattern/Glows -->
    <div class="absolute -top-20 -left-20 w-64 h-64 bg-purple-400/20 rounded-full blur-3xl"></div>
    <div
      class="absolute -bottom-20 -right-20 w-64 h-64 bg-orange-400/20 rounded-full blur-3xl"
    ></div>

    <div class="relative z-10 flex flex-col items-center h-full">
      <!-- Header Visual: Owl vs Bear with Racetrack background -->
      <div
        class="header-visual w-full relative flex-shrink-0 flex justify-center items-center overflow-hidden"
      >
        <img
          src="/images/races/0.15767500 1752849327-bannerRetinaPath-687a5baf267ef-desk-5.webp"
          alt="Racetrack Background"
          class="absolute inset-0 w-full h-full object-cover scale-125 opacity-90"
          style="
            -webkit-mask-image: linear-gradient(to bottom, black 50%, transparent 100%);
            mask-image: linear-gradient(to bottom, black 50%, transparent 100%);
          "
        />
        <img
          src="/images/races/race-owl-v-bear.webp"
          alt="Racing Titans Teams"
          class="h-44 relative z-10 object-contain drop-shadow-2xl"
        />
      </div>

      <!-- Content Container with Overlap Padding -->
      <div
        class="w-full p-6 pt-0 -mt-14 relative z-20 gap-1 flex flex-col items-center flex-1 overflow-y-hidden overflow-x-hidden custom-scroll"
      >
        <!-- Badge Row -->
        <div class="flex items-center space-x-2 mb-4">
          <div class="bg-[#4129f1] skew-x-[-15deg] px-4 py-1 rounded-md">
            <span
              class="inline-block skew-x-[15deg] text-[0.7rem] font-black uppercase tracking-widest leading-none"
            >
              Team Race
            </span>
          </div>
          <div class="bg-white/10 backdrop-blur-md px-3 py-1 rounded-lg border border-white/5">
            <span class="text-[0.7rem] font-medium text-gray-200">
              Starts at <span class="text-white font-bold">8:00 AM</span>
            </span>
          </div>
        </div>

        <!-- Title -->
        <h2
          class="text-4xl pt-2 font-black italic onacona uppercase tracking-tighter mb2drop-shadow-lg text-center leading-none"
        >
          Racing Titans
        </h2>

        <!-- Prize Pool -->
        <div class="flex flex-col items-center">
          <div class="flex items-center space-x-2 mb-1">
            <span
              class="text-[0.65rem] font-bold uppercase tracking-widest text-white/80 leading-tight"
            >
              Prize<br />Pool
            </span>
            <img src="/images/races/cash.webp" alt="Cash" class="w-8 h-8 object-contain" />
            <span class="text-5xl onacona font-black tracking-tighter tabular-nums">1,000.00</span>
          </div>
        </div>

        <!-- Stats -->
        <div class="grid grid-cols-1 gap-1 text-center">
          <div class="flex items-center justify-center space-x-1">
            <span class="text-xs text-white/70">Min play level</span>
            <span class="text-sm font-bold">0.20</span>
          </div>
          <div class="flex items-center justify-center space-x-1">
            <span class="text-xs text-white/70">Duration</span>
            <span class="text-sm font-bold">13 h 58 m</span>
          </div>
          <div class="flex items-center justify-center space-x-1">
            <span class="text-xs text-white/70">Plays</span>
            <span class="text-sm font-bold">1000</span>
          </div>
        </div>

        <!-- Leaderboard Snippet -->
        <div class="w-full">
          <div class="flex justify-between px-4">
            <span class="text-xs font-semibold text-white/60 uppercase">Rank</span>
            <span class="text-xs font-semibold text-white/60 uppercase">Prize</span>
          </div>

          <!-- Rank 1 -->
          <div
            class="rank-row bg-white/10 backdrop-blur-md rounded-2xl p-3 flex justify-between items-center group hover:bg-white/20 transition-all duration-300"
          >
            <div class="flex items-center space-x-4">
              <img src="/images/races/trophy.webp" alt="Trophy" class="w-6 h-6 object-contain" />
              <span class="text-lg font-bold">1</span>
            </div>
            <div class="flex items-center space-x-1.5">
              <img src="/images/races/cash.webp" alt="Cash" class="w-5 h-5 object-contain" />
              <span class="text-lg font-bold">75.00</span>
            </div>
          </div>

          <!-- Rank 2 -->
          <div
            class="rank-row bg-white/10 backdrop-blur-md rounded-2xl p-3 flex justify-between items-center group hover:bg-white/20 transition-all duration-300"
          >
            <div class="flex items-center space-x-4">
              <img src="/images/races/trophy.webp" alt="Trophy" class="w-6 h-6 object-contain" />
              <span class="text-lg font-bold">2</span>
            </div>
            <div class="flex items-center space-x-1.5">
              <img src="/images/races/cash.webp" alt="Cash" class="w-5 h-5 object-contain" />
              <span class="text-lg font-bold">50.00</span>
            </div>
          </div>

          <!-- Rank 3 -->
          <div
            class="rank-row bg-white/10 backdrop-blur-md rounded-2xl p-3 flex justify-between items-center group hover:bg-white/20 transition-all duration-300"
          >
            <div class="flex items-center space-x-4">
              <img src="/images/races/trophy.webp" alt="Trophy" class="w-6 h-6 object-contain" />
              <span class="text-lg font-bold">3</span>
            </div>
            <div class="flex items-center space-x-1.5">
              <img src="/images/races/cash.webp" alt="Cash" class="w-5 h-5 object-contain" />
              <span class="text-lg font-bold">40.00</span>
            </div>
          </div>
        </div>

        <!-- Show prizes link -->
        <GlassButton color="blue" shine="true" w="160" class="pt-4 h-10 flex-shrink-0">
          Show Prizes
        </GlassButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.racing-titans-card {
  height: 600px;
}

.custom-scroll {
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.custom-scroll::-webkit-scrollbar {
  display: none;
}

.header-visual img {
  filter: drop-shadow(0 10px 15px rgba(0, 0, 0, 0.3));
}

.rank-row {
  box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.italic {
  font-style: italic;
}
</style>

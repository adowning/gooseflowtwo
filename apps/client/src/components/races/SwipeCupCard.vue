<script setup lang="ts">
import GlassButton from "@/components/common/GlassButton.vue";
</script>

<template>
  <div
    class="swipe-cup-card relative w-full min-h-[600px] max-w-[480px] rounded-[2rem] text-white shadow-2xl overflow-hidden font-sans bg-[#8b008b]"
  >
    <!-- Background Accents -->
    <div class="absolute -top-20 -right-20 w-64 h-64 bg-magenta-400/20 rounded-full blur-3xl"></div>
    <div
      class="absolute -bottom-20 -left-20 w-64 h-64 bg-purple-400/20 rounded-full blur-3xl"
    ></div>

    <div class="relative z-10 flex flex-col flex-1 items-center h-full">
      <!-- Header Visual -->
      <div
        class="header-visual w-full relative flex-shrink-0 flex justify-center items-center py-4 pt-5"
      >
        <img
          src="/images/races/0.39255000 1752849297-bannerRetinaPath-687a5b915fd6a-desk 2.avif"
          alt="Swipe Cup Background"
          class="absolute inset-0 w-full h-full object-cover scale-110 opacity-60"
          style="
            -webkit-mask-image: linear-gradient(to bottom, black 50%, transparent 100%);
            mask-image: linear-gradient(to bottom, black 50%, transparent 100%);
          "
        />
        <img
          src="/images/races/imgi_20_0.73071100 1752849297-imageSmall-687a5b91b265b-races img 2.webp"
          alt="Swipe Cup"
          class="h-44 relative z-10 object-contain drop-shadow-2xl"
        />
      </div>

      <!-- Content Container -->
      <div
        class="w-full h-full p-6 pt-0 -mt-12 relative z-20 flex flex-col items-center gap-2 flex-1 overflow-y-auto overflow-x-hidden custom-scroll"
      >
        <!-- Timer Badge -->
        <div class="bg-white/10 backdrop-blur-md px-0 py-1 rounded-full border border-white/5 mb-2">
          <span class="text-[0.7rem] font-medium text-gray-200">
            Ends in <span class="text-white font-bold tabular-nums">1 H 53 M 43 S</span>
          </span>
        </div>

        <!-- Title -->
        <h2
          class="text-4xl font-black italic uppercase tracking-tighter mb-4 drop-shadow-lg text-center onacona leading-none"
        >
          Swipe Cup
        </h2>

        <!-- Prize Pool -->
        <div class="flex items-center space-x-2 mb-6">
          <span
            class="text-[0.65rem] font-bold uppercase tracking-widest text-white/80 leading-tight"
          >
            Prize<br />Pool
          </span>
          <img src="/images/races/cash.webp" alt="Cash" class="w-8 h-8 object-contain" />
          <span class="text-4xl onacona font-black tracking-tighter tabular-nums">200.00</span>
        </div>

        <!-- Play Now Button -->
        <GlassButton color="pink" shine="true" w="160" class="mt-2 h-12 flex-shrink-0">
          Play Now
        </GlassButton>

        <!-- Stats Grid -->
        <div class="grid grid-cols-3 flex-1 gap-2 w-full my-6">
          <!-- My Rank -->
          <div
            class="border border-white/20 rounded-xl p-3 flex flex-col items-center justify-center bg-white/5"
          >
            <img
              src="/images/races/imgi_121_default.webp"
              alt="Rank"
              class="w-6 h-6 mb-1 opacity-80"
            />
            <span class="text-[0.6rem] uppercase font-bold text-white/60">My rank</span>
            <span class="text-lg font-black">0</span>
          </div>
          <!-- My Points -->
          <div
            class="border border-white/20 rounded-xl p-3 flex flex-col items-center justify-center bg-white/5"
          >
            <img
              src="/images/races/imgi_122_default.webp"
              alt="Points"
              class="w-6 h-6 mb-1 opacity-80"
            />
            <span class="text-[0.6rem] uppercase font-bold text-white/60">My points</span>
            <span class="text-lg font-black">0</span>
          </div>
          <!-- Plays -->
          <div
            class="border border-white/20 rounded-xl p-3 flex flex-col items-center justify-center bg-white/5"
          >
            <img
              src="/images/races/imgi_123_default.webp"
              alt="Plays"
              class="w-6 h-6 mb-1 opacity-80"
            />
            <span class="text-[0.6rem] uppercase font-bold text-white/60">Plays</span>
            <span class="text-lg font-black leading-none">0/1000</span>
          </div>
        </div>

        <!-- Leaderboard Header -->
        <div class="w-full bg-white/10 rounded-xl px-4 py-2 flex justify-between items-center mb-4">
          <span class="text-[0.6rem] font-bold uppercase text-white/60">Rank</span>
          <span class="text-[0.6rem] font-bold uppercase text-white/60">Points</span>
          <span class="text-[0.6rem] font-bold uppercase text-white/60">Prize</span>
        </div>

        <!-- Leaderboard List -->
        <div class="w-full space-y-2 mb-4">
          <!-- Rank 1 -->
          <div
            class="rank-row bg-white/10 backdrop-blur-md rounded-2xl p-4 flex justify-between items-center"
          >
            <div class="flex items-center space-x-3">
              <img src="/images/races/trophy.webp" alt="Trophy" class="w-6 h-6 object-contain" />
              <div class="flex flex-col">
                <span class="text-sm font-black leading-none">1 Tita R</span>
                <span class="text-[0.6rem] text-white/60 font-medium">Arlington</span>
              </div>
            </div>
            <span class="text-sm font-black tabular-nums">2,611</span>
            <div class="flex items-center space-x-1">
              <img src="/images/races/cash.webp" alt="Cash" class="w-4 h-4 object-contain" />
              <span class="text-sm font-black tabular-nums">20.00</span>
            </div>
          </div>

          <!-- Rank 2 -->
          <div
            class="rank-row bg-white/10 backdrop-blur-md rounded-2xl p-4 flex justify-between items-center"
          >
            <div class="flex items-center space-x-3">
              <img src="/images/races/trophy.webp" alt="Trophy" class="w-6 h-6 object-contain" />
              <div class="flex flex-col">
                <span class="text-sm font-black leading-none">2 Amand...</span>
                <span class="text-[0.6rem] text-white/60 font-medium">Strongsville</span>
              </div>
            </div>
            <span class="text-sm font-black tabular-nums">2,420</span>
            <div class="flex items-center space-x-1">
              <img src="/images/races/cash.webp" alt="Cash" class="w-4 h-4 object-contain" />
              <span class="text-sm font-black tabular-nums">14.00</span>
            </div>
          </div>

          <!-- Rank 3 -->
          <div
            class="rank-row bg-white/10 backdrop-blur-md rounded-2xl p-4 flex justify-between items-center"
          >
            <div class="flex items-center space-x-3">
              <img src="/images/races/trophy.webp" alt="Trophy" class="w-6 h-6 object-contain" />
              <div class="flex flex-col">
                <span class="text-sm font-black leading-none">3 Sulidey...</span>
                <span class="text-[0.6rem] text-white/60 font-medium">Charlotte</span>
              </div>
            </div>
            <span class="text-sm font-black tabular-nums">2,379</span>
            <div class="flex items-center space-x-1">
              <img src="/images/races/cash.webp" alt="Cash" class="w-4 h-4 object-contain" />
              <span class="text-sm font-black tabular-nums">10.00</span>
            </div>
          </div>
        </div>

        <!-- Show all link -->
        <GlassButton color="green" shine="false" w="160" class="mt-2 h-12 flex-shrink-0">
          Leaderboard
        </GlassButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.swipe-cup-card {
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
  filter: drop-shadow(0 15px 20px rgba(0, 0, 0, 0.4));
}

.rank-row {
  box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.05);
}
</style>

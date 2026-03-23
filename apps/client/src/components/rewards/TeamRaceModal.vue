<template>
  <div
    class="relative w-full max-w-[390px] h-full max-h-[844px] rounded-[2rem] overflow-hidden flex flex-col bg-gradient-to-b from-[#e031a5] via-[#850b9e] to-[#4c0570] shadow-2xl transition-transform duration-300 pb-6"
  >
    <button
      @click="modalsStore.close()"
      class="absolute top-4 right-4 z-20 text-white/80 hover:text-white bg-black/20 rounded-full p-1 backdrop-blur-md"
    >
      <span class="material-symbols-outlined text-2xl">close</span>
    </button>
    <div class="flex-1 overflow-y-auto no-scrollbar flex flex-col relative z-10 px-5 pt-8">
      <h2
        class="text-[36px] font-black italic tracking-wide text-white text-center drop-shadow-md mb-2 leading-none uppercase mt-20"
      >
        {{ rewardsStore.rewardsData?.teamRace?.raceName || "Neon Trail" }}
      </h2>
      <div class="flex items-center justify-center gap-2 mb-6">
        <div
          class="text-white text-[11px] font-black leading-[1.1] text-right flex flex-col justify-center italic"
        >
          <span>PRIZE</span><span>POOL</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-[26px] drop-shadow-md">💵</span
          ><span class="text-[36px] font-black text-white drop-shadow-md leading-none">{{
            rewardsStore.rewardsData?.teamRace?.prizePool || "130.00"
          }}</span>
        </div>
      </div>
      <button
        class="w-full bg-[#f9008d] hover:bg-pink-500 text-white font-black py-4 rounded-full mb-6 transition-all shadow-[0_4px_15px_rgba(249,0,141,0.4)] text-[16px]"
      >
        PLAY NOW
      </button>
      <div class="flex flex-col mb-4">
        <div
          v-for="lb in rewardsStore.rewardsData?.leaderboard"
          :key="lb.rank"
          class="flex items-center justify-between bg-white/10 backdrop-blur-sm rounded-[14px] p-3.5 mb-2.5 shadow-sm text-white"
        >
          <div class="flex items-center gap-2.5 w-[45%]">
            <span class="text-[22px]">🏆</span
            ><span class="text-white/80 font-bold text-[15px] min-w-[12px]">{{ lb.rank }}</span>
            <div class="flex flex-col min-w-0">
              <span class="font-bold text-[15px] truncate">{{ lb.name }}</span
              ><span class="text-white/60 text-[10px] truncate">{{ lb.location }}</span>
            </div>
          </div>
          <div class="w-[25%] text-center font-bold text-[15px]">{{ lb.points }}</div>
          <div class="w-[30%] text-right flex items-center justify-end gap-1.5">
            <span class="text-[16px]">💵</span
            ><span class="font-black text-[15px]">{{ lb.prize }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { useModalsStore } from "@/stores/modal.store";
import { useVipStore } from "../../stores/vip.store";

const rewardsStore = useVipStore();
const modalsStore = useModalsStore();
</script>
<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>

<template>
  <div class="w-full h-full flex flex-col relative z-20">
    <!-- Detail Header -->
    <div class="px-6 py-4 flex items-center justify-between shrink-0 relative z-10">
      <div class="flex items-center gap-3">
        <button
          class="w-8 h-8 flex items-center justify-center rounded-full bg-white/5 active:bg-white/10"
          @click="store.clearSelectedGame()"
        >
          <ChevronLeft class="w-5 h-5 text-white" />
        </button>
        <div>
          <h1 class="text-lg font-black tracking-tight uppercase">Detailed Performance</h1>
          <p class="text-[10px] text-accent-pink font-bold uppercase tracking-widest">
            Cash Flow Casino
          </p>
        </div>
      </div>
      <div
        class="flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-green/10 border border-accent-green/30"
      >
        <div class="w-1.5 h-1.5 rounded-full bg-accent-green animate-pulse"></div>
        <span class="text-[10px] font-black text-accent-green uppercase tracking-wider">Live</span>
      </div>
    </div>

    <!-- Detail Content -->
    <div class="flex-1 overflow-y-auto px-5 space-y-5 pb-28 pt-4 no-scrollbar relative z-10">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-4">
          <div
            class="w-16 h-16 rounded-2xl flex items-center justify-center border shadow-[0_0_15px_rgba(234,179,8,0.2)]"
            :class="`bg-${store.selectedGame?.color}/10 border-${store.selectedGame?.color}/40`"
          >
            <component
              :is="getGameIcon(store.selectedGame?.icon)"
              class="w-8 h-8"
              :class="`text-${store.selectedGame?.color}`"
            />
          </div>
          <div>
            <h2 class="text-xl font-black italic tracking-tight uppercase">
              {{ store.selectedGame?.name }}
            </h2>
            <div class="flex items-center gap-1">
              <Users class="w-3 h-3 text-white/50" />
              <span class="text-xs font-bold text-white/70"
                >{{ store.selectedGame?.active }} Live Players</span
              >
            </div>
          </div>
        </div>
        <div class="text-right">
          <p class="text-[9px] text-white/40 uppercase font-bold">24h Change</p>
          <p class="text-sm font-black text-accent-green">+18.4%</p>
        </div>
      </div>

      <!-- Main Chart Card -->
      <div class="glass-card neon-border-purple rounded-3xl p-5">
        <div class="flex justify-between items-center mb-6">
          <h3 class="text-xs font-bold uppercase tracking-widest text-white/80">
            Performance Over Time
          </h3>
          <div class="flex gap-3">
            <div class="flex items-center gap-1">
              <div class="w-2 h-2 rounded-full bg-accent-blue"></div>
              <span class="text-[8px] font-bold text-white/40">GGR</span>
            </div>
            <div class="flex items-center gap-1">
              <div class="w-2 h-2 rounded-full bg-accent-pink"></div>
              <span class="text-[8px] font-bold text-white/40">PAYOUT</span>
            </div>
          </div>
        </div>
        <div class="h-40 w-full relative">
          <svg class="w-full h-full" preserveAspectRatio="none" viewBox="0 0 350 140">
            <path
              class="opacity-40"
              d="M0 120 L50 110 L100 125 L150 80 L200 100 L250 60 L300 75 L350 40"
              fill="none"
              stroke="#ec4899"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="3"
            ></path>
            <path
              class="drop-shadow-[0_0_8px_rgba(59,130,246,0.6)]"
              d="M0 130 L50 100 L100 115 L150 70 L200 90 L250 50 L300 65 L350 30"
              fill="none"
              stroke="#3b82f6"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="4"
            ></path>
            <line
              stroke="rgba(255,255,255,0.1)"
              stroke-dasharray="4"
              x1="250"
              x2="250"
              y1="0"
              y2="140"
            ></line>
            <circle
              class="shadow-lg shadow-blue-500/50"
              cx="250"
              cy="50"
              fill="#3b82f6"
              r="4"
            ></circle>
            <circle cx="250" cy="60" fill="#ec4899" r="4"></circle>
          </svg>
          <div class="absolute top-10 left-[255px] glass-card px-2 py-1 rounded-lg border-white/20">
            <p class="text-[8px] font-bold text-accent-blue">$12.4k GGR</p>
            <p class="text-[8px] font-bold text-accent-pink">$8.2k PAY</p>
          </div>
        </div>
        <div class="flex justify-between mt-4 px-1">
          <span class="text-[8px] font-bold text-white/20 uppercase">00:00</span>
          <span class="text-[8px] font-bold text-white/20 uppercase">06:00</span>
          <span class="text-[8px] font-bold text-white/20 uppercase">12:00</span>
          <span class="text-[8px] font-bold text-white/20 uppercase">18:00</span>
          <span class="text-[8px] font-bold text-white/20 uppercase">NOW</span>
        </div>
      </div>

      <!-- Stats Grid -->
      <div class="grid grid-cols-3 gap-3">
        <div class="glass-card rounded-2xl p-3 flex flex-col gap-1 border-white/5">
          <p class="text-[8px] font-bold text-white/40 uppercase tracking-tighter">Total Stakes</p>
          <p class="text-sm font-black">$2.45M</p>
        </div>
        <div class="glass-card rounded-2xl p-3 flex flex-col gap-1 border-white/5">
          <p class="text-[8px] font-bold text-white/40 uppercase tracking-tighter">Average Win</p>
          <p class="text-sm font-black">$342.50</p>
        </div>
        <div class="glass-card rounded-2xl p-3 flex flex-col gap-1 border-white/5">
          <p class="text-[8px] font-bold text-white/40 uppercase tracking-tighter">RTP %</p>
          <p class="text-sm font-black text-accent-green">96.42%</p>
        </div>
      </div>

      <!-- Recent Wins -->
      <div class="space-y-3">
        <div class="flex items-center justify-between px-1">
          <h3 class="text-xs font-black uppercase tracking-widest text-white/80">
            Top Recent Wins
          </h3>
          <span class="text-[10px] text-accent-purple font-bold">View All</span>
        </div>
        <div class="space-y-2">
          <div
            class="glass-card rounded-2xl p-3 flex items-center justify-between neon-border-blue bg-white/[0.02]"
          >
            <div class="flex items-center gap-3">
              <div class="relative">
                <img
                  alt="avatar"
                  class="w-10 h-10 rounded-xl border border-white/10"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBD0gaV7JV7EDxYrm014GpTBk_TtJc3LHe6j5fUNnIvNe2Z2LuKn4pdOM0Xr7UnrHNP9mA4bBCKUKPXBfGwXevhEzi0XpcTsB-pe-RzVCPfsMo81JvjKhfAObkljrq30wGXge2pPKArt6n23vtguL0uy5bJX3TVgYVH-Or7zAgfDsVJOncAa5L7CrjHY7_CXDsIlT1BSezWgY-TlxYv4p_TX-dMqZmXZUBttYshsN2MeCirLssA8CGLOUHtR_ipDEP8tQMb7V_MVZjr"
                />
                <div
                  class="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-accent-green border-2 border-brand-navy flex items-center justify-center"
                >
                  <span class="text-[8px] font-bold text-white">1</span>
                </div>
              </div>
              <div>
                <h4 class="text-xs font-bold tracking-tight text-white/90">CryptoWhale_88</h4>
                <p class="text-[9px] text-white/40 font-medium">2 mins ago</p>
              </div>
            </div>
            <div class="text-right">
              <p class="text-sm font-black text-accent-green neon-glow-green">+$12,450.00</p>
              <p class="text-[8px] text-white/30 font-bold uppercase">Multi: 450x</p>
            </div>
          </div>
          <div class="glass-card rounded-2xl p-3 flex items-center justify-between border-white/5">
            <div class="flex items-center gap-3">
              <div class="relative">
                <img
                  alt="avatar"
                  class="w-10 h-10 rounded-xl border border-white/10"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuCgp7iH99beECYuW9bg2wqADIE0K-HkAwaBZvf9QZBW3uVgJLn3DObqbh7Q5RiCLNT0JSVrydTyQAyUY0SqLgSCJwBo5dpOZa97pgZpviCveSnKm1PfmDvg3UoZQNlxxbv4E3gMWb6xyAtl-TudTBz6o6aie8nBZWqLqFhi24fdeVElCcPx3Bw5N3V2afh7PVLPL-1CkaJtDGiBw58lfCKG13wdltU9GhVA1QTvO_sUXHvKMwiduw5vYETKdAQhFFjztIkiH3qmaYVu"
                />
              </div>
              <div>
                <h4 class="text-xs font-bold tracking-tight text-white/90">NeonPlayer_X</h4>
                <p class="text-[9px] text-white/40 font-medium">5 mins ago</p>
              </div>
            </div>
            <div class="text-right">
              <p class="text-sm font-black text-white">$4,200.00</p>
              <p class="text-[8px] text-white/30 font-bold uppercase">Multi: 120x</p>
            </div>
          </div>
          <div class="glass-card rounded-2xl p-3 flex items-center justify-between border-white/5">
            <div class="flex items-center gap-3">
              <div class="relative">
                <img
                  alt="avatar"
                  class="w-10 h-10 rounded-xl border border-white/10"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuCejQDqjWNL_-OZRVmSnugVD2wCX682spo7grYVMwr3HcGGvW6twJBrxLhZO4NWcfZViembrBb-an-5mRkeaty-uGOH8UyiDv0yeUBk4sI6HC4g12_aFg739oZhuhR0EesyV5PXQ-lVBfoDDezsCsQ0YHbeA-RZTuK6c2DwLRsWIZmIHYgJ4fhN0MeQ8hntGeuBSiEzjaIKG33yDz11CtZLOuP2K9O4wxfb0fsCVhsvfayX_rWTgMxjPBRrr1uAB4G4FT50tYZnKC2c"
                />
              </div>
              <div>
                <h4 class="text-xs font-bold tracking-tight text-white/90">HighRoller_JP</h4>
                <p class="text-[9px] text-white/40 font-medium">12 mins ago</p>
              </div>
            </div>
            <div class="text-right">
              <p class="text-sm font-black text-white">$2,110.50</p>
              <p class="text-[8px] text-white/30 font-bold uppercase">Multi: 84x</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ChevronLeft, Dices, Gamepad2, Users } from "lucide-vue-next";
import { useOperatorStore } from "@/stores/operator.store";

const store = useOperatorStore();

function getGameIcon(icon: string | undefined) {
  switch (icon) {
    case "casino":
      return Dices;
    case "style":
      return Gamepad2;
    default:
      return Gamepad2;
  }
}
</script>

<template>
  <div class="w-full h-full flex flex-col">
    <!-- Player Header -->
    <div class="px-6 pb-4 mr-8 flex items-center justify-between shrink-0 relative z-10">
      <div>
        <h1 class="text-xl font-black tracking-tight onacona uppercase">Player Directory</h1>
        <p class="text-[10px] text-accent-blue font-bold uppercase tracking-widest">
          Player Management
        </p>
      </div>
      <!-- <button class="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center bg-white/5 active:scale-95 transition-transform">
        <SlidersHorizontal class="w-5 h-5 text-white/70" />
      </button> -->
    </div>

    <!-- Scroll Area -->
    <div class="flex-1 overflow-y-auto px-5 space-y-6 pb-28 no-scrollbar relative z-10">
      <!-- Player Stats Grid -->
      <div class="grid grid-cols-3 gap-3">
        <div
          class="glass-card neon-card-blue rounded-2xl p-3 flex flex-col gap-1 items-center text-center"
        >
          <span class="text-[9px] font-bold uppercase text-accent-blue">Total</span>
          <span class="text-lg font-black">1,240</span>
        </div>
        <div
          class="glass-card neon-card-green rounded-2xl p-3 flex flex-col gap-1 items-center text-center relative"
        >
          <div
            class="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-accent-green animate-pulse"
          ></div>
          <span class="text-[9px] font-bold uppercase text-accent-green">Active</span>
          <span class="text-lg font-black">84</span>
        </div>
        <div
          class="glass-card neon-card-pink rounded-2xl p-3 flex flex-col gap-1 items-center text-center"
        >
          <span class="text-[9px] font-bold uppercase text-accent-pink">Sales</span>
          <span class="text-lg font-black">12.5k</span>
        </div>
      </div>

      <!-- Search Bar -->
      <div class="relative">
        <div class="absolute inset-y-0 left-4 flex items-center pointer-events-none">
          <Search class="w-4 h-4 text-white/40" />
        </div>
        <input
          class="w-full bg-white/5 border border-white/10 focus:border-accent-pink/50 focus:ring-1 focus:ring-accent-pink/50 rounded-xl py-3 pl-12 pr-4 text-sm text-white placeholder-white/30 transition-all outline-none backdrop-blur-md"
          placeholder="Search by player name or ID..."
          type="text"
        />
      </div>

      <!-- List Header -->
      <div class="flex items-center justify-between">
        <h2 class="text-[10px] font-bold uppercase tracking-widest text-white/50">Player List</h2>
        <span
          class="text-[9px] bg-accent-blue/10 text-accent-blue border border-accent-blue/20 px-2 py-0.5 rounded-full font-bold"
          >LIVE FEED</span
        >
      </div>

      <!-- Player List -->
      <div class="space-y-3">
        <div
          v-for="player in store.playerDirectory"
          :key="player.name"
          class="glass-card rounded-2xl p-3 flex items-center justify-between transition-all active:scale-95 group hover:bg-white/5"
        >
          <div class="flex items-center gap-3">
            <div class="relative">
              <img
                :src="player.img || `/images/avatars/avatar-${player.name.charCodeAt(0) % 30}.webp`"
                alt="Avatar"
                class="w-10 h-10 rounded-full object-cover border border-white/10"
                @error="
                  (e) =>
                    ((e.target as HTMLImageElement).src =
                      `/images/avatars/avatar-${player.name.charCodeAt(0) % 30}.webp`)
                "
              />
              <div
                class="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 border-2 border-brand-navy rounded-full"
                :class="player.status === 'online' ? 'bg-accent-green' : 'bg-slate-500'"
              ></div>
            </div>
            <div>
              <h3 class="text-xs font-bold group-hover:text-accent-pink transition-colors">
                {{ player.name }}
              </h3>
              <div v-if="player.gameName" class="flex items-center gap-1">
                <Gamepad2 class="w-3 h-3 text-accent-green" />
                <p class="text-[10px] text-accent-green font-bold">{{ player.gameName }}</p>
              </div>
              <div v-else class="flex items-center gap-1">
                <Wallet class="w-3 h-3 text-accent-blue" />
                <p class="text-[10px] text-white/60 font-medium">{{ player.credits }} Credits</p>
              </div>
            </div>
          </div>
          <button
            class="px-3 py-1.5 border border-white/10 bg-white/5 text-[9px] font-bold uppercase rounded-lg hover:bg-accent-blue hover:border-accent-blue hover:text-white transition-all"
            @click="store.selectPlayer(player)"
          >
            View
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Gamepad2, Search, Wallet } from "lucide-vue-next";
import { useOperatorStore } from "@/stores/operator.store";

const store = useOperatorStore();
</script>

#!/bin/bash

# Create necessary directories
mkdir -p src/components/operators

echo "Creating src/stores/operator.store.ts..."
cat << 'EOF' > src/stores/operator.store.ts
import { defineStore } from 'pinia';

export interface Metric {
  label: string;
  value: string;
  trend: string;
  trendColor: string;
  cardClass: string;
  textClass: string;
}

export interface GameStat {
  name: string;
  value: number;
  colorClass: string;
}

export interface TrafficBar {
  height: string;
  highlight: boolean;
}

export interface Activity {
  id: number;
  user: string;
  type: 'withdrawal' | 'deposit';
  desc: string;
  time: string;
  amount: string;
  img: string | null;
  initials: string | null;
}

export interface FeedItem {
  id: number;
  type: 'jackpot' | 'win' | 'bet' | 'big-win';
  label?: string;
  user: string;
  time: string;
  amount: string;
  game: string;
  img?: string;
  initials?: string;
  icon: string;
}

export interface Game {
  name: string;
  active: number;
  icon: string;
  color: string;
  stroke: string;
  borderClass: string;
  chartPath: string;
  totalBet: string;
  payout: string;
  highlight: boolean;
}

export interface Player {
  name: string;
  credits: string;
  img: string;
  statusColor: string;
}

export const useOperatorStore = defineStore('operator', {
  state: () => ({
    activeTab: 'games' as 'games' | 'history' | 'players' | 'analytics',
    selectedPlayer: null as Player | null,
    selectedGame: null as Game | null,
    currentTime: '9:41',
    metrics: [
      { label: 'Daily GGR', value: '$42.8k', trend: '+12% ↑', trendColor: 'text-accent-green', cardClass: 'neon-card-green', textClass: 'text-accent-green' },
      { label: 'Deposits', value: '$18.2k', trend: '+5% ↑', trendColor: 'text-accent-pink', cardClass: 'neon-card-pink', textClass: 'text-accent-pink' },
      { label: 'Active', value: '1,204', trend: 'Stable', trendColor: 'text-white/40', cardClass: 'neon-card-yellow', textClass: 'text-accent-yellow' },
    ] as Metric[],
    gameStats: [
      { name: 'Slots', value: 40, colorClass: 'text-accent-pink' },
      { name: 'Poker', value: 25, colorClass: 'text-accent-green' },
      { name: 'Crash', value: 20, colorClass: 'text-accent-yellow' },
    ] as GameStat[],
    trafficData: [
      { height: '40%', highlight: false },
      { height: '60%', highlight: false },
      { height: '85%', highlight: true },
      { height: '70%', highlight: false },
      { height: '50%', highlight: false },
      { height: '95%', highlight: true },
      { height: '30%', highlight: false },
    ] as TrafficBar[],
    recentActivity: [
      {
        id: 1, user: 'HighRoller_99', type: 'withdrawal', desc: 'Withdrew', time: '2m ago', amount: '-$2,400.00',
        img: 'https://ui-avatars.com/api/?name=H+R&background=ec4899&color=fff', initials: null
      },
      {
        id: 2, user: 'James D.', type: 'deposit', desc: 'Deposited', time: '5m ago', amount: '+$500.00',
        img: null, initials: 'JD'
      }
    ] as Activity[],
    feedItems: [
      {
        id: 1, type: 'jackpot', label: 'Jackpot', user: 'Golden_King', time: 'Just now', amount: '$2,500', game: 'Poker',
        img: 'https://ui-avatars.com/api/?name=G+K&background=eab308&color=000', icon: 'workspace_premium'
      },
      {
        id: 2, type: 'win', user: 'Lucky_Streak', time: '1m ago', amount: '$420', game: 'Slots',
        img: 'https://ui-avatars.com/api/?name=L+S&background=22c55e&color=fff', icon: 'trending_up'
      },
      {
        id: 3, type: 'bet', user: 'ShadowRunner', time: '2m ago', amount: '$50', game: 'Roulette',
        initials: 'SR', icon: 'casino'
      },
      {
        id: 4, type: 'win', user: 'Sarah_99', time: '3m ago', amount: '$150', game: 'Blackjack',
        img: 'https://ui-avatars.com/api/?name=S+9&background=22c55e&color=fff', icon: 'trending_up'
      },
      {
        id: 5, type: 'bet', user: 'Mark_Viper', time: '4m ago', amount: '$100', game: 'Slots',
        img: 'https://ui-avatars.com/api/?name=M+V&background=6366f1&color=fff', icon: 'casino'
      },
      {
        id: 6, type: 'big-win', label: 'Big Win', user: 'Vegas_Whale', time: '5m ago', amount: '$1,200', game: 'Crash',
        img: 'https://ui-avatars.com/api/?name=V+W&background=eab308&color=000', icon: 'rocket_launch'
      },
      {
        id: 7, type: 'bet', user: 'AnonUser', time: '8m ago', amount: '$10', game: 'Baccarat',
        img: 'https://ui-avatars.com/api/?name=A+U&background=64748b&color=fff', icon: 'casino'
      }
    ] as FeedItem[],
    gamesList: [
      {
        name: "Mega Slots",
        active: 428,
        icon: "casino",
        color: "accent-yellow",
        stroke: "#eab308",
        borderClass: "neon-border-gold",
        chartPath: "M0 35 Q 25 35, 30 25 T 50 15 T 70 20 T 100 5",
        totalBet: "$842,500",
        payout: "$712,100",
        highlight: true
      },
      {
        name: "Hold'em Poker",
        active: 156,
        icon: "playing_cards",
        color: "accent-green",
        stroke: "#22c55e",
        borderClass: "neon-border-green",
        chartPath: "M0 25 Q 20 20, 40 30 T 70 10 T 100 15",
        totalBet: "$452,300",
        payout: "$410,000",
        highlight: false
      },
      {
        name: "Neon Roulette",
        active: 84,
        icon: "trip_origin",
        color: "accent-blue",
        stroke: "#3b82f6",
        borderClass: "neon-border-blue",
        chartPath: "M0 10 Q 30 15, 50 35 T 80 25 T 100 30",
        totalBet: "$124,000",
        payout: "$118,200",
        highlight: false
      },
      {
        name: "Crash Rocket",
        active: 204,
        icon: "rocket_launch",
        color: "accent-purple",
        stroke: "#6d28d9",
        borderClass: "neon-border-blue",
        chartPath: "M0 35 Q 20 30, 40 25 T 60 10 T 100 5",
        totalBet: "$215,900",
        payout: "$189,400",
        highlight: false
      },
      {
        name: "Baccarat Pro",
        active: 31,
        icon: "style",
        color: "white",
        stroke: "rgba(255,255,255,0.2)",
        borderClass: "neon-border-blue",
        chartPath: "M0 20 L 20 25 L 40 22 L 60 28 L 80 20 L 100 25",
        totalBet: "$52,100",
        payout: "$48,000",
        highlight: false
      }
    ] as Game[],
    playerDirectory: [
      { name: 'John "Ace" Miller', credits: '4,500', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDS0P17X9RqBK2yhPACq1a2-qfeGYDHH4f1IblfxA1ZMUsCosulP359XFBMQ9uZwp3fip4dx4mMYraHTJoTDO2eHdSxEfhGV7xl6oTMHy-Clh656M4nKH4ONuzPXHLJfIRvvp3NXeOU8bk6iu-9wWBcuH8P1DYcn8At-pq-8zGu2EBlSSgXotz1U1jKj7HYVdDVCZKhZsOdvbVBI4OZxCRv5nwlGrYbrs1vZFscTBxJf_Sm_OQVmDjc0MZtSbWzlKUQl-iv7EvwPJSl', statusColor: 'bg-brand-cyan' },
      { name: "Sarah 'Neon' Fox", credits: '12,200', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAPm07tu1y1ktJQy5KJ6mvUiJif8dDRpP7ZzdV_T11Gm4AMR9oc9H-0JiGfzFheQ8LUn7WCAueqr_klLLNyR0oo66PEw6SM37F0UMhBLFfvb8jnQN9cEfv-ITkkHOqRW8P9HnkAdzilKHjyDJlPCNL-AIyCJRzNKnI041mEWw_ppQbz3BC2-aPoZoL90Ocab6OrydRx14LNWM4pd5ncpV_FDWzPPhv9BmsJVg_2gNl7Xk0hgxCg-DPDHk4tmOycX3wY0hYJNRfgCZ8z', statusColor: 'bg-brand-cyan' },
      { name: 'Viktor K.', credits: '850', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA_iH9SyXqV7ihmXK1WUaPzATbAkB-KtjWtlUSzf3pG3ROmjuwEQBv_nAcdpZK8_Texv3unnIGdlUb2y-O-qf_Fpj31s5w5QxEkx_eVlobY4q3momCfM0Z_s99Aczr42IbKoJa0j6QPazvzBkaU_GITmIFOHXWaWkOzfN7_xJidb-xL_KYspTY-NXXSyMvpabusCa5BPHbIi2fO96Xv5Rk4ECf2FkhxL2ZE0TGpk9_a9vrRecNoJxxFQfD6RM6-9vPlRgvMxqG-uqOk', statusColor: 'bg-slate-600' },
      { name: 'Elena "The Viper"', credits: '32,100', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCxi6lhl1PwyJ4rquMCTLS84-ZPxDU2PekbFZQtCFi8LwZEQz5qsYupfnRcxcfd9SRuePqgbN3f-Cb85sTo_80qScf027aR9cKREG92UmGSPVjGjoaqghS8hYnKyA6AWAubEkWpL_d1diui3uhNuyqBbE3jhjBUv9dZKU3wcR3sqZfAMKXL414B-br7rOgmiKYP_zUgmoHzQN1cdpX4wBk3rYpH5-jIQbFyXe-0Gv9aW97DdX5FKGDhBJnGg0flCWPpNo-gs1JgU1FV', statusColor: 'bg-brand-cyan' },
      { name: 'Mike "Boss" T.', credits: '540', img: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAiSsnbIJ6pjd_RLX0GuCwqpS1AFKj8OEoeOwm382Vuv2cpTvgjQLPqmwxPttsGYTgEKQ2pyr-bwsSEAKqSL3_WY5kT-rCtrOXf44BKdfI9EleW3uugEYiJMKD_dhzbU8uflB-rDmaHBTZ5HtxT8B3se4RQPmwFhsD4iRSRidz3YH9VNKU8IrXGdePU6CBAYwbTgwAnqi-fSswfkccIxk96HVAPkxBKAQH391JxosDef7dLNyHRSSMaAe3RvJ4a9zbkhKXpxeLSsQc_', statusColor: 'bg-slate-600' }
    ] as Player[],
    tabs: [
      { id: 'games', label: 'Games', icon: 'casino' },
      { id: 'history', label: 'Live Feed', icon: 'history' },
      { id: 'players', label: 'Players', icon: 'group' },
      { id: 'analytics', label: 'Analytics', icon: 'monitoring' },
    ]
  }),
  actions: {
    setActiveTab(tabId: 'games' | 'history' | 'players' | 'analytics') {
      this.activeTab = tabId;
      this.selectedPlayer = null;
      this.selectedGame = null;
    },
    selectPlayer(player: Player) {
      this.selectedPlayer = player;
    },
    clearSelectedPlayer() {
      this.selectedPlayer = null;
    },
    selectGame(game: Game) {
      this.selectedGame = game;
    },
    clearSelectedGame() {
      this.selectedGame = null;
    },
    updateTime() {
      const now = new Date();
      this.currentTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
  }
});
EOF

echo "Creating src/components/operators/Dashboard.vue..."
cat << 'EOF' > src/components/operators/Dashboard.vue
<template>
  <!-- Header -->
  <div class="px-6 py-4 flex items-center justify-between shrink-0 relative z-10">
    <div>
      <h1 class="text-xl font-black tracking-tight">Operator Panel</h1>
      <p class="text-[10px] text-accent-blue font-bold uppercase tracking-widest flex items-center gap-1">
        <span class="w-1.5 h-1.5 rounded-full bg-accent-green animate-pulse"></span>
        Live Dashboard
      </p>
    </div>
    <div class="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center bg-white/5 relative">
      <span class="material-symbols-outlined text-white/70">notifications</span>
      <div class="absolute top-2 right-2 w-2 h-2 bg-accent-pink rounded-full border border-brand-navy"></div>
    </div>
  </div>

  <!-- Scroll Area -->
  <div class="flex-1 overflow-y-auto px-5 space-y-6 pb-28 no-scrollbar relative z-10">
    <!-- KPI Cards -->
    <div class="grid grid-cols-3 gap-3">
      <div v-for="metric in store.metrics" :key="metric.label" 
           :class="['glass-card rounded-2xl p-3 flex flex-col gap-1', metric.cardClass]">
        <span :class="['text-[9px] font-bold uppercase', metric.textClass]">{{ metric.label }}</span>
        <span class="text-lg font-black">{{ metric.value }}</span>
        <span :class="['text-[8px] font-bold', metric.trendColor]">{{ metric.trend }}</span>
      </div>
    </div>

    <!-- Revenue Flow Chart -->
    <div class="glass-card rounded-3xl p-5 relative overflow-hidden">
      <div class="flex justify-between items-center mb-6">
        <div>
          <h2 class="text-sm font-bold">Revenue Flow</h2>
          <p class="text-[10px] text-white/40">Last 24 Hours</p>
        </div>
        <div class="flex gap-3">
          <div class="flex items-center gap-1.5">
            <div class="w-2 h-2 rounded-full bg-accent-pink"></div>
            <span class="text-[9px] font-bold text-white/60">Rev</span>
          </div>
          <div class="flex items-center gap-1.5">
            <div class="w-2 h-2 rounded-full bg-accent-green"></div>
            <span class="text-[9px] font-bold text-white/60">With</span>
          </div>
        </div>
      </div>
      <div class="h-40 w-full relative flex items-end justify-between px-1">
        <svg class="absolute inset-0 w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 100 100">
          <path class="neon-line" d="M0,80 Q10,75 20,40 T40,60 T60,20 T80,45 T100,30" fill="none" stroke="#ec4899" stroke-width="2.5"></path>
          <path class="neon-line" d="M0,90 Q10,85 20,70 T40,80 T60,65 T80,75 T100,55" fill="none" stroke="#22c55e" stroke-width="2.5"></path>
        </svg>
        <div class="absolute inset-0 flex flex-col justify-between opacity-5 pointer-events-none">
          <div class="w-full h-[1px] bg-white"></div>
          <div class="w-full h-[1px] bg-white"></div>
          <div class="w-full h-[1px] bg-white"></div>
          <div class="w-full h-[1px] bg-white"></div>
        </div>
      </div>
      <div class="flex justify-between mt-4 px-1">
        <span v-for="time in ['04:00', '08:00', '12:00', '16:00', '20:00', '00:00']" 
              :key="time" class="text-[8px] font-bold text-white/30 tracking-tighter">{{ time }}</span>
      </div>
    </div>

    <!-- Secondary Stats Grid -->
    <div class="grid grid-cols-2 gap-4">
      <div class="glass-card rounded-2xl p-4 flex flex-col items-center">
        <h3 class="text-[10px] font-bold uppercase tracking-wider text-white/60 mb-4 w-full text-left">Popular Games</h3>
        <div class="relative w-24 h-24 flex items-center justify-center">
          <svg class="w-full h-full -rotate-90" viewBox="0 0 36 36">
            <circle cx="18" cy="18" fill="none" r="16" stroke="rgba(255,255,255,0.05)" stroke-width="3"></circle>
            <circle class="neon-line" cx="18" cy="18" fill="none" r="16" stroke="#ec4899" stroke-dasharray="40 100" stroke-width="3"></circle>
            <circle class="neon-line" cx="18" cy="18" fill="none" r="16" stroke="#22c55e" stroke-dasharray="25 100" stroke-dashoffset="-40" stroke-width="3"></circle>
            <circle class="neon-line" cx="18" cy="18" fill="none" r="16" stroke="#eab308" stroke-dasharray="20 100" stroke-dashoffset="-65" stroke-width="3"></circle>
          </svg>
          <div class="absolute flex flex-col items-center">
            <span class="text-xs font-black">Top 3</span>
          </div>
        </div>
        <div class="mt-4 space-y-1 w-full">
          <div class="flex justify-between items-center text-[8px] font-bold" v-for="game in store.gameStats" :key="game.name">
            <span :class="game.colorClass">{{ game.name }}</span>
            <span>{{ game.value }}%</span>
          </div>
        </div>
      </div>
      <div class="glass-card rounded-2xl p-4">
        <h3 class="text-[10px] font-bold uppercase tracking-wider text-white/60 mb-4">Hourly Traffic</h3>
        <div class="h-24 flex items-end justify-between gap-1">
          <div v-for="(bar, index) in store.trafficData" :key="index"
               :class="['w-full rounded-t-sm transition-all duration-500', bar.highlight ? 'bg-accent-blue/80 shadow-[0_0_8px_rgba(59,130,246,0.5)]' : 'bg-accent-blue/30']"
               :style="{ height: bar.height }">
          </div>
        </div>
        <div class="flex justify-between mt-3 text-[8px] font-bold text-white/30">
          <span>12p</span>
          <span>3p</span>
          <span>6p</span>
          <span>9p</span>
        </div>
      </div>
    </div>

    <!-- Recent Activity List -->
    <div class="space-y-3">
      <div class="flex justify-between items-center">
        <h2 class="text-[10px] font-bold uppercase tracking-widest text-white/50">Recent Activity</h2>
        <button class="text-[9px] text-accent-blue font-bold hover:text-white transition-colors">View All</button>
      </div>
      <div v-for="activity in store.recentActivity" :key="activity.id"
           class="glass-card rounded-2xl p-3 flex items-center justify-between border-l-4 transition-transform active:scale-95"
           :class="activity.type === 'withdrawal' ? 'border-accent-pink' : 'border-accent-green'">
        <div class="flex items-center gap-3">
          <div v-if="activity.img" class="w-8 h-8 rounded-full overflow-hidden border border-white/20">
            <img :src="activity.img" alt="Player" class="w-full h-full object-cover"/>
          </div>
          <div v-else class="w-8 h-8 rounded-full overflow-hidden border border-white/20 flex items-center justify-center bg-brand-purple-deep">
            <span class="text-[10px] font-bold">{{ activity.initials }}</span>
          </div>
          <div>
            <p class="text-xs font-bold">{{ activity.user }}</p>
            <p class="text-[8px] text-white/40 uppercase">{{ activity.desc }} • {{ activity.time }}</p>
          </div>
        </div>
        <span :class="['text-xs font-black', activity.type === 'withdrawal' ? 'text-accent-pink' : 'text-accent-green']">
          {{ activity.amount }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useOperatorStore } from '@/stores/operator.store';
const store = useOperatorStore();
</script>
EOF

echo "Creating src/components/operators/LiveFeed.vue..."
cat << 'EOF' > src/components/operators/LiveFeed.vue
<template>
  <!-- Feed Header -->
  <div class="px-6 py-4 flex items-center justify-between shrink-0 relative z-10">
    <div>
      <h1 class="text-xl font-black tracking-tight uppercase">Live Feed</h1>
      <p class="text-[10px] text-accent-blue font-bold uppercase tracking-widest">Real-time monitoring</p>
    </div>
    <div class="glass-card flex items-center gap-2 px-3 py-1.5 rounded-full">
      <div class="w-2 h-2 bg-accent-green rounded-full pulse-indicator shadow-[0_0_8px_#22c55e]"></div>
      <span class="text-[11px] font-bold">Live Players: <span class="text-accent-green">1,204</span></span>
    </div>
  </div>

  <!-- Feed Content -->
  <div class="flex-1 overflow-y-auto px-5 space-y-3 pb-24 pt-2 no-scrollbar relative z-10">
    <div v-for="item in store.feedItems" :key="item.id" 
         class="glass-card rounded-2xl p-3 flex items-center justify-between relative overflow-hidden transition-all hover:bg-white/5"
         :class="[
           item.type === 'jackpot' ? 'big-win-border' : '',
           item.type === 'win' ? 'win-glow' : '',
           item.type === 'bet' ? 'opacity-70' : ''
         ]">
      
      <!-- Jackpot Label -->
      <div v-if="item.type === 'jackpot' || item.type === 'big-win'" 
           class="absolute top-0 right-0 px-2 py-0.5 bg-accent-yellow text-[8px] font-black text-black rounded-bl-lg uppercase">
        {{ item.label || 'Big Win' }}
      </div>

      <div class="flex items-center gap-3">
        <!-- Avatar -->
        <div class="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center relative"
             :class="[
               item.type === 'jackpot' || item.type === 'big-win' ? 'border-2 border-accent-yellow' : 
               item.type === 'win' ? 'border border-accent-green/30' : 
               'border border-white/10 bg-white/5'
             ]">
          <img v-if="item.img" :src="item.img" alt="Player" class="w-full h-full object-cover"/>
          <span v-else class="text-[10px] font-black">{{ item.initials }}</span>
        </div>

        <!-- Text Info -->
        <div>
          <div class="flex items-center gap-2">
            <p class="text-xs font-bold" :class="item.type === 'jackpot' || item.type === 'big-win' ? 'text-accent-yellow' : ''">{{ item.user }}</p>
            <span class="text-[8px] text-white/40 font-medium">{{ item.time }}</span>
          </div>
          <p class="text-sm font-black text-white" v-if="item.type !== 'bet'">
            Won <span class="text-accent-green">{{ item.amount }}</span> on {{ item.game }}
          </p>
          <p class="text-[11px] font-medium text-white/80" v-else>
            Bet <span class="text-accent-pink font-bold">{{ item.amount }}</span> on {{ item.game }}
          </p>
        </div>
      </div>

      <!-- Icon -->
      <span class="material-symbols-outlined text-xl"
            :class="[
              item.type === 'jackpot' ? 'text-accent-yellow' : 
              item.type === 'big-win' ? 'text-accent-yellow' : 
              item.type === 'win' ? 'text-accent-green opacity-50' : 
              'text-white/20'
            ]">
        {{ item.icon }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useOperatorStore } from '@/stores/operator.store';
const store = useOperatorStore();
</script>
EOF

echo "Creating src/components/operators/PlayersList.vue..."
cat << 'EOF' > src/components/operators/PlayersList.vue
<template>
  <div class="w-full h-full flex flex-col">
    <!-- Player Header -->
    <div class="px-6 py-4 flex items-center justify-between shrink-0 relative z-10">
      <div>
        <h1 class="text-xl font-black tracking-tight">Player Directory</h1>
        <p class="text-[10px] text-accent-blue font-bold uppercase tracking-widest">Management Console v2.4</p>
      </div>
      <button class="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center bg-white/5 active:scale-95 transition-transform">
        <span class="material-icons text-white/70">tune</span>
      </button>
    </div>

    <!-- Scroll Area -->
    <div class="flex-1 overflow-y-auto px-5 space-y-6 pb-28 no-scrollbar relative z-10">
      <!-- Player Stats Grid -->
      <div class="grid grid-cols-3 gap-3">
        <div class="glass-card neon-card-blue rounded-2xl p-3 flex flex-col gap-1 items-center text-center">
          <span class="text-[9px] font-bold uppercase text-accent-blue">Total</span>
          <span class="text-lg font-black">1,240</span>
        </div>
        <div class="glass-card neon-card-green rounded-2xl p-3 flex flex-col gap-1 items-center text-center relative">
          <div class="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-accent-green animate-pulse"></div>
          <span class="text-[9px] font-bold uppercase text-accent-green">Active</span>
          <span class="text-lg font-black">84</span>
        </div>
        <div class="glass-card neon-card-pink rounded-2xl p-3 flex flex-col gap-1 items-center text-center">
          <span class="text-[9px] font-bold uppercase text-accent-pink">Sales</span>
          <span class="text-lg font-black">12.5k</span>
        </div>
      </div>

      <!-- Search Bar -->
      <div class="relative">
        <div class="absolute inset-y-0 left-4 flex items-center pointer-events-none">
          <span class="material-icons text-white/40">search</span>
        </div>
        <input class="w-full bg-white/5 border border-white/10 focus:border-accent-pink/50 focus:ring-1 focus:ring-accent-pink/50 rounded-xl py-3 pl-12 pr-4 text-sm text-white placeholder-white/30 transition-all outline-none backdrop-blur-md" 
               placeholder="Search by player name or ID..." type="text"/>
      </div>

      <!-- List Header -->
      <div class="flex items-center justify-between">
        <h2 class="text-[10px] font-bold uppercase tracking-widest text-white/50">Player List</h2>
        <span class="text-[9px] bg-accent-blue/10 text-accent-blue border border-accent-blue/20 px-2 py-0.5 rounded-full font-bold">LIVE FEED</span>
      </div>

      <!-- Player List -->
      <div class="space-y-3">
        <div v-for="player in store.playerDirectory" :key="player.name"
             class="glass-card rounded-2xl p-3 flex items-center justify-between transition-all active:scale-95 group hover:bg-white/5">
          <div class="flex items-center gap-3">
            <div class="relative">
              <img :src="player.img" alt="Avatar" class="w-10 h-10 rounded-full object-cover border border-white/10"/>
              <div class="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 border-2 border-brand-navy rounded-full" 
                   :class="player.statusColor === 'bg-brand-cyan' ? 'bg-accent-green' : 'bg-slate-500'"></div>
            </div>
            <div>
              <h3 class="text-xs font-bold group-hover:text-accent-pink transition-colors">{{ player.name }}</h3>
              <div class="flex items-center gap-1">
                <span class="material-icons text-[10px] text-accent-blue">account_balance_wallet</span>
                <p class="text-[10px] text-white/60 font-medium">{{ player.credits }} Credits</p>
              </div>
            </div>
          </div>
          <button @click="store.selectPlayer(player)" class="px-3 py-1.5 border border-white/10 bg-white/5 text-[9px] font-bold uppercase rounded-lg hover:bg-accent-blue hover:border-accent-blue hover:text-white transition-all">
            View
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useOperatorStore } from '@/stores/operator.store';
const store = useOperatorStore();
</script>
EOF

echo "Creating src/components/operators/PlayerDetails.vue..."
cat << 'EOF' > src/components/operators/PlayerDetails.vue
<template>
  <div class="w-full h-full flex flex-col relative z-20">
    <!-- Profile Header -->
    <div class="px-6 pt-2 pb-4 flex flex-col items-center shrink-0">
      <img alt="Cash Flow Casino" class="h-8 w-auto object-contain opacity-50 mb-2" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCuZGM5Xldx4TxQufBbz9HLI2Tk-xeXUn9yI_PyZWlBerGLFd2YSMV8BggC7kLAGFn_VMkc9FI5CCtWMdR6yZ15zjOkbRF0u-MUsbQwCdy2vHH7RHlLyAuOUpQSem2U6p05UuYTo8fO9CK5FiD_WpkON0yRaT_cExvxGrYWI6DlvbO2gOnluPeR_10e4er_HsmfzGA8eUzVbL_qqMnFG4VK-rMu1D3Po71UXlRtwzCgr6rS44Z5BJtQBWVnNsi3ejTY9ubPgibzjpAu"/>
      <div class="flex items-center w-full">
        <button @click="store.clearSelectedPlayer()" class="w-10 h-10 flex items-center justify-start">
          <span class="material-symbols-outlined text-white/60">arrow_back_ios</span>
        </button>
        <h1 class="flex-1 text-center text-sm font-bold uppercase tracking-widest text-white/70">Player Profile</h1>
        <div class="w-10"></div>
      </div>
    </div>

    <!-- Profile Card -->
    <div class="px-5 shrink-0">
      <div class="glass-card neon-card-blue rounded-[2rem] p-6 flex flex-col items-center text-center">
        <div class="relative mb-4">
          <div class="w-24 h-24 rounded-full border-4 border-accent-blue/30 overflow-hidden bg-brand-purple-deep shadow-lg">
            <img :src="store.selectedPlayer?.img" alt="Player" class="w-full h-full object-cover"/>
          </div>
          <div class="absolute bottom-1 right-1 w-5 h-5 bg-accent-green rounded-full border-4 border-[#1e1b4b]"></div>
        </div>
        <h2 class="text-2xl font-black mb-0.5">{{ store.selectedPlayer?.name }}</h2>
        <p class="text-[10px] font-bold text-accent-blue uppercase tracking-widest mb-4">Verified VIP • ID: #{{ Math.floor(Math.random() * 90000) + 10000 }}</p>
        <div class="w-full flex flex-col items-center bg-white/5 rounded-2xl p-4 border border-white/5">
          <span class="text-[10px] font-bold text-white/40 uppercase mb-1">Total Balance</span>
          <span class="text-3xl font-black text-accent-green">${{ store.selectedPlayer?.credits }}</span>
        </div>
      </div>
    </div>

    <!-- Wagering Bar -->
    <div class="px-6 mt-6 shrink-0">
      <div class="flex justify-between items-end mb-2">
        <span class="text-[10px] font-bold uppercase tracking-wider text-white/50">Wagering Requirement</span>
        <span class="text-sm font-black text-accent-blue">65%</span>
      </div>
      <div class="w-full h-3 bg-white/5 rounded-full overflow-hidden border border-white/10 p-[1px]">
        <div class="h-full bg-gradient-to-r from-accent-blue to-accent-purple rounded-full w-[65%] shadow-[0_0_10px_rgba(59,130,246,0.5)]"></div>
      </div>
    </div>

    <!-- Action Buttons -->
    <div class="px-5 mt-6 grid grid-cols-2 gap-4 shrink-0">
      <button class="bg-accent-green text-black font-black py-4 rounded-2xl flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(34,197,94,0.3)] active:scale-95 transition-transform uppercase text-xs tracking-widest">
        <span class="material-symbols-outlined text-xl">add_circle</span>
        Deposit
      </button>
      <button class="bg-accent-pink text-white font-black py-4 rounded-2xl flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(236,72,153,0.3)] active:scale-95 transition-transform uppercase text-xs tracking-widest">
        <span class="material-symbols-outlined text-xl">payments</span>
        Withdraw
      </button>
    </div>

    <!-- Tabs & List -->
    <div class="mt-8 flex-1 flex flex-col overflow-hidden">
      <div class="flex px-6 border-b border-white/10 shrink-0">
        <button class="flex-1 py-4 text-[10px] font-bold uppercase tracking-wider text-white/40 tab-active">Highest Wins</button>
        <button class="flex-1 py-4 text-[10px] font-bold uppercase tracking-wider text-white/40">Deposits</button>
        <button class="flex-1 py-4 text-[10px] font-bold uppercase tracking-wider text-white/40">Withdrawals</button>
      </div>
      <div class="flex-1 overflow-y-auto px-5 py-4 space-y-3 pb-28">
        <div class="glass-card neon-card-pink rounded-2xl p-4 flex items-center justify-between border border-white/10">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-accent-pink/20 flex items-center justify-center">
              <span class="material-symbols-outlined text-accent-pink">pending_actions</span>
            </div>
            <div>
              <h4 class="text-sm font-bold">Pending Payout</h4>
              <p class="text-[10px] text-white/40">24 Oct 2023, 11:20 PM</p>
            </div>
          </div>
          <div class="flex flex-col items-end gap-2">
            <span class="text-sm font-black text-white">$450.00</span>
            <div class="flex gap-1">
              <button class="bg-accent-green/20 text-accent-green px-2 py-1 rounded text-[10px] font-bold uppercase border border-accent-green/30">Approve</button>
              <button class="bg-accent-pink/20 text-accent-pink px-2 py-1 rounded text-[10px] font-bold uppercase border border-accent-pink/30">Deny</button>
            </div>
          </div>
        </div>
        <div class="glass-card rounded-2xl p-4 flex items-center justify-between border border-white/10">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-accent-yellow/20 flex items-center justify-center">
              <span class="material-symbols-outlined text-accent-yellow">military_tech</span>
            </div>
            <div>
              <h4 class="text-sm font-bold">Mega Win: Dragon's Den</h4>
              <p class="text-[10px] text-white/40">22 Oct 2023, 09:45 AM</p>
            </div>
          </div>
          <div class="text-right">
            <span class="text-sm font-black text-accent-green">+$3,200.00</span>
          </div>
        </div>
        <div class="glass-card rounded-2xl p-4 flex items-center justify-between border border-white/10">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-accent-blue/20 flex items-center justify-center">
              <span class="material-symbols-outlined text-accent-blue">account_balance_wallet</span>
            </div>
            <div>
              <h4 class="text-sm font-bold">Crypto Deposit</h4>
              <p class="text-[10px] text-white/40">20 Oct 2023, 02:15 PM</p>
            </div>
          </div>
          <div class="text-right">
            <span class="text-sm font-black text-white">+$1,000.00</span>
          </div>
        </div>
        <div class="glass-card rounded-2xl p-4 flex items-center justify-between border border-white/10">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-accent-purple/20 flex items-center justify-center">
              <span class="material-symbols-outlined text-accent-purple">star</span>
            </div>
            <div>
              <h4 class="text-sm font-bold">Jackpot Drop</h4>
              <p class="text-[10px] text-white/40">18 Oct 2023, 11:30 PM</p>
            </div>
          </div>
          <div class="text-right">
            <span class="text-sm font-black text-accent-green">+$5,800.00</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useOperatorStore } from '@/stores/operator.store';
const store = useOperatorStore();
</script>
EOF

echo "Creating src/components/operators/GameList.vue..."
cat << 'EOF' > src/components/operators/GameList.vue
<template>
  <div class="w-full h-full flex flex-col">
    <!-- Header -->
    <div class="px-6 py-4 flex items-center justify-between shrink-0 relative z-10">
      <div>
        <h1 class="text-xl font-black tracking-tight uppercase">Game Stats</h1>
        <p class="text-[10px] text-accent-blue font-bold uppercase tracking-widest">Performance Analytics</p>
      </div>
      <div class="glass-card flex items-center gap-2 px-3 py-1.5 rounded-full border-accent-purple/30">
        <span class="material-symbols-outlined text-accent-purple text-sm">calendar_today</span>
        <span class="text-[10px] font-bold uppercase tracking-wider text-white/70">Last 24h</span>
      </div>
    </div>

    <!-- Summary Grid -->
    <div class="px-5 py-4 grid grid-cols-3 gap-3 shrink-0 relative z-10">
      <div class="glass-card rounded-2xl p-3 flex flex-col items-center text-center">
        <span class="text-[8px] font-bold text-white/50 uppercase tracking-tighter mb-1">Total GGR</span>
        <span class="text-sm font-black text-accent-green">$142.5k</span>
        <div class="mt-1 flex items-center text-[7px] text-accent-green">
          <span class="material-symbols-outlined text-[8px]">trending_up</span> 12%
        </div>
      </div>
      <div class="glass-card rounded-2xl p-3 flex flex-col items-center text-center border-accent-pink/20">
        <span class="text-[8px] font-bold text-white/50 uppercase tracking-tighter mb-1">Top Game</span>
        <span class="text-sm font-black text-white">Slots</span>
        <span class="text-[7px] text-white/40 uppercase mt-1">4.2k Play</span>
      </div>
      <div class="glass-card rounded-2xl p-3 flex flex-col items-center text-center">
        <span class="text-[8px] font-bold text-white/50 uppercase tracking-tighter mb-1">House Edge</span>
        <span class="text-sm font-black text-accent-blue">3.42%</span>
        <div class="mt-1 flex items-center text-[7px] text-white/30">
          Target: 3.5%
        </div>
      </div>
    </div>

    <!-- Game List Scroll Area -->
    <div class="flex-1 overflow-y-auto px-5 space-y-3 pb-28 pt-2 no-scrollbar relative z-10">
      <div v-for="game in store.gamesList" :key="game.name" 
           @click="store.selectGame(game)"
           class="glass-card rounded-2xl p-4 flex flex-col gap-3 relative overflow-hidden active:scale-95 transition-transform"
           :class="game.borderClass">
        
        <div v-if="game.highlight" class="absolute top-0 right-0 px-2 py-1 bg-accent-yellow text-[8px] font-black text-black rounded-bl-lg uppercase tracking-wider">Top Performer</div>
        
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-xl flex items-center justify-center border"
                 :class="`bg-${game.color}/10 border-${game.color}/30`">
              <span class="material-symbols-outlined text-3xl" :class="`text-${game.color}`">{{ game.icon }}</span>
            </div>
            <div>
              <h3 class="text-sm font-black">{{ game.name }}</h3>
              <p class="text-[10px] text-white/40">Active: {{ game.active }} players</p>
            </div>
          </div>
          <div class="w-20 h-8">
            <svg class="w-full h-full" viewBox="0 0 100 40">
              <path class="chart-line" :d="game.chartPath" fill="none" :stroke="game.stroke" stroke-width="2"></path>
            </svg>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4 border-t border-white/5 pt-3">
          <div>
            <p class="text-[9px] text-white/40 uppercase font-bold">Total Bet</p>
            <p class="text-xs font-black text-white">{{ game.totalBet }}</p>
          </div>
          <div>
            <p class="text-[9px] text-white/40 uppercase font-bold">Payout</p>
            <p class="text-xs font-black text-accent-green">{{ game.payout }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useOperatorStore } from '@/stores/operator.store';
const store = useOperatorStore();
</script>
EOF

echo "Creating src/components/operators/GameDetails.vue..."
cat << 'EOF' > src/components/operators/GameDetails.vue
<template>
  <div class="w-full h-full flex flex-col relative z-20">
    <!-- Detail Header -->
    <div class="px-6 py-4 flex items-center justify-between shrink-0 relative z-10">
      <div class="flex items-center gap-3">
        <button @click="store.clearSelectedGame()" class="w-8 h-8 flex items-center justify-center rounded-full bg-white/5 active:bg-white/10">
          <span class="material-symbols-outlined text-xl">chevron_left</span>
        </button>
        <div>
          <h1 class="text-lg font-black tracking-tight uppercase">Detailed Performance</h1>
          <p class="text-[10px] text-accent-pink font-bold uppercase tracking-widest">Cash Flow Casino</p>
        </div>
      </div>
      <div class="flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-green/10 border border-accent-green/30">
        <div class="w-1.5 h-1.5 rounded-full bg-accent-green animate-pulse"></div>
        <span class="text-[10px] font-black text-accent-green uppercase tracking-wider">Live</span>
      </div>
    </div>

    <!-- Detail Content -->
    <div class="flex-1 overflow-y-auto px-5 space-y-5 pb-28 pt-4 no-scrollbar relative z-10">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-4">
          <div class="w-16 h-16 rounded-2xl flex items-center justify-center border shadow-[0_0_15px_rgba(234,179,8,0.2)]"
               :class="`bg-${store.selectedGame?.color}/10 border-${store.selectedGame?.color}/40`">
            <span class="material-symbols-outlined text-4xl" :class="`text-${store.selectedGame?.color}`">{{ store.selectedGame?.icon }}</span>
          </div>
          <div>
            <h2 class="text-xl font-black italic tracking-tight uppercase">{{ store.selectedGame?.name }}</h2>
            <div class="flex items-center gap-1">
              <span class="material-symbols-outlined text-xs text-white/50">group</span>
              <span class="text-xs font-bold text-white/70">{{ store.selectedGame?.active }} Live Players</span>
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
          <h3 class="text-xs font-bold uppercase tracking-widest text-white/80">Performance Over Time</h3>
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
            <path class="opacity-40" d="M0 120 L50 110 L100 125 L150 80 L200 100 L250 60 L300 75 L350 40" fill="none" stroke="#ec4899" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"></path>
            <path class="drop-shadow-[0_0_8px_rgba(59,130,246,0.6)]" d="M0 130 L50 100 L100 115 L150 70 L200 90 L250 50 L300 65 L350 30" fill="none" stroke="#3b82f6" stroke-linecap="round" stroke-linejoin="round" stroke-width="4"></path>
            <line stroke="rgba(255,255,255,0.1)" stroke-dasharray="4" x1="250" x2="250" y1="0" y2="140"></line>
            <circle class="shadow-lg shadow-blue-500/50" cx="250" cy="50" fill="#3b82f6" r="4"></circle>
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
          <h3 class="text-xs font-black uppercase tracking-widest text-white/80">Top Recent Wins</h3>
          <span class="text-[10px] text-accent-purple font-bold">View All</span>
        </div>
        <div class="space-y-2">
          <div class="glass-card rounded-2xl p-3 flex items-center justify-between neon-border-blue bg-white/[0.02]">
            <div class="flex items-center gap-3">
              <div class="relative">
                <img alt="avatar" class="w-10 h-10 rounded-xl border border-white/10" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBD0gaV7JV7EDxYrm014GpTBk_TtJc3LHe6j5fUNnIvNe2Z2LuKn4pdOM0Xr7UnrHNP9mA4bBCKUKPXBfGwXevhEzi0XpcTsB-pe-RzVCPfsMo81JvjKhfAObkljrq30wGXge2pPKArt6n23vtguL0uy5bJX3TVgYVH-Or7zAgfDsVJOncAa5L7CrjHY7_CXDsIlT1BSezWgY-TlxYv4p_TX-dMqZmXZUBttYshsN2MeCirLssA8CGLOUHtR_ipDEP8tQMb7V_MVZjr"/>
                <div class="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-accent-green border-2 border-brand-navy flex items-center justify-center">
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
                <img alt="avatar" class="w-10 h-10 rounded-xl border border-white/10" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCgp7iH99beECYuW9bg2wqADIE0K-HkAwaBZvf9QZBW3uVgJLn3DObqbh7Q5RiCLNT0JSVrydTyQAyUY0SqLgSCJwBo5dpOZa97pgZpviCveSnKm1PfmDvg3UoZQNlxxbv4E3gMWb6xyAtl-TudTBz6o6aie8nBZWqLqFhi24fdeVElCcPx3Bw5N3V2afh7PVLPL-1CkaJtDGiBw58lfCKG13wdltU9GhVA1QTvO_sUXHvKMwiduw5vYETKdAQhFFjztIkiH3qmaYVu"/>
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
                <img alt="avatar" class="w-10 h-10 rounded-xl border border-white/10" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCejQDqjWNL_-OZRVmSnugVD2wCX682spo7grYVMwr3HcGGvW6twJBrxLhZO4NWcfZViembrBb-an-5mRkeaty-uGOH8UyiDv0yeUBk4sI6HC4g12_aFg739oZhuhR0EesyV5PXQ-lVBfoDDezsCsQ0YHbeA-RZTuK6c2DwLRsWIZmIHYgJ4fhN0MeQ8hntGeuBSiEzjaIKG33yDz11CtZLOuP2K9O4wxfb0fsCVhsvfayX_rWTgMxjPBRrr1uAB4G4FT50tYZnKC2c"/>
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
import { useOperatorStore } from '@/stores/operator.store';
const store = useOperatorStore();
</script>
EOF

echo "Creating src/views/Operators.vue..."
cat << 'EOF' > src/views/Operators.vue
<template>
  <div class="w-full h-full flex justify-center items-center relative bg-[#020617] overflow-hidden animated-gradient">
    <!-- Mobile Container -->
    <div class="w-full max-w-[430px] h-full max-h-[932px] flex flex-col relative z-10 shadow-2xl overflow-hidden bg-brand-navy border-x border-white/5 backdrop-blur-sm bg-opacity-90">
      
      <!-- Animated Casino Background Layer -->
      <div class="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div v-for="p in particles" :key="p.id"
             class="absolute select-none font-bold"
             :class="[p.color, 'animate-float']"
             :style="{
               left: `${p.x}%`,
               fontSize: `${p.size}px`,
               animationDuration: `${p.duration}s`,
               animationDelay: `${p.delay}s`,
               textShadow: '0 0 10px currentColor'
             }">
          {{ p.symbol }}
        </div>
      </div>

      <!-- Status Bar (Shared) -->
      <div class="h-12 w-full flex items-center justify-between px-8 pt-2 shrink-0 relative z-10">
        <span class="text-xs font-semibold text-white">{{ store.currentTime }}</span>
        <div class="flex gap-1 items-center text-white">
          <span class="material-symbols-outlined text-[16px]">signal_cellular_alt</span>
          <span class="material-symbols-outlined text-[16px]">wifi</span>
          <span class="material-symbols-outlined text-[16px]">battery_full</span>
        </div>
      </div>

      <!-- Main Content Area -->
      <div class="flex-1 relative z-10 overflow-hidden flex flex-col text-white">
        <Dashboard v-if="store.activeTab === 'analytics'" />
        <LiveFeed v-else-if="store.activeTab === 'history'" />
        
        <template v-else-if="store.activeTab === 'players'">
          <PlayerDetails v-if="store.selectedPlayer" />
          <PlayersList v-else />
        </template>

        <template v-else-if="store.activeTab === 'games'">
          <GameDetails v-if="store.selectedGame" />
          <GameList v-else />
        </template>
      </div>

      <!-- Bottom Navigation -->
      <div class="absolute bottom-0 left-0 right-0 h-24 ios-blur bg-brand-navy/80 border-t border-white/10 px-6 flex items-start pt-4 justify-between z-50">
        <button v-for="tab in store.tabs" :key="tab.id"
                @click="store.setActiveTab(tab.id)"
                class="flex flex-col items-center gap-1 nav-item"
                :class="{ 'active': store.activeTab === tab.id }">
          <span class="material-symbols-outlined text-2xl">{{ tab.icon }}</span>
          <span class="text-[8px] font-bold uppercase tracking-tighter">{{ tab.label }}</span>
        </button>
      </div>

      <!-- Home Indicator -->
      <div class="absolute bottom-2 w-full flex justify-center pb-1 z-50 pointer-events-none">
        <div class="w-32 h-1 bg-white/20 rounded-full"></div>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useOperatorStore } from '@/stores/operator.store';
import Dashboard from '@/components/operators/Dashboard.vue';
import LiveFeed from '@/components/operators/LiveFeed.vue';
import PlayersList from '@/components/operators/PlayersList.vue';
import PlayerDetails from '@/components/operators/PlayerDetails.vue';
import GameList from '@/components/operators/GameList.vue';
import GameDetails from '@/components/operators/GameDetails.vue';

const store = useOperatorStore();
const particles = ref<any[]>([]);

onMounted(() => {
  store.updateTime();
  initParticles();
  setInterval(() => {
    store.updateTime();
  }, 10000);
});

const initParticles = () => {
  const symbols = ['♠', '♥', '♦', '♣', '$', '7', '🎲'];
  const colors = ['text-accent-pink', 'text-accent-green', 'text-accent-yellow', 'text-accent-blue', 'text-purple-500'];
  
  particles.value = Array.from({ length: 30 }, (_, i) => ({
    id: i,
    x: Math.random() * 100, 
    size: Math.random() * 24 + 10, 
    duration: Math.random() * 15 + 10, 
    delay: Math.random() * -20, 
    symbol: symbols[Math.floor(Math.random() * symbols.length)],
    color: colors[Math.floor(Math.random() * colors.length)],
  }));
};
</script>

<style>
/* Shared Styles for Operator Module */
.ios-blur {
  backdrop-filter: blur(25px);
  -webkit-backdrop-filter: blur(25px);
}
.glass-card {
  background: rgba(255, 255, 255, 0.03);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.08);
}
.animated-gradient {
  background: radial-gradient(circle at 50% 50%, #1e1b4b 0%, #020617 80%);
  background-size: 200% 200%;
  animation: gradientBG 15s ease infinite;
}
@keyframes gradientBG {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}
.neon-line {
  filter: drop-shadow(0 0 8px currentColor);
}
.nav-item {
  color: rgba(255, 255, 255, 0.5);
  transition: all 0.3s ease;
}
.nav-item.active {
  color: #ec4899;
  filter: drop-shadow(0 0 8px rgba(236, 72, 153, 0.6));
  transform: translateY(-2px);
}
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
@keyframes float {
  0% { transform: translateY(110vh) rotate(0deg); opacity: 0; }
  10% { opacity: 0.3; }
  90% { opacity: 0.3; }
  100% { transform: translateY(-20vh) rotate(360deg); opacity: 0; }
}
.animate-float {
  animation: float linear infinite;
}
.win-glow {
  box-shadow: 0 0 15px rgba(34, 197, 94, 0.2);
  border: 1px solid rgba(34, 197, 94, 0.4);
}
.big-win-border {
  border: 1px solid #eab308;
  box-shadow: 0 0 20px rgba(234, 179, 8, 0.25);
}
@keyframes pulse-green {
  0% { transform: scale(0.95); opacity: 0.5; }
  50% { transform: scale(1.1); opacity: 1; }
  100% { transform: scale(0.95); opacity: 0.5; }
}
.pulse-indicator {
  animation: pulse-green 2s infinite ease-in-out;
}
.tab-active {
  border-bottom: 2px solid #3b82f6;
  color: white;
}
.neon-card-green { border: 1px solid rgba(34, 197, 94, 0.4); box-shadow: 0 0 15px rgba(34, 197, 94, 0.15); }
.neon-card-pink { border: 1px solid rgba(236, 72, 153, 0.4); box-shadow: 0 0 15px rgba(236, 72, 153, 0.15); }
.neon-card-yellow { border: 1px solid rgba(234, 179, 8, 0.4); box-shadow: 0 0 15px rgba(234, 179, 8, 0.15); }
.neon-card-blue { border: 1px solid rgba(59, 130, 246, 0.4); box-shadow: 0 0 15px rgba(59, 130, 246, 0.15); }
.neon-border-blue { border: 1px solid rgba(59, 130, 246, 0.3); box-shadow: 0 0 10px rgba(59, 130, 246, 0.1); }
.neon-border-green { border: 1px solid rgba(34, 197, 94, 0.5); box-shadow: 0 0 15px rgba(34, 197, 94, 0.2); }
.neon-border-gold { border: 1px solid rgba(234, 179, 8, 0.6); box-shadow: 0 0 20px rgba(234, 179, 8, 0.25); }
.neon-border-purple { border: 1px solid rgba(109, 40, 217, 0.4); box-shadow: 0 0 15px rgba(109, 40, 217, 0.2); }
.chart-line { stroke-dasharray: 100; stroke-dashoffset: 0; }
.neon-glow-green { filter: drop-shadow(0 0 4px rgba(34, 197, 94, 0.6)); }
</style>
EOF

echo "Operator module created successfully."
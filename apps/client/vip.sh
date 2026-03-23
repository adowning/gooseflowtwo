#!/bin/bash

mkdir -p src/types src/stores src/components/rewards

# 1. Types
cat << 'EOF' > src/types/rewards.ts
export interface RewardBadge {
  text: string;
  bgClass: string;
}

export interface RewardItem {
  id: string;
  icon: string;
  badge?: RewardBadge;
  title: string;
  subtitleHtml?: string;
  actionText: string;
  actionId?: string;
}

export interface DailyRewardDay {
  day: number;
  status: 'today' | 'locked' | 'special';
  amount: string;
  title?: string;
  subtitle?: string;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  location: string;
  points: number;
  prize: string;
}

export interface RewardsData {
  rewardsList: RewardItem[];
  dailyRewards: DailyRewardDay[];
  leaderboard: LeaderboardEntry[];
  inviteStats: { invited: number; qualified: number; earned: number };
}
EOF

# 2. Pinia Store & Mock ORPC
cat << 'EOF' > src/stores/rewards.store.ts
import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { RewardsData } from '../types/rewards';

// Mock ORPC API
const mockOrpc = {
  rewards: {
    get: async (): Promise<RewardsData> => {
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve({
            rewardsList: [
              { id: '1', icon: '📅', title: 'Log in daily', subtitleHtml: 'Get guaranteed free rewards', actionText: 'CLAIM', actionId: 'claimDailyBtn' },
              { id: '2', icon: '🏆', title: 'Complete tasks and earn<br>rewards!', subtitleHtml: '<span class="text-lg leading-none">🪙</span> 50,000', actionText: 'START' },
              { id: '3', icon: '🎰', badge: { text: 'Game of the week', bgClass: 'bg-[#00c950]' }, title: 'Burning Wins 20: Classic<br>$$erieS', actionText: 'PLAY' },
              { id: '4', icon: '🆚', badge: { text: 'Team Race', bgClass: 'bg-[#6b21a8]' }, title: 'Race: Rise of Rivals', subtitleHtml: 'Split the Grand Prize <span class="text-[#20d866] font-bold flex items-center gap-1"><span class="text-sm">💵</span> 1,000.00</span>', actionText: 'JOIN', actionId: 'joinTeamRaceBtn' },
              { id: '5', icon: '🎡', title: 'Funrize Wheel', subtitleHtml: 'Max win <span class="text-[#f5c64f] font-bold flex items-center gap-0.5"><span class="text-sm">🪙</span> 220,000</span> <span class="text-[#20d866] font-bold flex items-center gap-0.5"><span class="text-sm">💵</span> 4.00</span>', actionText: 'SPIN' },
              { id: '6', icon: '💰', badge: { text: 'Best Deal', bgClass: 'bg-[#00a8cc]' }, title: '', subtitleHtml: '<div class="flex items-center gap-2"><span class="text-[#f5c64f] font-bold flex items-center gap-1 text-[15px]"><span class="text-lg">🪙</span> 2,000,000</span> <span class="text-white font-bold text-[15px]">+</span> <span class="text-[#20d866] font-bold flex items-center gap-1 text-[15px]"><span class="text-lg">💵</span> 100.00</span></div>', actionText: '$ 49.99' },
              { id: '7', icon: '🛍️', badge: { text: 'Most Popular', bgClass: 'bg-[#f97316]' }, title: '', subtitleHtml: '<div class="flex items-center gap-2"><span class="text-[#f5c64f] font-bold flex items-center gap-1 text-[15px]"><span class="text-lg">🪙</span> 875,000</span> <span class="text-white font-bold text-[15px]">+</span> <span class="text-[#20d866] font-bold flex items-center gap-1 text-[15px]"><span class="text-lg">💵</span> 50.00</span></div>', actionText: '$ 24.99' },
              { id: '8', icon: '🔥', badge: { text: 'Hot', bgClass: 'bg-[#84cc16]' }, title: '', subtitleHtml: '<div class="flex items-center gap-2"><span class="text-[#f5c64f] font-bold flex items-center gap-1 text-[15px]"><span class="text-lg">🪙</span> 225,000</span> <span class="text-white font-bold text-[15px]">+</span> <span class="text-[#20d866] font-bold flex items-center gap-1 text-[15px]"><span class="text-lg">💵</span> 12.50</span></div>', actionText: '$ 4.99' },
              { id: '9', icon: '🚩', title: 'Invite friends!', subtitleHtml: 'You earn <span class="text-[#f5c64f] font-bold flex items-center gap-0.5"><span class="text-sm">🪙</span> 900,000</span> <span class="text-white font-bold">+</span> <span class="text-[#20d866] font-bold flex items-center gap-0.5"><span class="text-sm">💵</span> 25.00</span>', actionText: 'COPY LINK', actionId: 'mainCopyLinkBtn' },
              { id: '10', icon: '🍀', title: 'Magic Clover', subtitleHtml: 'Ends in: <span class="text-white">00 H 28 M 56 S</span><br>Prizes still available: <span class="text-white">249</span>', actionText: 'OPEN' },
              { id: '11', icon: '👝', title: 'Daily PlayBack 5%', subtitleHtml: 'Get up to <div class="flex items-center gap-2 mt-0.5"><span class="text-[#f5c64f] font-bold flex items-center gap-1 text-[14px]"><span class="text-sm">🪙</span> 20,000</span> <span class="text-[#20d866] font-bold flex items-center gap-1 text-[14px]"><span class="text-sm">💵</span> 20.00</span></div>', actionText: 'MORE INFO', actionId: 'playbackInfoBtn' }
            ],
            dailyRewards: [
              { day: 1, status: 'today', amount: '0.20' },
              { day: 2, status: 'locked', amount: '0.20' },
              { day: 3, status: 'locked', amount: '0.20' },
              { day: 4, status: 'locked', amount: '0.20' },
              { day: 5, status: 'locked', amount: '0.20' },
              { day: 6, status: 'locked', amount: '0.20' },
              { day: 7, status: 'special', amount: '10 FREE PLAYS', title: '27 Very Cherry...', subtitle: 'in 27 Very Cherry: Classic $$...' }
            ],
            leaderboard: [
              { rank: 1, name: 'Aleisha L', location: 'Bakersville', points: 861, prize: '10.00' },
              { rank: 2, name: 'Ka V', location: 'Brooklyn Park', points: 756, prize: '9.00' },
              { rank: 3, name: 'Christo...', location: 'Shady Shores', points: 646, prize: '8.00' }
            ],
            inviteStats: { invited: 0, qualified: 0, earned: 0 }
          });
        }, 400);
      });
    }
  }
};

export const useRewardsStore = defineStore('rewards', () => {
  const data = ref<RewardsData | null>(null);
  const isLoading = ref(false);
  const isSheetOpen = ref(false);
  const activeModal = ref<string | null>(null);
  const toastMessage = ref<string | null>(null);

  const fetchRewardsData = async () => {
    isLoading.value = true;
    try {
      data.value = await mockOrpc.rewards.get();
    } catch (error) {
      console.error(error);
    } finally {
      isLoading.value = false;
    }
  };

  const openSheet = () => isSheetOpen.value = true;
  const closeSheet = () => isSheetOpen.value = false;

  const openModal = (modalId: string) => {
    closeSheet();
    activeModal.value = modalId;
  };

  const closeModal = () => {
    activeModal.value = null;
  };

  const showToast = (msg: string) => {
    toastMessage.value = msg;
    setTimeout(() => {
      if (toastMessage.value === msg) toastMessage.value = null;
    }, 2500);
  };

  return { 
    data, isLoading, isSheetOpen, activeModal, toastMessage, 
    fetchRewardsData, openSheet, closeSheet, openModal, closeModal, showToast 
  };
});
EOF

# 3. Bottom Sheet
cat << 'EOF' > src/components/rewards/RewardsBottomSheet.vue
<template>
  <div class="fixed inset-0 bg-black/70 z-40 transition-opacity duration-300" :class="store.isSheetOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'" @click="store.closeSheet()"></div>
  <div class="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-[#1b1734] z-50 rounded-t-[1.5rem] transform transition-transform duration-300 ease-out flex flex-col max-h-[90vh]" :class="store.isSheetOpen ? 'translate-y-0' : 'translate-y-full'">
    <div class="flex items-center justify-between p-5 border-b border-white/5 shrink-0 text-white">
      <div class="flex items-center gap-2">
        <h2 class="text-xl font-extrabold tracking-wide">Available Rewards</h2>
        <span class="bg-[#f9008d] text-white text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full">{{ store.data?.rewardsList.length || 0 }}</span>
      </div>
      <button @click="store.closeSheet()" class="text-gray-400 hover:text-white transition-colors p-1">
        <span class="material-symbols-outlined">close</span>
      </button>
    </div>
    <div class="overflow-y-auto custom-scrollbar flex-1 pb-6 text-white">
      <div v-for="item in store.data?.rewardsList" :key="item.id" class="flex items-center justify-between p-4 border-b border-white/5 hover:bg-white/[0.02] transition-colors">
        <div class="flex items-center gap-4">
          <div class="w-10 h-10 text-3xl flex items-center justify-center drop-shadow-md">{{ item.icon }}</div>
          <div>
            <span v-if="item.badge" :class="item.badge.bgClass" class="text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider mb-1 inline-block">{{ item.badge.text }}</span>
            <div v-if="item.title" class="font-bold text-[15px] leading-tight" v-html="item.title"></div>
            <div v-if="item.subtitleHtml" class="text-[#8c92a6] text-[13px] font-medium mt-0.5" v-html="item.subtitleHtml"></div>
          </div>
        </div>
        <button @click="handleAction(item.actionId)" class="bg-[#f9008d] hover:bg-[#d60079] text-white font-bold py-1.5 px-4 rounded-full text-xs min-w-[80px]">
          {{ item.actionText }}
        </button>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { useRewardsStore } from '../../stores/rewards.store';
const store = useRewardsStore();
const handleAction = (actionId?: string) => {
  if (actionId) store.openModal(actionId);
};
</script>
<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 4px; }
.custom-scrollbar::-webkit-scrollbar-track { background: rgba(255, 255, 255, 0.05); }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.2); border-radius: 4px; }
</style>
EOF

# 4. Daily Rewards Modal
cat << 'EOF' > src/components/rewards/DailyRewardsModal.vue
<template>
  <div class="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm transition-opacity duration-300 p-4 sm:p-8" :class="isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'">
    <div class="starry-bg text-slate-100 relative w-full max-w-[390px] h-[844px] max-h-[92vh] rounded-[3rem] border-[12px] border-slate-900 shadow-2xl overflow-hidden flex flex-col ring-1 ring-white/10 shrink-0 transform transition-transform duration-300" :class="isOpen ? 'scale-100' : 'scale-95'">
      <div class="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-slate-900 rounded-b-2xl z-50"></div>
      <div class="glowing-star" style="top: 15%; left: -20px; transform: scale(0.6);"></div>
      <div class="glowing-star" style="top: 40%; right: -30px; transform: scale(0.8);"></div>
      <div class="glowing-star" style="bottom: 10%; left: 30%; transform: scale(0.5);"></div>
      
      <div class="relative flex h-full w-full flex-col overflow-y-auto overflow-x-hidden pt-10 px-5 pb-6 no-scrollbar z-10">
        <div class="flex justify-end mb-2">
          <span @click="store.closeModal()" class="material-symbols-outlined text-white/80 cursor-pointer hover:text-white text-3xl font-light">close</span>
        </div>
        <div class="flex flex-col items-center pb-6">
          <h2 class="text-gradient-glow text-[44px] font-black leading-[1.05] tracking-wide text-center uppercase">Daily<br/>Rewards</h2>
          <p class="text-white text-[15px] font-bold leading-tight text-center mt-4">Log in daily — get guaranteed<br/>free rewards</p>
        </div>
        <div class="flex-1 w-full mx-auto max-w-[340px]">
          <div class="grid grid-cols-3 gap-2.5">
            <div v-for="day in days" :key="day.day" :class="[day.status === 'today' ? 'bg-[#f5009f] border-[#ff66c4] shadow-[0_0_20px_rgba(245,0,159,0.3)]' : day.status === 'locked' ? 'bg-[#2c1d5b] border-[#6b42e6]' : 'col-span-3 bg-gradient-to-r from-[#3d257a] to-[#2c1d5b] border-[#a882ff] flex-row h-[100px] mt-1.5', 'relative rounded-2xl p-2.5 flex items-center justify-between border overflow-hidden']">
              <div class="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-5 bg-[#170736] border-r border-inherit rounded-r-full z-20"></div>
              <div class="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-5 bg-[#170736] border-l border-inherit rounded-l-full z-20"></div>
              
              <template v-if="day.status !== 'special'">
                <div class="w-full flex flex-col h-full justify-between items-center z-10">
                  <div class="w-full flex justify-between items-center"><span class="text-white text-sm font-normal">Day {{day.day}}</span> <span v-if="day.status === 'locked'" class="material-symbols-outlined text-white/40 text-[18px]">lock</span></div>
                  <p class="text-white text-2xl font-black z-10 leading-none mt-auto">{{day.amount}}</p>
                </div>
              </template>
              
              <template v-else>
                <div class="flex-1 flex flex-col justify-between h-full py-0.5 z-10 min-w-0 ml-4">
                   <div class="flex justify-between items-start w-full"><span class="text-white text-sm font-normal">Day {{day.day}}</span><span class="material-symbols-outlined text-white/40 text-[18px]">lock</span></div>
                   <div class="flex flex-col mt-auto"><h4 class="text-white text-[19px] font-black tracking-wide leading-none">{{day.amount}}</h4><p class="text-slate-300 text-[11px] truncate mt-1">{{day.subtitle}}</p></div>
                </div>
              </template>
            </div>
          </div>
        </div>
        <div class="mt-8 mb-4">
          <button @click="store.openModal('verifyPhone')" class="w-full bg-[#f5009f] hover:bg-pink-500 text-white font-black py-4 rounded-full transition-all text-[15px] shadow-[0_4px_15px_rgba(245,0,159,0.4)]">VERIFY PHONE NUMBER</button>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import { useRewardsStore } from '../../stores/rewards.store';
const store = useRewardsStore();
const isOpen = computed(() => store.activeModal === 'claimDailyBtn');
const days = computed(() => store.data?.dailyRewards || []);
</script>
<style scoped>
.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
.starry-bg { background-color: #170736; background-image: radial-gradient(circle at 15% 25%, rgba(255,255,255,0.8) 1px, transparent 3px), radial-gradient(circle at 85% 15%, rgba(255,255,255,0.6) 2px, transparent 5px), radial-gradient(circle at 35% 75%, rgba(255,255,255,0.9) 1.5px, transparent 4px), radial-gradient(circle at 75% 85%, rgba(255,255,255,0.5) 1px, transparent 3px); }
.glowing-star { position: absolute; width: 150px; height: 150px; background: radial-gradient(circle, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0) 60%); border-radius: 50%; pointer-events: none; }
.text-gradient-glow { background: linear-gradient(180deg, #ffed4a 0%, #ffaa00 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; filter: drop-shadow(0px 4px 15px rgba(255, 170, 0, 0.4)); }
</style>
EOF

# 5. Invite Friends Modal
cat << 'EOF' > src/components/rewards/InviteFriendsModal.vue
<template>
  <div class="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm transition-opacity duration-300 p-4" :class="isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'">
    <div class="relative w-full max-w-[420px] max-h-[90vh] rounded-[1.5rem] bg-[#14102c] shadow-2xl flex flex-col transition-transform duration-300 overflow-y-auto custom-scrollbar overflow-x-hidden" :class="isOpen ? 'scale-100' : 'scale-95'">
      <div class="sticky top-0 bg-[#14102c] z-20 flex justify-between items-center p-5 border-b border-white/10 shrink-0">
        <h2 class="text-[19px] font-extrabold text-white">Invite Friends</h2>
        <button @click="store.closeModal()" class="text-white/60 hover:text-white transition-colors"><span class="material-symbols-outlined">close</span></button>
      </div>
      <div class="flex flex-col w-full pb-0">
        <div class="bg-[#1b0b3b] p-6 rounded-xl mx-5 mt-5 flex flex-col items-center border border-[#3b1c7a] shadow-lg">
          <p class="text-white text-[13px] mb-1">Your promo code is</p>
          <div @click="copyLink" class="text-[#8973eb] font-bold text-lg flex items-center gap-1.5 mb-6 cursor-pointer hover:text-white">FEZV60 <span class="material-symbols-outlined text-[16px]">content_copy</span></div>
          <button @click="copyLink" class="w-full border-[1.5px] border-[#f9008d] text-[#f9008d] font-bold py-3.5 rounded-full mb-4 hover:bg-[#f9008d] hover:text-white transition-all">COPY LINK</button>
        </div>
        <div class="bg-[#130b2e] p-6 border-t border-white/5 mt-auto shrink-0 mt-8">
          <h4 class="text-white font-bold mb-5 uppercase text-[13px] tracking-widest">Friends Statistics</h4>
          <div class="grid grid-cols-3 gap-4">
             <div class="flex flex-col gap-1"><span class="text-white font-bold text-[19px]">{{ store.data?.inviteStats.invited || 0 }}</span><span class="text-[#8c92a6] text-[11px]">Friends invited</span></div>
             <div class="flex flex-col gap-1 pl-4 border-l border-white/10"><span class="text-white font-bold text-[19px]">{{ store.data?.inviteStats.qualified || 0 }}</span><span class="text-[#8c92a6] text-[11px]">Qualified</span></div>
             <div class="flex flex-col gap-1 pl-4 border-l border-white/10"><span class="text-[#f5c64f] font-bold text-[19px]">{{ store.data?.inviteStats.earned || 0 }}</span><span class="text-[#8c92a6] text-[11px]">Coins earned</span></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import { useRewardsStore } from '../../stores/rewards.store';
const store = useRewardsStore();
const isOpen = computed(() => store.activeModal === 'mainCopyLinkBtn');
const copyLink = () => { store.showToast('Link copied'); };
</script>
<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 4px; }
.custom-scrollbar::-webkit-scrollbar-track { background: rgba(255, 255, 255, 0.05); }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.2); border-radius: 4px; }
</style>
EOF

# 6. Verify Phone Modal
cat << 'EOF' > src/components/rewards/VerifyPhoneModal.vue
<template>
  <div class="fixed inset-0 z-[90] flex items-center justify-center bg-[#0d0b1a] transition-opacity duration-300" :class="isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'">
    <div class="relative w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-[400px] sm:rounded-[2rem] bg-[#0d0b1a] sm:shadow-2xl flex flex-col items-center px-6 py-10 transition-transform duration-300 overflow-y-auto" :class="isOpen ? 'scale-100' : 'scale-95'">
      <button @click="store.closeModal()" class="absolute top-6 right-6 z-20 text-white/60 hover:text-white transition-colors"><span class="material-symbols-outlined text-2xl">close</span></button>
      <button v-if="step === 2" @click="step = 1" class="absolute top-6 left-6 z-20 text-white/60 hover:text-white transition-colors"><span class="material-symbols-outlined text-2xl">arrow_back</span></button>

      <h2 class="text-white text-lg font-bold text-center leading-snug mt-12">Verify Your Phone Number<br>To Earn</h2>
      <div class="text-[#f5c64f] text-xl font-black text-center mb-8 uppercase tracking-wide mt-1">25,000 FREE COINS</div>

      <div v-if="step === 1" class="w-full flex flex-col gap-5 max-w-[320px]">
        <div class="flex flex-col gap-1.5">
          <label class="text-white/80 text-sm">Phone number</label>
          <div class="flex items-center bg-[#171332] border border-[#3b3272] rounded-lg px-3 py-3 focus-within:border-[#f9008d] transition-colors">
            <span class="text-xl mr-2">🇺🇸</span><span class="text-white/80 mr-2 border-r border-white/20 pr-2">+1</span>
            <input v-model="phone" type="tel" maxlength="10" placeholder="(555) 555 5555" class="bg-transparent border-none outline-none text-white w-full placeholder-white/30 p-0 text-base">
          </div>
        </div>
        <label class="flex items-start gap-3 cursor-pointer group mt-1">
          <input v-model="permission" type="checkbox" class="w-5 h-5 border border-[#3b3272] rounded bg-[#171332] checked:bg-[#f9008d] checked:border-[#f9008d] cursor-pointer">
          <span class="text-white/80 text-[13px] leading-tight group-hover:text-white select-none">I give permission to using my phone number to receive SMS</span>
        </label>
        <button :disabled="!isValid" @click="step = 2" class="w-full bg-[#f9008d] hover:bg-[#d60079] text-white font-bold py-3.5 rounded-full transition-colors text-[15px] disabled:opacity-50 disabled:cursor-not-allowed mt-2">SEND VERIFICATION CODE</button>
      </div>

      <div v-if="step === 2" class="w-full flex flex-col items-center gap-4 max-w-[320px]">
        <div class="text-center text-white/90 text-[15px] leading-relaxed">
          A sms has been sent to<br><span class="font-bold">+1 {{ phone }}</span><br>Please enter the code provided
        </div>
        <button @click="step = 1" class="text-[#5161c4] text-[13px] underline hover:text-[#6a7ceb]">Edit phone number</button>
        <div class="flex gap-4 justify-center mt-4">
          <input v-for="(code, i) in smsCodes" :key="i" v-model="smsCodes[i]" type="text" maxlength="1" class="w-10 h-10 bg-transparent border-b-2 border-[#3b3272] text-white text-center text-2xl focus:border-[#f9008d] outline-none transition-colors">
        </div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRewardsStore } from '../../stores/rewards.store';
const store = useRewardsStore();
const isOpen = computed(() => store.activeModal === 'verifyPhone');
const step = ref(1);
const phone = ref('');
const permission = ref(false);
const smsCodes = ref(['', '', '', '']);
const isValid = computed(() => phone.value.length === 10 && permission.value);
</script>
EOF

# 7. Team Race Modal
cat << 'EOF' > src/components/rewards/TeamRaceModal.vue
<template>
  <div class="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm transition-opacity duration-300 p-4 sm:p-8" :class="isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'">
    <div class="relative w-full max-w-[390px] h-full max-h-[844px] rounded-[2rem] overflow-hidden flex flex-col bg-gradient-to-b from-[#e031a5] via-[#850b9e] to-[#4c0570] shadow-2xl transition-transform duration-300 pb-6" :class="isOpen ? 'scale-100' : 'scale-95'">
      <button @click="store.closeModal()" class="absolute top-4 right-4 z-20 text-white/80 hover:text-white bg-black/20 rounded-full p-1 backdrop-blur-md"><span class="material-symbols-outlined text-2xl">close</span></button>
      <div class="flex-1 overflow-y-auto no-scrollbar flex flex-col relative z-10 px-5 pt-8">
        <h2 class="text-[36px] font-black italic tracking-wide text-white text-center drop-shadow-md mb-2 leading-none uppercase mt-20">Neon Trail</h2>
        <div class="flex items-center justify-center gap-2 mb-6">
          <div class="text-white text-[11px] font-black leading-[1.1] text-right flex flex-col justify-center italic"><span>PRIZE</span><span>POOL</span></div>
          <div class="flex items-center gap-2"><span class="text-[26px] drop-shadow-md">💵</span><span class="text-[36px] font-black text-white drop-shadow-md leading-none">130.00</span></div>
        </div>
        <button class="w-full bg-[#f9008d] hover:bg-pink-500 text-white font-black py-4 rounded-full mb-6 transition-all shadow-[0_4px_15px_rgba(249,0,141,0.4)] text-[16px]">PLAY NOW</button>
        <div class="flex flex-col mb-4">
          <div v-for="lb in store.data?.leaderboard" :key="lb.rank" class="flex items-center justify-between bg-white/10 backdrop-blur-sm rounded-[14px] p-3.5 mb-2.5 shadow-sm text-white">
            <div class="flex items-center gap-2.5 w-[45%]"><span class="text-[22px]">🏆</span><span class="text-white/80 font-bold text-[15px] min-w-[12px]">{{lb.rank}}</span><div class="flex flex-col min-w-0"><span class="font-bold text-[15px] truncate">{{lb.name}}</span><span class="text-white/60 text-[10px] truncate">{{lb.location}}</span></div></div>
            <div class="w-[25%] text-center font-bold text-[15px]">{{lb.points}}</div>
            <div class="w-[30%] text-right flex items-center justify-end gap-1.5"><span class="text-[16px]">💵</span><span class="font-black text-[15px]">{{lb.prize}}</span></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import { useRewardsStore } from '../../stores/rewards.store';
const store = useRewardsStore();
const isOpen = computed(() => store.activeModal === 'joinTeamRaceBtn');
</script>
<style scoped>
.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>
EOF

# 8. Daily Playback Modal
cat << 'EOF' > src/components/rewards/DailyPlaybackModal.vue
<template>
  <div class="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 backdrop-blur-sm transition-opacity duration-300 p-4" :class="isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'">
    <div class="relative w-full max-w-[360px] max-h-[90vh] rounded-[1.5rem] bg-[#14102c] shadow-2xl flex flex-col transition-transform duration-300" :class="isOpen ? 'scale-100' : 'scale-95'">
      <button @click="store.closeModal()" class="absolute top-4 right-4 z-20 text-white/60 hover:text-white transition-colors"><span class="material-symbols-outlined">close</span></button>
      <div class="overflow-y-auto p-6 pt-8 flex flex-col">
        <h2 class="text-[22px] font-extrabold text-white text-center mb-8">How Daily PlayBack Works</h2>
        <div class="flex flex-col gap-6 mb-8 text-white">
          <div class="flex gap-4"><div class="w-10 h-10 text-3xl flex items-center justify-center shrink-0 drop-shadow-md">🎰</div><div><div class="font-bold text-[15px] mb-1">Play and Spend</div><div class="text-[#8c92a6] text-[13px] leading-snug">Play Tournament Coins or free Promotional Entries daily to qualify for the Playback reward the following day.</div></div></div>
          <div class="flex gap-4"><div class="w-10 h-10 text-3xl flex items-center justify-center shrink-0 drop-shadow-md">🧮</div><div><div class="font-bold text-[15px] mb-1">Lose More Than You Win</div><div class="text-[#8c92a6] text-[13px] leading-snug">If you lose more Gold Coins or Promotional Entries than you win in a day, we'll give you a portion back.</div></div></div>
          <div class="flex gap-4"><div class="w-10 h-10 text-3xl flex items-center justify-center shrink-0 drop-shadow-md">👝</div><div><div class="font-bold text-[15px] mb-1">Get Coins Back</div><div class="text-[#8c92a6] text-[13px] leading-snug">Claim your coins back within 24 hours after award is calculated.</div></div></div>
        </div>
        <button @click="store.closeModal()" class="w-full bg-[#f9008d] hover:bg-[#d60079] text-white font-bold py-3.5 rounded-full transition-colors text-[15px] shadow-[0_4px_15px_rgba(249,0,141,0.3)] mt-auto">GOT IT</button>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import { useRewardsStore } from '../../stores/rewards.store';
const store = useRewardsStore();
const isOpen = computed(() => store.activeModal === 'playbackInfoBtn');
</script>
EOF

# 9. Toast Notification Component
cat << 'EOF' > src/components/rewards/RewardsToast.vue
<template>
  <div class="fixed bottom-8 left-1/2 transform -translate-x-1/2 transition-all duration-500 z-[110] pointer-events-none flex items-center gap-2 bg-[#00c950] text-white font-bold py-3 px-8 rounded-full shadow-[0_4px_20px_rgba(0,201,80,0.4)]" :class="store.toastMessage ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'">
    <span class="material-symbols-outlined text-lg">check_circle</span>
    {{ store.toastMessage }}
  </div>
</template>
<script setup lang="ts">
import { useRewardsStore } from '../../stores/rewards.store';
const store = useRewardsStore();
</script>
EOF

echo "Vue application rewards structure successfully generated! You can now use <RewardsBottomSheet />, <DailyRewardsModal />, etc., anywhere in your application."
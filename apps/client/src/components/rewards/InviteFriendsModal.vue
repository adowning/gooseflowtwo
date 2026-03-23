<template>
  <CashflowContainer
    title="Invite Friends"
    :shine="false"
    solid
    class="text-slate-100 w-full max-w-[420px] min-h-[600px] max-h-[85vh] flex flex-col !m-0 !mt-6 shadow-2xl"
    padding="0"
  >
    <div class="relative flex-1 flex flex-col w-full overflow-hidden">
      <!-- Header -->
      <div class="sticky top-0 z-30 flex justify-end items-center p-1 pb-4 shrink-0">
        <img
          src="/images/common/close.webp"
          @click="modalsStore.close()"
          class="w-12 h-12 cursor-pointer hover:scale-110 active:scale-95 transition-transform brightness-125 drop-shadow-lg"
        />
      </div>

      <!-- Content Body -->
      <div
        class="relative flex-1 flex flex-col w-full overflow-y-auto custom-scrollbar gap-4 overflow-x-hidden z-10"
      >
        <!-- 1. Info Box (Primary Hook) -->
        <div
          class="w-[95%] mx-auto p-6 rounded-xl mt-6 text-white text-[14px] border-white/10 relative overflow-hidden shrink-0"
        >
          <div
            class="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 blur-2xl"
          ></div>

          <h3 class="font-black text-[18px] mb-4 leading-none uppercase italic tracking-wide">
            Share
            <span class="text-[#f5c64f] drop-shadow-sm"
              >{{
                (
                  Number(shareRewardAmount.replace(/,/g, "")) +
                  Number(friendRewardAmount.replace(/,/g, ""))
                ).toLocaleString()
              }}
              Coins</span
            ><br />With Your Qualified Friend!
          </h3>

          <ul class="flex flex-col gap-4 mb-6 py-2">
            <li class="flex gap-3 items-start">
              <div
                class="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center shrink-0"
              >
                <span class="text-[#20d866] material-symbols-outlined text-[16px] font-bold"
                  >check</span
                >
              </div>
              <span class="opacity-95 font-medium leading-[1.3]"
                >Let your friends scan the QR code below.</span
              >
            </li>
            <li class="flex gap-3 items-start">
              <div
                class="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center shrink-0"
              >
                <span class="text-[#20d866] material-symbols-outlined text-[16px] font-bold"
                  >check</span
                >
              </div>
              <span class="opacity-95 font-medium leading-[1.3]"
                >Copy the promo code and share it with your friends so they can use it during
                registration.</span
              >
            </li>
            <li class="flex gap-3 items-start">
              <div
                class="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center shrink-0"
              >
                <span class="text-[#20d866] material-symbols-outlined text-[16px] font-bold"
                  >check</span
                >
              </div>
              <span class="opacity-95 font-medium leading-[1.3]"
                >Copy the link (which includes the promo code) and send it to your friends.</span
              >
            </li>
          </ul>

          <p class="mb-5 text-white/90 font-medium">
            You can send invitations directly to your friends and also share your referral link,
            promo code or a QR code on your Socials.
          </p>

          <div class="bg-black/30 rounded-xl p-4 border border-white/10 shadow-inner">
            <p class="font-black text-[16px] flex items-center gap-3">
              <span class="text-2xl drop-shadow-md">💰</span>
              <span
                >You receive <span class="text-[#f5c64f]">{{ shareRewardAmount }} Coins</span></span
              >
            </p>
            <div class="h-px bg-white/10 my-2 w-full"></div>
            <p class="font-black text-[16px] flex items-center gap-3">
              <span class="text-2xl drop-shadow-md">🎁</span>
              <span
                >Friend gets
                <span class="text-[#f5c64f]">{{ friendRewardAmount }} Coins</span></span
              >
            </p>
          </div>

          <p
            class="mt-5 text-center pt-2 text-white font-black italic uppercase tracking-tighter text-[13px] opacity-90"
          >
            {{ subtitleLine }}
          </p>
        </div>

        <!-- 2. QR Code & Links Box Area -->
        <div class="px-5 mt-12 mb-4 gap-2 flex flex-col items-center shrink-0">
          <!-- Integrated QR Card -->
          <div
            class="bg-white rounded-3xl p-6 w-full max-w-[280px] flex flex-col items-center shadow-2xl relative"
          >
            <!-- QR code image -->
            <div class="w-full aspect-square relative mb-4">
              <img :src="qrImageUrl" alt="QR Code" class="w-full h-full object-contain" />
              <!-- Center Logo (as seen in image) -->
              <div class="absolute inset-0 flex items-center justify-center">
                <div
                  class="w-10 h-10 rounded-full border-2 border-white overflow-hidden shadow-lg bg-slate-900"
                >
                  <img src="/images/logo.webp" class="w-full h-full object-cover" />
                </div>
              </div>
            </div>

            <p class="text-slate-900 text-[14px] font-bold mb-1 opacity-90">Your promo code is</p>
            <div
              @click="copyPromo"
              class="text-[#7a5af8] font-bold text-lg flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition-all border-b border-[#7a5af8]"
            >
              {{ promoCode }}
              <span class="material-symbols-outlined text-[18px]">content_copy</span>
            </div>
          </div>

          <!-- Buttons outside the card -->
          <div class="w-full mt-12 flex flex-col items-center gap-2">
            <button
              @click="copyLink"
              class="w-full max-w-[320px] bg-[#f9008d]/5 border-2 border-[#f9008d] text-white font-black py-4 rounded-full mb-10 hover:bg-[#f9008d] transition-all text-base uppercase tracking-widest shadow-[0_0_20px_rgba(249,0,141,0.2)] active:scale-95"
            >
              COPY LINK
            </button>

            <div
              class="flex items-center my-2 w-full max-w-[320px] gap-4 text-white/40 text-[12px] mb-10 font-black uppercase tracking-[0.2em]"
            >
              <div class="h-px flex-1 bg-white/20"></div>
              <span>OR</span>
              <div class="h-px flex-1 bg-white/20"></div>
            </div>

            <button
              class="w-full max-w-[320px] bg-[#f9008d] hover:bg-[#d60079] text-white font-black py-4 rounded-full transition-all flex justify-center items-center gap-3 text-base uppercase tracking-widest shadow-[0_4px_20px_rgba(249,0,141,0.4)] active:scale-95"
            >
              <span class="font-serif italic font-black text-2xl">f</span> SHARE ON FACEBOOK
            </button>
          </div>
        </div>

        <!-- 3. How It Works (Steps) -->
        <div class="px-5 mt-10 mb-10 flex flex-col gap-10 shrink-0">
          <div class="flex items-center gap-4">
            <hr class="flex-1 border-white/10" />
            <h4
              class="text-white/40 font-bold uppercase text-[12px] tracking-widest whitespace-nowrap"
            >
              How It Works
            </h4>
            <hr class="flex-1 border-white/10" />
          </div>

          <!-- Steps -->
          <div
            v-for="step in steps"
            :key="step.title"
            class="flex flex-row items-center gap-6 group"
          >
            <div
              class="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#1d123e] to-[#2c1a5b] flex items-center justify-center text-4xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] border border-white/10 group-hover:scale-110 transition-transform duration-500 shrink-0"
            >
              {{ step.icon }}
            </div>
            <div class="flex flex-col text-left">
              <h4 class="text-white font-black text-[16px] mb-1 uppercase tracking-wide">
                {{ step.title }}
              </h4>
              <p
                class="text-[#8c92a6] text-[13px] leading-snug font-bold"
                v-html="step.description"
              ></p>
            </div>
          </div>
        </div>

        <!-- Statistics Footer -->
        <div
          class="bg-[#130b2e]/90 gap-4 backdrop-blur-md p-8 border-t border-white/10 shrink-0 relative overflow-hidden rounded-b-2xl"
        >
          <div
            class="absolute bottom-0 right-0 w-64 h-64 bg-purple-600/5 rounded-full -mb-32 -mr-32 blur-3xl"
          ></div>

          <h4 class="text-white font-[900] mb-8 uppercase text-[13px] tracking-[0.25em]">
            Friends Statistics
          </h4>

          <div class="grid grid-cols-3 gap-4 mt-4 pt-4 relative z-10 w-full">
            <!-- Stat 1 -->
            <div class="flex flex-col gap-2 min-w-0">
              <div class="flex items-center gap-2">
                <span class="text-2xl drop-shadow-xl">👥</span>
                <span class="text-white font-black text-[24px] leading-none">{{
                  rewardsStore.rewardsData?.inviteStats?.invited || 0
                }}</span>
              </div>
              <span
                class="text-[#8c92a6] text-[10px] font-bold uppercase tracking-tighter leading-none whitespace-nowrap"
                >Friends invited</span
              >
            </div>

            <!-- Stat 2 -->
            <div class="flex flex-col gap-2 pl-4 border-l border-white/10 min-w-0">
              <div class="flex items-center gap-2">
                <span class="text-2xl drop-shadow-xl">🎯</span>
                <span class="text-white font-black text-[24px] leading-none">{{
                  rewardsStore.rewardsData?.inviteStats?.qualified || 0
                }}</span>
              </div>
              <span
                class="text-[#8c92a6] text-[10px] font-bold uppercase tracking-tighter leading-none whitespace-nowrap"
                >Qualified</span
              >
            </div>

            <!-- Stat 3 -->
            <div class="flex flex-col gap-2 pl-4 border-l border-white/10 min-w-0">
              <div class="flex items-center gap-2">
                <span class="text-2xl drop-shadow-xl">🪙</span>
                <span class="text-[#f5c64f] font-black text-[24px] leading-none">{{
                  rewardsStore.rewardsData?.inviteStats?.earned || 0
                }}</span>
              </div>
              <span
                class="text-[#8c92a6] text-[10px] font-bold uppercase tracking-tighter leading-none whitespace-nowrap"
                >Coins earned</span
              >
            </div>
          </div>
        </div>
      </div>
    </div>
  </CashflowContainer>
</template>

<script setup lang="ts">
import { computed, onMounted } from "vue";
import CashflowContainer from "@/components/common/CashflowContainer.vue";
import { useModalsStore } from "@/stores/modal.store";
import { useVipStore } from "../../stores/vip.store";

const rewardsStore = useVipStore();
const modalsStore = useModalsStore();

// Promo Logic - reads from rewardsStore, falls back to defaults
const promoCode = computed(() => rewardsStore.rewardsData?.inviteFriends?.promoCode || "FEZV60");
const inviteBaseUrl = computed(
  () => rewardsStore.rewardsData?.inviteFriends?.inviteBaseUrl || "api.cashflowcasino.com/invite/",
);
const inviteUrl = computed(() => `${inviteBaseUrl.value}${promoCode.value}`);
const qrImageUrl = computed(
  () =>
    `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(inviteUrl.value)}`,
);

const shareRewardAmount = computed(
  () => rewardsStore.rewardsData?.inviteFriends?.shareRewardAmount || "500,000",
);
const friendRewardAmount = computed(
  () => rewardsStore.rewardsData?.inviteFriends?.friendRewardAmount || "400,000",
);
const steps = computed(() => rewardsStore.rewardsData?.inviteFriends?.stepDescriptions || []);
const subtitleLine = computed(
  () =>
    rewardsStore.rewardsData?.inviteFriends?.subtitleLine ||
    "The bigger your network, the more rewards you get!",
);

const copyLink = () => {
  navigator.clipboard.writeText(inviteUrl.value);
  rewardsStore.showToast("Link copied to clipboard");
};

const copyPromo = () => {
  navigator.clipboard.writeText(promoCode.value);
  rewardsStore.showToast("Promo code copied");
};

onMounted(() => {
  // Logic here if needed
});
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 5px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.2);
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 10px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}

.animate-spin {
  animation: spin 15s linear infinite;
}
</style>

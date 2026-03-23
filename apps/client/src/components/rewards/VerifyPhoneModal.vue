<template>
  <div
    class="starry-bg text-slate-100 relative w-full max-w-[400px] h-auto max-h-[80vh] rounded-[1.5rem] border-2 casino-border-glow shadow-2xl flex flex-col ring-1 ring-white/10 shrink-0 transform transition-transform duration-300 overflow-hidden"
  >
    <!-- Background Decorations -->
    <div class="absolute inset-0 z-0 overflow-hidden" v-html="starsHtml" />
    <div class="absolute inset-0 z-0 overflow-hidden" v-html="sparklesHtml" />

    <div class="glowing-star" style="top: 10%; left: -20px; transform: scale(0.6)" />
    <div class="glowing-star" style="top: 35%; right: -30px; transform: scale(0.8)" />

    <!-- Header -->
    <div
      class="sticky top-0 bg-[#14102c]/40 backdrop-blur-md z-30 flex justify-between items-center p-5 border-b border-white/10 shrink-0"
    >
      <div class="flex items-center gap-3">
        <button
          v-if="step === 2"
          @click="step = 1"
          class="text-white/60 hover:text-white transition-colors"
        >
          <span class="material-symbols-outlined text-2xl">arrow_back</span>
        </button>
        <h2 class="text-[17px] font-extrabold text-white uppercase tracking-wider">Verification</h2>
      </div>
      <img
        src="/images/common/close.webp"
        @click="modalsStore.close()"
        class="w-8 h-8 cursor-pointer hover:scale-110 active:scale-95 transition-transform brightness-125 drop-shadow-lg"
      />
    </div>

    <!-- Content Body -->
    <div
      class="relative flex-1 flex gap-4 flex-col w-full overflow-y-auto custom-scrollbar z-10 p-8 pt-8"
    >
      <div class="flex flex-col items-center mb-12">
        <h2
          class="text-white text-2xl font-black text-center leading-tight uppercase tracking-tight italic"
        >
          Verify Your Phone<br /><span class="text-[#f5009f]">To Earn Rewards</span>
        </h2>
        <div
          class="bg-gradient-to-r from-[#f5c64f] to-[#ffaa00] text-slate-900 px-6 py-2 rounded-full text-sm font-black mt-6 shadow-lg flex items-center gap-2"
        >
          <span>💰</span> {{ rewardAmount }} FREE COINS
        </div>
      </div>

      <!-- Step 1: Phone Input -->
      <div v-if="step === 1" class="w-full flex flex-col gap-10">
        <div class="flex flex-col gap-3 mt-4">
          <label class="text-white/70 text-[11px] font-bold uppercase tracking-widest pl-1 mt-2"
            >Phone Number</label
          >
          <div
            class="flex items-center bg-black/40 border-2 border-white/10 rounded-2xl px-4 py-4 focus-within:border-[#f9008d] transition-all group shadow-inner"
          >
            <span class="text-2xl mr-3 grayscale group-focus-within:grayscale-0 transition-all">{{
              countryFlag
            }}</span>
            <span class="text-white font-bold mr-3 border-r border-white/10 pr-3">{{
              countryCode
            }}</span>
            <input
              v-model="phone"
              type="tel"
              maxlength="11"
              placeholder="(555) 555 5555"
              class="bg-transparent border-none outline-none text-white w-full placeholder-white/20 p-0 text-lg font-bold"
            />
          </div>
        </div>

        <label
          class="flex items-start gap-4 cursor-pointer group bg-white/5 p-5 rounded-2xl border border-white/5 hover:bg-white/10 transition-all"
        >
          <div class="relative flex items-center justify-center shrink-0 mt-0.5">
            <input
              v-model="permission"
              type="checkbox"
              class="peer appearance-none w-5 h-5 border-2 border-white/20 rounded-md bg-black/20 cursor-pointer checked:bg-[#f9008d] checked:border-[#f9008d] transition-all"
            />
            <span
              class="material-symbols-outlined absolute text-white text-[16px] opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none font-black"
              >check</span
            >
          </div>
          <span
            class="text-white/70 text-[13px] leading-snug group-hover:text-white transition-colors"
          >
            I agree to receive SMS communications for verification purposes.
          </span>
        </label>

        <button
          :disabled="!isValid || rewardsStore.phoneVerificationLoading"
          @click="handleSendCode"
          class="w-full bg-[#f9008d] hover:bg-[#d60079] text-white font-black py-5 rounded-full transition-all text-[16px] uppercase tracking-widest shadow-[0_4px_20px_rgba(249,0,141,0.4)] disabled:opacity-30 disabled:grayscale disabled:cursor-not-allowed active:scale-95 mt-4"
        >
          {{ rewardsStore.phoneVerificationLoading ? "Sending..." : "Send Code" }}
        </button>
      </div>

      <!-- Step 2: SMS OTP -->
      <div v-if="step === 2" class="w-full flex flex-col items-center gap-12">
        <div class="text-center">
          <p class="text-white/60 text-sm font-medium mb-1">A code has been sent to</p>
          <p class="text-white text-xl font-black italic tracking-wide">+1 {{ phone }}</p>
          <button
            @click="step = 1"
            class="text-[#a882ff] text-[13px] font-bold underline hover:text-white transition-colors mt-3"
          >
            Edit number
          </button>
        </div>

        <div class="flex gap-4 justify-center">
          <input
            v-for="(_, i) in otpLength"
            :key="i"
            ref="otpInputs"
            v-model="smsCodes[i]"
            type="tel"
            maxlength="1"
            @input="handleOtpInput($event, i)"
            @keydown.delete="handleOtpDelete($event, i)"
            class="w-14 h-16 bg-white/5 border-2 border-white/10 rounded-2xl text-white text-center text-3xl font-black focus:border-[#f9008d] focus:bg-[#f9008d]/10 outline-none transition-all shadow-lg"
          />
        </div>

        <button class="text-white/40 text-[13px] font-bold hover:text-white transition-colors">
          Resend code in <span class="text-[#f9008d]">{{ resendTimerValue }}s</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useDebounceFn } from "@vueuse/core";
import { computed, onMounted, ref } from "vue";
import { useModalsStore } from "@/stores/modal.store";
import { useVipStore } from "@/stores/vip.store";

const modalsStore = useModalsStore();
const rewardsStore = useVipStore();

const rewardAmount = computed(
  () => rewardsStore.rewardsData?.verifyPhone?.rewardAmount || "25,000",
);
const otpLength = computed(() => rewardsStore.rewardsData?.verifyPhone?.otpLength ?? 4);
const countryCode = computed(() => rewardsStore.rewardsData?.verifyPhone?.countryCode || "+1");
const countryFlag = computed(() => rewardsStore.rewardsData?.verifyPhone?.countryFlag || "🇺🇸");
const resendTimerValue = computed(() => rewardsStore.rewardsData?.verifyPhone?.resendTimer ?? 59);
const step = ref(1);
const phone = ref("");
const permission = ref(false);
const smsCodes = ref(Array(otpLength.value).fill(""));
const otpInputs = ref<HTMLInputElement[]>([]);
const isValid = computed(() => phone.value.length === 10 && permission.value);

async function handleSendCode() {
  if (!isValid.value) return;

  const fullPhone = `${phone.value}`.replace(/\D/g, "");
  const result = await rewardsStore.sendPhoneVerification(fullPhone);

  if (result.success) {
    step.value = 2;
  } else {
    alert(result.message);
  }
}

async function handleVerifyCode() {
  const code = smsCodes.value.join("");
  if (code.length !== otpLength.value) return;

  const result = await rewardsStore.verifyPhoneCode(code);

  if (result.success) {
    rewardsStore.setPhoneVerified(true);
    setTimeout(() => {
      modalsStore.close();
      step.value = 1;
      smsCodes.value = Array(otpLength.value).fill("");
      phone.value = "";
    }, 500);
  } else {
    alert(result.message);
    smsCodes.value = Array(otpLength.value).fill("");
    otpInputs.value[0]?.focus();
  }
}

const handleOtpInput = (e: Event, index: number) => {
  const input = e.target as HTMLInputElement;
  const value = input.value;

  // Only allow numbers
  if (!/^\d*$/.test(value)) {
    smsCodes.value[index] = "";
    return;
  }

  if (value && index < otpLength.value - 1) {
    otpInputs.value[index + 1]?.focus();
  }

  // Auto-verify when last box is filled
  if (smsCodes.value.every((code) => code !== "")) {
    handleVerifyCode();
  }
};

const handleOtpDelete = (e: KeyboardEvent, index: number) => {
  if (e.key === "Backspace" && !smsCodes.value[index] && index > 0) {
    otpInputs.value[index - 1]?.focus();
  }
};

// Background Animations (Synced with Premium Suite)
const starsHtml = ref("");
const sparklesHtml = ref("");

const ANIMATION_CONFIG = {
  sparkles: {
    count: 20,
    sizeRange: [1, 3] as [number, number],
    durationRange: [2, 4] as [number, number],
  },
  stars: {
    count: 8,
    sizeRange: [20, 50] as [number, number],
    durationRange: [6, 12] as [number, number],
    images: ["star0.avif", "star1.avif", "star2.avif", "star3.avif"],
  },
};

const generateSparkles = useDebounceFn((): void => {
  let html = "";
  const { count, sizeRange, durationRange } = ANIMATION_CONFIG.sparkles;
  for (let i = 0; i < count; i++) {
    const size = Math.random() * (sizeRange[1] - sizeRange[0]) + sizeRange[0];
    const duration = Math.random() * (durationRange[1] - durationRange[0]) + durationRange[0];
    const delay = Math.random() * duration;
    html += `<div class="absolute rounded-full bg-white/30 animate-pulse" style="
      top: ${Math.random() * 100}%;
      left: ${Math.random() * 100}%;
      width: ${size}px;
      height: ${size}px;
      animation-duration: ${duration}s;
      animation-delay: ${delay}s;
    " aria-hidden="true"></div>`;
  }
  sparklesHtml.value = html;
}, 100);

const generateStars = useDebounceFn((): void => {
  let html = "";
  const { count, sizeRange, durationRange, images } = ANIMATION_CONFIG.stars;
  for (let i = 0; i < count; i++) {
    const starSrc = `https://gameui.cashflowcasino.com/public/images/stars/${images[Math.floor(Math.random() * images.length)]}`;
    const size = Math.random() * (sizeRange[1] - sizeRange[0]) + sizeRange[0];
    const duration = Math.random() * (durationRange[1] - durationRange[0]) + durationRange[0];
    const delay = Math.random() * duration;
    html += `<img src="${starSrc}" class="absolute animate-spin opacity-40" style="
        top: ${Math.random() * 100}%;
        left: ${Math.random() * 100}%;
        width: ${size}px;
        height: ${size}px;
        animation-duration: ${duration}s;
        animation-delay: -${delay}s;
      " alt="" aria-hidden="true" />`;
  }
  starsHtml.value = html;
}, 100);

onMounted(() => {
  generateSparkles();
  generateStars();
});
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.1);
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 10px;
}

.starry-bg {
  background: linear-gradient(
    135deg,
    rgba(17, 0, 36, 0.98) 0%,
    rgba(9, 9, 121, 0.8) 50%,
    rgba(176, 38, 255, 0.2) 100%
  );
  backdrop-filter: blur(10px);
}

.casino-border-glow {
  --neon-color: #c74dff;
  box-shadow:
    0 0 5px var(--neon-color),
    0 0 15px var(--neon-color),
    inset 0 0 10px var(--neon-color);
  border-color: white !important;
}

.glowing-star {
  position: absolute;
  width: 150px;
  height: 150px;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0) 60%);
  border-radius: 50%;
  pointer-events: none;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}

.animate-spin {
  animation: spin 15s linear infinite;
}
</style>

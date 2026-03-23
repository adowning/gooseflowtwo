<script setup lang="ts">
import { computed, ref } from "vue";
import { useCashierStore } from "@/stores/cashier";

const store = useCashierStore();
const cardNumber = ref("");
const expiry = ref("");
const cvc = ref("");
const activeField = ref<"card" | "expiry" | "cvc">("card");
const isProcessing = ref(false);
const error = ref("");

const displayCardNumber = computed(() => {
  return cardNumber.value
    .replace(/\s/g, "")
    .replace(/(.{4})/g, "$1 ")
    .trim();
});

const canProcess = computed(() => {
  return (
    cardNumber.value.length === 16 &&
    expiry.value.length === 5 &&
    cvc.value.length === 3 &&
    !isProcessing.value
  );
});

function appendInput(key: string) {
  if (key === ".") return;

  if (activeField.value === "card") {
    if (cardNumber.value.length < 16) cardNumber.value += key;
    if (cardNumber.value.length === 16) activeField.value = "expiry";
  } else if (activeField.value === "expiry") {
    if (expiry.value.length < 5) {
      expiry.value += key;
      if (expiry.value.length === 2 && !expiry.value.includes("/")) expiry.value += "/";
    }
    if (expiry.value.length === 5) activeField.value = "cvc";
  } else if (activeField.value === "cvc") {
    if (cvc.value.length < 3) cvc.value += key;
  }
}

function backspaceInput() {
  if (activeField.value === "card") {
    cardNumber.value = cardNumber.value.slice(0, -1);
  } else if (activeField.value === "expiry") {
    expiry.value = expiry.value.slice(0, -1);
  } else if (activeField.value === "cvc") {
    cvc.value = cvc.value.slice(0, -1);
  }
}

async function processPayment() {
  if (!canProcess.value) return;

  isProcessing.value = true;
  error.value = "";

  try {
    // Update store for receipt
    store.amountTendered = store.selectedBundle?.price || 0;
    store.changeDue = 0;

    // Process the deposit via API
    const result = await store.processDeposit("deposit_instore_card");

    if (result.success) {
      store.navigateTo("success");
    } else {
      error.value = "Failed to process payment";
    }
  } catch (err) {
    console.error("Card payment processing error:", err);
    error.value = err instanceof Error ? err.message : "Failed to process card payment";
  } finally {
    isProcessing.value = false;
  }
}
</script>

<template>
  <div class="flex flex-col h-full bg-surface-elevated overflow-hidden animate-slide-up">
    <div class="px-6 py-4 shrink-0">
      <div
        class="w-full aspect-[1.58/1] rounded-xl relative p-6 flex flex-col justify-between overflow-hidden shadow-[0_15px_35px_rgba(0,0,0,0.5)] glossy-card-bg"
      >
        <div class="gloss-shine"></div>
        <div class="absolute top-0 right-0 p-6 opacity-30">
          <span class="material-symbols-outlined text-5xl text-white">wifi</span>
        </div>
        <div class="flex justify-between items-start z-10">
          <div
            class="w-12 h-9 bg-yellow-500/40 rounded border border-yellow-300/50 grid grid-cols-3 gap-0.5 p-1 backdrop-blur-sm"
          >
            <div v-for="i in 6" :key="i" class="border border-white/30"></div>
          </div>
          <span class="font-bold text-lg italic text-white drop-shadow-md">VISA</span>
        </div>
        <div class="flex flex-col gap-4 z-10">
          <p
            class="text-xl font-bold tracking-[0.15em] text-white drop-shadow-md leading-none font-mono"
          >
            {{ displayCardNumber || "0000 0000 0000 0000" }}
          </p>
          <div class="flex justify-between items-end">
            <div>
              <p class="text-[8px] uppercase tracking-widest text-white/70 mb-1">Holder</p>
              <p class="text-xs font-bold tracking-wider uppercase text-white drop-shadow-sm">
                {{ store.selectedPlayer?.name || "CARDHOLDER" }}
              </p>
            </div>
            <div class="text-right">
              <p class="text-[8px] uppercase tracking-widest text-white/70 mb-1">Expires</p>
              <p class="text-xs font-bold tracking-wider text-white drop-shadow-sm">
                {{ expiry || "MM/YY" }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Error Message -->
    <div v-if="error" class="px-6 mb-2">
      <div
        class="p-3 bg-red-500/20 border border-red-500/50 rounded-xl text-red-400 text-sm text-center"
      >
        {{ error }}
      </div>
    </div>

    <div class="px-6 grid grid-cols-4 gap-3 mb-2 shrink-0">
      <div class="col-span-4" @click="activeField = 'card'">
        <label class="block">
          <span class="text-primary text-[10px] font-bold uppercase tracking-widest pl-1"
            >Card Number</span
          >
          <div
            :class="[
              'relative mt-1 rounded-xl h-12 flex items-center px-4 bg-background-deeper border transition-all',
              activeField === 'card' ? 'input-active' : 'border-[#314868]',
            ]"
          >
            <span class="text-white text-lg font-mono">{{ displayCardNumber }}</span>
            <span
              v-if="activeField === 'card'"
              class="w-0.5 h-6 bg-primary animate-pulse ml-0.5"
            ></span>
            <span class="absolute right-4 material-symbols-outlined text-[#506c91]"
              >credit_card</span
            >
          </div>
        </label>
      </div>
      <div class="col-span-2" @click="activeField = 'expiry'">
        <label class="block">
          <span class="text-text-muted text-[10px] font-bold uppercase tracking-widest pl-1"
            >Expiry</span
          >
          <div
            :class="[
              'relative mt-1 rounded-xl h-12 flex items-center px-4 bg-background-deeper border transition-all',
              activeField === 'expiry' ? 'input-active' : 'border-[#314868]',
            ]"
          >
            <span class="text-white text-base font-mono">{{ expiry }}</span>
            <span
              v-if="activeField === 'expiry'"
              class="w-0.5 h-5 bg-primary animate-pulse ml-0.5"
            ></span>
          </div>
        </label>
      </div>
      <div class="col-span-2" @click="activeField = 'cvc'">
        <label class="block">
          <span class="text-text-muted text-[10px] font-bold uppercase tracking-widest pl-1"
            >CVC</span
          >
          <div
            :class="[
              'relative mt-1 rounded-xl h-12 flex items-center px-4 bg-background-deeper border transition-all',
              activeField === 'cvc' ? 'input-active' : 'border-[#314868]',
            ]"
          >
            <span class="text-white text-base font-mono">{{ cvc }}</span>
            <span
              v-if="activeField === 'cvc'"
              class="w-0.5 h-5 bg-primary animate-pulse ml-0.5"
            ></span>
            <span class="absolute right-4 material-symbols-outlined text-[#506c91] text-sm"
              >lock</span
            >
          </div>
        </label>
      </div>
    </div>

    <div class="flex-1 flex flex-col justify-center px-6 pb-2">
      <div class="grid grid-cols-3 gap-3 mb-4">
        <button
          v-for="key in ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0']"
          :key="key"
          @click="appendInput(key)"
          class="h-11 rounded-xl bg-surface-elevated border border-white/5 text-xl font-bold active:bg-primary/20 hover:bg-white/5 transition-colors shadow-lg"
        >
          {{ key }}
        </button>
        <button
          @click="backspaceInput"
          class="h-11 rounded-xl bg-surface-elevated border border-white/5 text-xl active:bg-primary/20 flex items-center justify-center hover:bg-white/5 transition-colors shadow-lg"
        >
          <span class="material-symbols-outlined">backspace</span>
        </button>
      </div>
      <div class="flex justify-center grow-1 max-h-4" />
      <button
        @click="processPayment"
        :disabled="!canProcess"
        :class="canProcess ? 'bg-primary' : 'bg-gray-700 opacity-50 cursor-not-allowed'"
        class="w-full h-14 rounded-xl text-white font-bold text-lg flex items-center justify-center gap-2 neon-glow active:scale-[0.98] transition-all"
      >
        <span
          v-if="isProcessing"
          class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"
        ></span>
        <span v-else class="material-symbols-outlined text-lg">lock</span>
        <span>{{
          isProcessing ? "Processing..." : `Pay $${store.selectedBundle?.price.toFixed(2)}`
        }}</span>
      </button>
    </div>
  </div>
</template>

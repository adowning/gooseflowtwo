<script setup lang="ts">
import { computed, ref } from "vue";
import { useCashierStore } from "@/stores/cashier";

const store = useCashierStore();

const totalCredits = computed(() => {
  if (!store.selectedBundle) return 0;
  return store.selectedBundle.price + store.selectedBundle.bonus;
});

const transactionId = computed(() => {
  if (store.lastTransaction?.depositId) {
    return `#CF-${store.lastTransaction.depositId.slice(-8).toUpperCase()}-XQ`;
  }
  return `#CF-${Math.floor(Math.random() * 9000) + 1000}-XQ`;
});

const showEmailPopup = ref(false);
const emailAddress = ref("");
const isSendingEmail = ref(false);

function printReceipt() {
  store.navigateTo("receipt");
}

function openEmailPopup() {
  showEmailPopup.value = true;
  // Pre-fill with player email if available
  emailAddress.value = "";
}

async function confirmEmailSend() {
  isSendingEmail.value = true;

  // Simulate sending email
  await new Promise((resolve) => setTimeout(resolve, 1000));

  showEmailPopup.value = false;
  isSendingEmail.value = false;
  // In production, this would call an API endpoint to send the receipt email
}

function formatCurrency(value: number): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}
</script>

<template>
  <div class="flex flex-col h-full pt-12 overflow-y-auto relative overflow-x-hidden">
    <!-- Email Popup -->
    <transition name="fade">
      <div
        v-if="showEmailPopup"
        class="absolute inset-0 bg-black/80 z-50 flex items-center justify-center p-6 backdrop-blur-sm"
      >
        <div
          class="bg-surface-elevated border border-primary/20 rounded-2xl p-6 w-full max-w-sm shadow-2xl"
        >
          <h3 class="text-xl font-bold text-white mb-2">Confirm Email</h3>
          <p class="text-text-muted text-sm mb-4">Receipt will be sent to:</p>
          <input
            v-model="emailAddress"
            type="email"
            class="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white mb-6 focus:border-primary focus:ring-primary"
            placeholder="player@example.com"
          />
          <div class="flex gap-3">
            <button
              @click="showEmailPopup = false"
              class="flex-1 py-3 rounded-xl bg-white/5 text-white/70 font-bold text-sm hover:bg-white/10 transition-colors"
            >
              Cancel
            </button>
            <button
              @click="confirmEmailSend"
              :disabled="!emailAddress || isSendingEmail"
              class="flex-1 py-3 rounded-xl bg-primary text-white font-bold text-sm shadow-lg shadow-primary/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <span
                v-if="isSendingEmail"
                class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
              ></span>
              <span>{{ isSendingEmail ? "Sending..." : "Send" }}</span>
            </button>
          </div>
        </div>
      </div>
    </transition>

    <div class="flex-1 flex flex-col items-center justify-center px-6 min-h-0 relative">
      <!-- Starburst Background (Behind Checkmark) -->
      <div
        class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-0"
      >
        <img
          src="https://gameui.cashflowcasino.com/public/stars/starburst.png"
          class="w-96 h-96 opacity-0 animate-starburst-entry"
        />
      </div>

      <!-- Animated Checkmark -->
      <div class="relative mb-8 shrink-0 z-10">
        <svg class="checkmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
          <circle class="checkmark__circle" cx="26" cy="26" r="25" fill="none" />
          <path class="checkmark__check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8" />
        </svg>
      </div>

      <div class="text-center space-y-2 mb-12 shrink-0 z-10 relative">
        <h1 class="text-white text-3xl font-bold tracking-tight">Transaction Successful!</h1>
        <p class="text-text-muted text-lg font-medium">
          Added
          <span class="text-cyber-cyan font-bold">{{ formatCurrency(totalCredits) }} Credits</span>
          to {{ store.selectedPlayer?.name }}
        </p>
      </div>

      <div
        class="w-full bg-primary-dark/60 rounded-2xl p-6 border border-white/5 space-y-4 shrink-0 shadow-xl z-10 relative backdrop-blur-sm"
      >
        <div class="flex justify-between items-center text-base">
          <span class="text-text-muted">Transaction ID</span>
          <span class="text-white font-mono font-bold">{{ transactionId }}</span>
        </div>
        <div class="flex justify-between items-center text-base">
          <span class="text-text-muted">Amount Received</span>
          <span class="text-white font-bold"
            >${{
              store.selectedBundle ? formatCurrency(store.selectedBundle.price) : "0.00"
            }}
            USD</span
          >
        </div>
        <div class="flex justify-between items-center text-base">
          <span class="text-text-muted">Bonus Applied</span>
          <span class="text-cyber-cyan font-bold"
            >+
            {{ store.selectedBundle ? formatCurrency(store.selectedBundle.bonus) : "0" }}
            Credits</span
          >
        </div>
        <div class="h-px bg-white/5 w-full"></div>
        <div class="flex justify-between items-center">
          <span class="text-text-muted text-sm">Method</span>
          <div class="flex items-center gap-1.5">
            <span class="material-symbols-outlined text-cyber-cyan text-lg">{{
              store.paymentMethod === "card" ? "credit_card" : "payments"
            }}</span>
            <span class="text-white text-base font-bold">{{
              store.paymentMethod === "card" ? "Credit Card" : "Cash"
            }}</span>
          </div>
        </div>
        <div v-if="store.lastTransaction" class="flex justify-between items-center">
          <span class="text-text-muted text-sm">New Balance</span>
          <span class="text-accent-green font-bold"
            >${{ formatCurrency(store.lastTransaction.newBalance) }}</span
          >
        </div>
      </div>
    </div>

    <!-- Added Spacing -->
    <div class="mt-auto px-4 pb-4 pt-8 space-y-4 shrink-0 relative z-10">
      <div class="flex gap-3 pb-6 mb-12">
        <button
          @click="printReceipt"
          class="flex-1 flex items-center justify-center rounded-xl h-12 bg-transparent border-2 border-solid border-primary text-white text-sm font-bold hover:bg-primary/5 transition-all"
        >
          <span class="material-symbols-outlined text-lg mr-2">print</span>
          <span>Print Receipt</span>
        </button>
        <button
          @click="openEmailPopup"
          class="flex-1 flex items-center justify-center rounded-xl h-12 bg-transparent border-1 border border-primary text-white text-sm font-bold hover:bg-primary/5 transition-all"
        >
          <span class="material-symbols-outlined text-lg mr-2">mail</span>
          <span>Email Receipt</span>
        </button>
      </div>
      <button
        @click="store.reset"
        class="flex w-full items-center justify-center rounded-xl h-14 bg-primary text-white gap-3 text-base font-bold transition-all active:scale-[0.98] shadow-lg shadow-primary/30"
      >
        <span class="material-symbols-outlined">refresh</span>
        <span>Start New Transaction</span>
      </button>
    </div>
  </div>
</template>

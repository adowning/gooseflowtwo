<script setup lang="ts">
import { computed, ref } from "vue";
import { useCashierStore } from "@/stores/cashier";

const store = useCashierStore();
const amountReceived = ref("");
const isProcessing = ref(false);
const error = ref("");

const change = computed(() => {
  const received = parseFloat(amountReceived.value || "0");
  const due = store.selectedBundle?.price || 0;
  return received - due;
});

const changeDisplay = computed(() => {
  return change.value > 0 ? change.value.toFixed(2) : "0.00";
});

const canComplete = computed(() => {
  return change.value >= 0 && !isProcessing.value;
});

function appendCash(key: string) {
  const current = amountReceived.value.toString();

  // Prevent multiple dots
  if (key === "." && current.includes(".")) return;

  const next = current + key;

  // Strict 999.99 Limit Check
  // 1. Split into integer and decimal
  const parts = next.split(".");

  // 2. Check total numerical value limit
  if (parseFloat(next) > 999.99) return;

  // 3. Check decimal places (max 2)
  if (parts.length > 1 && parts[1]!.length > 2) return;

  amountReceived.value = next;
}

function backspaceCash() {
  amountReceived.value = amountReceived.value.slice(0, -1);
}

async function processPayment() {
  if (!canComplete.value) return;

  isProcessing.value = true;
  error.value = "";

  try {
    // Update store for receipt
    store.amountTendered = parseFloat(amountReceived.value);
    store.changeDue = change.value;

    // Process the deposit via API
    const result = await store.processDeposit("deposit_instore_cash");

    if (result.success) {
      store.navigateTo("success");
    } else {
      error.value = "Failed to process payment";
    }
  } catch (err) {
    console.error("Payment processing error:", err);
    error.value = err instanceof Error ? err.message : "Failed to process payment";
  } finally {
    isProcessing.value = false;
  }
}
</script>

<template>
  <div class="flex flex-col h-full overflow-hidden animate-slide-up">
    <div class="flex-1 flex flex-col px-6 pt-4">
      <div class="text-center mb-6 shrink-0">
        <p class="text-[13px] uppercase tracking-[0.2em] text-text-muted mb-1 font-bold">
          Total Amount Due
        </p>
        <h1 class="text-neon-green text-5xl font-black tracking-tighter neon-text-green">
          ${{ store.selectedBundle?.price.toFixed(2) }}
        </h1>
      </div>

      <!-- Error Message -->
      <div
        v-if="error"
        class="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded-xl text-red-400 text-sm text-center"
      >
        {{ error }}
      </div>

      <div class="grid grid-cols-2 gap-4 mb-6 shrink-0">
        <div class="col-span-1 space-y-1">
          <label class="text-[9px] uppercase tracking-widest text-text-muted font-bold px-1"
            >Received</label
          >
          <div
            class="w-full bg-primary-dark/60 border-2 border-primary/50 rounded-2xl p-3 h-20 flex flex-col justify-center relative overflow-hidden"
          >
            <span class="text-[10px] text-primary font-bold">USD</span>
            <div class="flex items-end gap-0.5 overflow-hidden">
              <span class="text-2xl font-bold text-white">$</span>
              <span
                :class="[
                  'font-bold text-white whitespace-nowrap',
                  amountReceived.length > 5 ? 'text-lg' : 'text-2xl',
                ]"
                >{{ amountReceived || "0"
                }}<span v-if="!amountReceived.includes('.')" class="text-white/30">.00</span></span
              >
              <span class="w-0.5 h-6 bg-primary animate-pulse ml-0.5 shrink-0"></span>
            </div>
          </div>
        </div>
        <div class="col-span-1 space-y-1">
          <label class="text-[9px] uppercase tracking-widest text-text-muted font-bold px-1"
            >Change</label
          >
          <div
            class="w-full bg-primary-dark/40 border border-white/10 rounded-2xl p-3 h-20 flex flex-col justify-center"
          >
            <span class="text-[10px] text-cyber-cyan font-bold uppercase">Return</span>
            <div class="flex items-end gap-0.5 overflow-hidden">
              <span class="text-2xl font-bold text-cyber-cyan">$</span>
              <span
                :class="[
                  'font-bold text-cyber-cyan whitespace-nowrap',
                  changeDisplay.length > 6 ? 'text-lg' : 'text-2xl',
                ]"
                >{{ changeDisplay }}</span
              >
            </div>
          </div>
        </div>
      </div>

      <div class="flex-1 flex flex-col justify-end pb-2">
        <div class="grid grid-cols-3 gap-3 mb-4">
          <button
            v-for="key in ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0']"
            :key="key"
            @click="appendCash(key)"
            class="h-12 rounded-xl bg-surface-elevated border border-white/10 text-xl font-bold active:bg-white/20 hover:bg-white/10 transition-colors"
          >
            {{ key }}
          </button>
          <button
            @click="backspaceCash"
            class="h-12 rounded-xl bg-surface-elevated border border-white/10 text-xl active:bg-white/20 flex items-center justify-center hover:bg-white/10 transition-colors"
          >
            <span class="material-symbols-outlined">backspace</span>
          </button>
        </div>
        <div class="flex justify-center grow-1 max-h-4" />

        <button
          @click="processPayment"
          :disabled="!canComplete"
          :class="
            canComplete
              ? 'bg-primary shadow-primary/30'
              : 'bg-gray-700 opacity-50 cursor-not-allowed'
          "
          class="flex w-full items-center justify-center rounded-xl h-14 text-white gap-2 text-base font-bold transition-all active:scale-[0.98] shadow-lg"
        >
          <span
            v-if="isProcessing"
            class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"
          ></span>
          <span v-else class="material-symbols-outlined">check_circle</span>
          <span>{{ isProcessing ? "Processing..." : "Complete Transaction" }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

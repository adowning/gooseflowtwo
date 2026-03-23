<script setup lang="ts">
import { computed, ref } from "vue";
import { useCashierStore } from "@/stores/cashier";

const store = useCashierStore();
const isCardPayment = ref(false);
const isProcessing = ref(false);

const totalCredits = computed(() => {
  if (!store.selectedBundle) return 0;
  return store.selectedBundle.price + store.selectedBundle.bonus;
});

async function confirmPayment() {
  if (isProcessing.value) return;

  isProcessing.value = true;
  store.paymentMethod = isCardPayment.value ? "card" : "cash";

  try {
    const method = isCardPayment.value ? "deposit_instore_card" : "deposit_instore_cash";
    const result = await store.processDeposit(method);

    if (result.success) {
      store.navigateTo("success");
    }
  } catch (err) {
    console.error("Payment confirmation error:", err);
  } finally {
    isProcessing.value = false;
  }
}

function formatCurrency(value: number): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}
</script>

<template>
  <div class="relative flex min-h-screen w-full flex-col bg-gradient-casino overflow-x-hidden">
    <div class="flex items-center px-4 pt-6 pb-2 justify-between">
      <div
        class="flex size-10 items-center justify-center rounded-full bg-white/5 hover:bg-white/10 cursor-pointer text-white"
        @click="store.goBack()"
      >
        <span class="material-symbols-outlined">arrow_back_ios_new</span>
      </div>
      <div class="flex flex-col items-center">
        <div class="flex items-center gap-1">
          <span class="material-symbols-outlined text-cyber-cyan text-3xl font-bold">casino</span>
          <span class="text-xl font-bold tracking-tighter italic">777</span>
        </div>
        <p class="text-[10px] uppercase tracking-widest text-secondary-grey">Cash Flow Casino</p>
      </div>
      <div class="flex size-10 items-center justify-end">
        <span class="material-symbols-outlined text-white">help_outline</span>
      </div>
    </div>

    <div class="flex flex-col items-center py-8">
      <div class="flex items-center gap-2">
        <div
          class="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-bold text-sm"
        >
          1
        </div>
        <div class="w-8 h-0.5 bg-primary/50"></div>
        <div
          class="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-bold text-sm"
        >
          2
        </div>
        <div class="w-8 h-0.5 bg-primary/50"></div>
        <div
          class="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-bold text-sm"
        >
          3
        </div>
      </div>
    </div>

    <div class="px-6 text-center mb-6">
      <h3 class="text-white text-2xl font-bold leading-tight">Confirm Transaction</h3>
      <p class="text-secondary-grey text-sm mt-1">Select method and review your summary.</p>
    </div>

    <div class="px-4 @container mb-6">
      <div
        class="neon-glow flex flex-col items-stretch justify-start rounded-2xl bg-surface-steel overflow-hidden transition-all duration-300"
      >
        <div class="flex items-center gap-4 p-5 border-b border-white/5 bg-white/5">
          <div class="size-14 rounded-full bg-gradient-to-br from-primary to-cyber-cyan p-[2px]">
            <div
              class="w-full h-full rounded-full bg-surface-steel bg-cover bg-center"
              :style="{
                backgroundImage: `url(${store.selectedPlayer?.avatar || '/images/avatars/default.webp'})`,
              }"
            ></div>
          </div>
          <div>
            <p class="text-white text-lg font-bold">
              {{ store.selectedPlayer?.name }}
            </p>
            <p class="text-secondary-grey text-xs font-medium uppercase tracking-wider">
              Player ID: #{{ store.selectedPlayer?.id }}
            </p>
          </div>
          <div
            class="ml-auto flex items-center gap-1 px-2 py-1 rounded bg-green-500/10 text-green-400"
          >
            <span class="material-symbols-outlined text-sm">verified</span>
            <span class="text-[10px] font-bold uppercase">{{
              store.selectedPlayer?.status === "active" ? "Active" : "Inactive"
            }}</span>
          </div>
        </div>
        <div class="flex w-full flex-col items-stretch justify-center gap-6 p-6">
          <div class="flex flex-col items-center text-center py-2">
            <p class="text-secondary-grey text-[10px] font-bold uppercase tracking-[0.25em] mb-2">
              Total Credits to Add
            </p>
            <div class="flex items-baseline">
              <p class="text-6xl font-black text-white tracking-tighter">
                {{ formatCurrency(totalCredits) }}
              </p>
              <span class="text-sm text-primary font-bold ml-2">PTS</span>
            </div>
          </div>
          <div class="space-y-4 bg-white/5 rounded-xl p-5 border border-white/5">
            <div class="flex justify-between items-center text-sm">
              <p class="text-secondary-grey font-normal">Base Purchase</p>
              <p class="text-white font-semibold">
                ${{ store.selectedBundle ? formatCurrency(store.selectedBundle.price) : "0.00" }}
                USD
              </p>
            </div>
            <div class="flex justify-between items-center text-sm">
              <p class="text-secondary-grey font-normal">Promo: High Roller Bonus</p>
              <p class="text-cyber-cyan font-bold">
                +
                {{ store.selectedBundle ? formatCurrency(store.selectedBundle.bonus) : "0" }} Bonus
              </p>
            </div>
            <div class="h-px bg-white/10 w-full"></div>
            <div class="flex justify-between items-center text-sm">
              <p class="text-secondary-grey font-normal">Method</p>
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-base text-cyber-cyan">{{
                  isCardPayment ? "credit_card" : "payments"
                }}</span>
                <p class="text-white font-semibold">
                  {{ isCardPayment ? "Credit Card" : "Cash at Counter" }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="mt-auto px-4 pb-10 space-y-4">
      <div class="p-1 bg-white/5 rounded-xl flex items-center h-14 border border-white/5">
        <label
          @click="isCardPayment = false"
          class="flex-1 h-full flex items-center justify-center gap-2 rounded-lg transition-all duration-300 cursor-pointer font-bold text-sm"
          :class="!isCardPayment ? 'bg-primary text-white' : 'bg-transparent text-secondary-grey'"
        >
          <span class="material-symbols-outlined text-xl">payments</span>
          <span>Cash</span>
        </label>
        <label
          @click="isCardPayment = true"
          class="flex-1 h-full flex items-center justify-center gap-2 rounded-lg transition-all duration-300 cursor-pointer font-bold text-sm"
          :class="isCardPayment ? 'bg-primary text-white' : 'bg-transparent text-secondary-grey'"
        >
          <span class="material-symbols-outlined text-xl">credit_card</span>
          <span>Credit Card</span>
        </label>
      </div>
      <div class="space-y-3">
        <button
          @click="confirmPayment"
          :disabled="isProcessing"
          class="flex w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl h-16 bg-primary text-white gap-3 text-base font-bold transition-all active:scale-[0.98] shadow-lg shadow-primary/30 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span
            v-if="isProcessing"
            class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"
          ></span>
          <span v-else class="material-symbols-outlined">{{
            isCardPayment ? "credit_card" : "payments"
          }}</span>
          <span>{{
            isProcessing
              ? "Processing..."
              : isCardPayment
                ? "Confirm Card Payment"
                : "Confirm Cash Payment"
          }}</span>
        </button>
        <button
          @click="store.goBack()"
          class="flex w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl h-14 bg-transparent border border-white/10 text-secondary-grey text-sm font-medium hover:bg-white/5 transition-all"
        >
          Cancel & Edit Details
        </button>
      </div>
    </div>
    <div class="flex justify-center pb-8">
      <div class="flex items-center gap-2 opacity-30">
        <span class="material-symbols-outlined text-xs">lock</span>
        <span class="text-[10px] font-bold uppercase tracking-widest"
          >Secure Operator Terminal</span
        >
      </div>
    </div>
  </div>
</template>

<style scoped>
.neon-glow {
  box-shadow:
    0 0 20px rgba(0, 242, 255, 0.1),
    0 0 5px rgba(0, 242, 255, 0.05);
  border: 1px solid rgba(0, 242, 255, 0.15);
}

.bg-gradient-casino {
  background: radial-gradient(circle at top, #0a1128 0%, #121212 100%);
}
</style>

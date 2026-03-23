<script setup lang="ts">
import { computed } from "vue";
import { useCashierStore } from "@/stores/cashier";

const store = useCashierStore();

const qrUrl = computed(() => {
  const playerId = store.selectedPlayer?.id || "unknown";
  const depositId = store.lastTransaction?.depositId || Date.now().toString();
  return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=CF-${playerId}-${depositId}`;
});

const transactionDate = computed(() => {
  return new Date().toLocaleString();
});

function finish() {
  store.reset();
}

function formatCurrency(value: number): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
</script>

<template>
  <div class="flex flex-col h-full bg-[#101722] animate-slide-up pt-8">
    <div class="flex-1 px-6 flex flex-col items-center">
      <h2 class="text-2xl font-bold text-white mb-2">Digital Receipt</h2>
      <p class="text-text-muted text-sm mb-6">Scan to apply credits to wallet</p>

      <div class="bg-white p-4 rounded-2xl shadow-[0_0_30px_rgba(255,255,255,0.1)] mb-6">
        <img :src="qrUrl" class="w-48 h-48 object-contain" alt="QR Code" />
      </div>

      <!-- Grocery Store Style Receipt -->
      <div
        class="w-full bg-white text-black font-mono rounded-xl p-6 shadow-lg space-y-2 relative overflow-hidden"
      >
        <!-- Torn Paper Effect Bottom -->
        <div
          class="absolute bottom-0 left-0 w-full h-2 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMiAxMiIgcHJlc2VydmVBc3BlY3RSYXRpbz0ibm9uZSI+PHBhdGggZD0iTTAgMGw2IDYgNi02djEybC02LTYtNiA2eiIgZmlsbD0iIzEwMTcyMiIvPjwvc3ZnPg==')] bg-repeat-x bg-bottom h-3"
        ></div>

        <div class="text-center mb-4 border-b border-black/10 pb-2">
          <h3 class="font-bold text-lg">CASH FLOW CASINO</h3>
          <p class="text-xs">Tyler, Texas</p>
          <p class="text-xs mt-1">{{ transactionDate }}</p>
        </div>

        <div class="space-y-1 text-sm">
          <div class="flex justify-between">
            <span>{{ store.selectedBundle?.name.toUpperCase() || "CUSTOM" }} BUNDLE</span>
            <span
              >${{
                store.selectedBundle ? formatCurrency(store.selectedBundle.price) : "0.00"
              }}</span
            >
          </div>
          <div class="flex justify-between text-xs text-gray-500">
            <span>Bonus Credits</span>
            <span>{{
              store.selectedBundle ? formatCurrency(store.selectedBundle.bonus) : "0"
            }}</span>
          </div>
        </div>

        <div class="my-3 border-t border-dashed border-black/30"></div>

        <div class="space-y-1 text-sm font-bold">
          <div class="flex justify-between">
            <span>TOTAL</span>
            <span
              >${{
                store.selectedBundle ? formatCurrency(store.selectedBundle.price) : "0.00"
              }}</span
            >
          </div>
        </div>

        <div class="mt-4 space-y-1 text-xs">
          <div class="flex justify-between">
            <span>PAYMENT METHOD</span>
            <span>{{ store.paymentMethod === "card" ? "CREDIT CARD" : "CASH" }}</span>
          </div>
          <div v-if="store.paymentMethod === 'cash'" class="flex justify-between">
            <span>CASH TENDERED</span>
            <span>${{ formatCurrency(store.amountTendered) }}</span>
          </div>
          <div v-if="store.paymentMethod === 'cash'" class="flex justify-between">
            <span>CHANGE DUE</span>
            <span>${{ formatCurrency(store.changeDue) }}</span>
          </div>
          <div v-if="store.paymentMethod === 'card'" class="flex justify-between">
            <span>CARD</span>
            <span>VISA **** **** ****</span>
          </div>
          <div v-if="store.lastTransaction" class="flex justify-between">
            <span>TRANSACTION ID</span>
            <span>#{{ store.lastTransaction.depositId.slice(-8).toUpperCase() }}</span>
          </div>
        </div>

        <div class="mt-6 text-center text-xs">
          <p>THANK YOU FOR PLAYING!</p>
          <p class="mt-1">Player: {{ store.selectedPlayer?.name }}</p>
          <p>ID: {{ store.selectedPlayer?.id }}</p>
        </div>

        <div class="pb-2"></div>
      </div>
    </div>

    <div class="px-6 pb-8 pt-4">
      <button
        @click="finish"
        class="flex w-full items-center justify-center rounded-xl h-14 bg-primary text-white gap-2 text-base font-bold transition-all active:scale-[0.98] shadow-lg"
      >
        <span class="material-symbols-outlined">check</span>
        <span>Done</span>
      </button>
    </div>
  </div>
</template>

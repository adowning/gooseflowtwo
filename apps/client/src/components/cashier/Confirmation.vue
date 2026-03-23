<script setup lang="ts">
import { computed, ref } from "vue";
import { useCashierStore } from "@/stores/cashier";

const store = useCashierStore();
const localPaymentMethod = ref<"cash" | "card">("cash");

const totalCredits = computed(() => {
  if (!store.selectedBundle) return 0;
  return store.selectedBundle.price + store.selectedBundle.bonus;
});

function truncateId(id: string): string {
  if (id.length <= 8) return id;
  return id.slice(0, 8) + "...";
}

function confirm() {
  store.paymentMethod = localPaymentMethod.value;
  if (localPaymentMethod.value === "card") {
    store.navigateTo("card");
  } else {
    store.navigateTo("cash");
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
  <div class="flex flex-col h-full overflow-hidden">
    <div class="px-6 text-center mb-4 shrink-0 pt-4">
      <h3 class="text-white text-2xl font-bold leading-tight onacona">Confirm Transaction</h3>
      <p class="text-text-muted text-sm mt-1">Select method and review details.</p>
    </div>

    <div class="flex-1 overflow-y-auto px-4 py-4 mb-2 custom-scrollbar flex flex-col justify-start">
      <div
        class="neon-glow flex flex-col rounded-2xl border border-primary/20 overflow-hidden animate-slide-up shadow-2xl relative"
      >
        <div class="absolute -right-12 top-0 p-4 opacity-20 pointer-events-none">
          <img
            :src="store.selectedBundle?.image || '/images/shop/package-default.png'"
            class="w-64 h-64 object-contain"
          />
        </div>

        <div
          class="flex items-center gap-4 p-4 border-b border-primary/20 bg-primary/5 relative z-10"
        >
          <img
            :src="store.selectedPlayer?.avatar || '/images/avatars/default.webp'"
            class="size-16 rounded-full border border-primary p-[1px]"
          />
          <div>
            <p class="text-white text-xl font-bold">
              {{ store.selectedPlayer?.name }}
            </p>
            <p class="text-text-muted text-[10px] font-medium uppercase tracking-wider">
              ID: {{ truncateId(store.selectedPlayer?.id || "") }}
            </p>
          </div>
          <div class="flex grow" />
          <div
            class="ml-auto px-2 py-1 rounded bg-green-500/10 text-green-400 text-[10px] font-bold uppercase border border-green-500/20"
          >
            {{ store.selectedPlayer?.status === "active" ? "Active" : "Inactive" }}
          </div>
        </div>

        <div class="flex flex-col items-center p-5 mt-3 gap-4 relative z-10">
          <div class="text-center">
            <p class="text-text-muted text-[10px] font-bold uppercase tracking-[0.25em] mb-1">
              Total Credits
            </p>
            <div class="flex items-baseline justify-center">
              <p class="text-5xl font-black text-white tracking-tighter">
                {{ formatCurrency(totalCredits) }}
              </p>
              <span class="text-xs text-primary font-bold ml-1">Credits</span>
            </div>
          </div>

          <div
            class="w-full bg-background-dark/50 rounded-xl p-4 border border-white/5 space-y-2.5 backdrop-blur-sm"
          >
            <div class="flex justify-between text-sm">
              <span class="text-text-muted">Base Purchase</span>
              <span class="text-white font-semibold"
                >${{
                  store.selectedBundle ? formatCurrency(store.selectedBundle.price) : "0.00"
                }}</span
              >
            </div>
            <div class="flex justify-between text-sm">
              <span class="text-text-muted">Bonus Applied</span>
              <span class="text-cyber-cyan font-bold"
                >+
                {{ store.selectedBundle ? formatCurrency(store.selectedBundle.bonus) : "0" }}</span
              >
            </div>
            <div class="h-px bg-white/10 w-full my-2"></div>
            <div class="flex justify-between text-sm items-center">
              <span class="text-text-muted">Method</span>
              <div class="flex items-center gap-2">
                <span
                  class="material-symbols-outlined text-sm"
                  :class="localPaymentMethod === 'card' ? 'text-primary' : 'text-green-400'"
                >
                  {{ localPaymentMethod === "card" ? "credit_card" : "payments" }}
                </span>
                <span class="text-white font-semibold">{{
                  localPaymentMethod === "card" ? "Credit Card" : "Cash at Counter"
                }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="mt-auto px-4 pb-12 gap-6 mb-4 space-y-4">
      <div class="p-1 rounded-xl pb-5 flex items-center h-12">
        <button
          @click="localPaymentMethod = 'cash'"
          :class="
            localPaymentMethod === 'cash'
              ? 'bg-green-500 text-white shadow-lg'
              : 'text-text-muted hover:bg-white/5'
          "
          class="flex-1 h-full flex items-center justify-center gap-2 rounded-lg transition-all font-bold text-sm"
        >
          <span class="material-symbols-outlined text-lg">payments</span> Cash
        </button>
        <button
          @click="localPaymentMethod = 'card'"
          :class="
            localPaymentMethod === 'card'
              ? 'bg-green-500 text-white shadow-lg'
              : 'text-text-muted hover:bg-white/5'
          "
          class="flex-1 h-full flex items-center justify-center gap-2 rounded-lg transition-all font-bold text-sm"
        >
          <span class="material-symbols-outlined text-lg">credit_card</span>
          Card
        </button>
      </div>

      <button
        @click="confirm"
        class="flex w-full items-center justify-center rounded-xl h-14 bg-primary text-white gap-2 text-base font-bold transition-all active:scale-[0.98] shadow-lg shadow-primary/30"
      >
        <span class="material-symbols-outlined">{{
          localPaymentMethod === "card" ? "lock" : "point_of_sale"
        }}</span>
        <span>{{
          localPaymentMethod === "card" ? "Enter Card Details" : "Process Cash Payment"
        }}</span>
      </button>
      <div class="flex justify-center grow-1 max-h-4" />
    </div>
  </div>
</template>

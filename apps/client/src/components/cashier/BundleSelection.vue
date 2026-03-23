<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useCashierStore } from "@/stores/cashier";

const store = useCashierStore();
const customAmount = ref("");
const isLoading = ref(false);

// Load bundles on mount
onMounted(async () => {
  isLoading.value = true;
  try {
    await store.fetchBundles();
  } finally {
    isLoading.value = false;
  }
});

// Use bundles from store
const bundles = computed(() => store.bundles);

function selectBundle(bundle: (typeof bundles.value)[0]) {
  store.selectedBundle = bundle;
  store.navigateTo("confirm");
}

function selectCustomBundle() {
  const amt = parseFloat(customAmount.value);
  if (amt > 0) {
    store.selectedBundle = {
      id: "custom",
      name: "Custom",
      desc: `${amt} Credits`,
      price: amt,
      bonus: 0,
      image: "https://gameui.cashflowcasino.com/public/shop/package4.png",
      bestValue: false,
    };
    store.navigateTo("confirm");
  }
}

function formatCurrency(value: number): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function truncateId(id: string): string {
  if (id.length <= 8) return id;
  return id.slice(0, 8) + "...";
}

function getBundleGlowClass(index: number | string): string {
  const classes = ["neon-card-green", "neon-card-pink", "neon-card-yellow"];
  const idx = typeof index === "string" ? parseInt(index, 10) : index;
  return classes[idx % classes.length] ?? "neon-card-green";
}

function getBundleIconClass(index: number | string): string {
  const classes = ["text-accent-green", "text-accent-pink", "text-accent-yellow"];
  const idx = typeof index === "string" ? parseInt(index, 10) : index;
  return classes[idx % classes.length] ?? "text-accent-green";
}

function getBundlePillClass(index: number | string): string {
  const classes = [
    "bg-accent-green/20 text-accent-green",
    "bg-accent-pink/20 text-accent-pink",
    "bg-accent-yellow/20 text-accent-yellow",
  ];
  const idx = typeof index === "string" ? parseInt(index, 10) : index;
  return classes[idx % classes.length] ?? "bg-accent-green/20 text-accent-green";
}
</script>

<template>
  <div class="flex flex-col h-full overflow-hidden">
    <div class="px-6 mb-2 text-center shrink-0 pt-2">
      <span class="text-[13px] font-black text-primary uppercase tracking-[0.2em]"
        >Step 2 of 3</span
      >
      <h1 class="text-2xl font-extrabold tracking-tight my-1 onacona">Choose Bundle</h1>
    </div>

    <!-- Active Player Widget with Details -->
    <div class="px-5 mb-8">
      <div
        class="glass-card rounded-2xl pb-1 mb-6 p-4 border-l-4 border-l-primary relative overflow-visible flex flex-col gap-3"
      >
        <div class="flex items-center justify-between mb-6">
          <div class="flex items-center gap-3">
            <div class="relative">
              <img
                :src="store.selectedPlayer?.avatar || undefined || '/images/avatars/default.webp'"
                class="size-16 rounded-full border-2 border-white/20 object-cover shadow-lg"
                :alt="store.selectedPlayer?.name || 'Player'"
              />
            </div>
            <div class="flex flex-col justify-center items-start">
              <p class="text-[12px] text-primary font-bold uppercase tracking-wider pb-1">
                Active Player
              </p>
              <h3 class="text-xl font-bold text-white leading-none text-left">
                {{ store.selectedPlayer?.name }}
              </h3>
              <p class="text-[11px] text-white/50 mt-0.5 font-mono font-medium text-left">
                ID: {{ truncateId(store.selectedPlayer?.id || "") }}
              </p>
            </div>
          </div>
          <button
            class="bg-white/10 p-2 rounded-lg hover:bg-white/20 transition-colors"
            @click="store.goBack()"
          >
            <span class="material-symbols-outlined text-white/80 text-lg">sync_alt</span>
          </button>
        </div>

        <!-- Stats Row -->
        <div class="grid grid-cols-2 gap-2 mt-1 border-t border-white/10 pt-2">
          <div class="flex flex-col items-center">
            <span class="text-[10px] text-white/70 uppercase tracking-wider mb-1"
              >Total Deposits</span
            >
            <span class="text-base font-bold text-accent-green"
              >${{ formatCurrency(store.selectedPlayer?.deposits || 0) }}</span
            >
          </div>
          <div class="flex flex-col items-center">
            <span class="text-[10px] text-white/70 uppercase tracking-wider mb-1"
              >Total Withdrawals</span
            >
            <span class="text-base font-bold text-accent-pink"
              >${{ formatCurrency(store.selectedPlayer?.withdrawals || 0) }}</span
            >
          </div>
        </div>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="flex-1 flex items-center justify-center">
      <div class="flex flex-col items-center gap-4">
        <div
          class="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"
        ></div>
        <p class="text-text-muted text-sm">Loading bundles...</p>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else-if="bundles.length === 0" class="flex-1 flex items-center justify-center px-6">
      <div class="text-center">
        <span class="material-symbols-outlined text-4xl text-text-muted mb-2">inventory_2</span>
        <p class="text-text-muted">No bundles available</p>
      </div>
    </div>

    <!-- Bundle List -->
    <div v-else class="flex-1 overflow-y-auto px-5 mt-6 space-y-5 gap-2 pb-6">
      <div
        v-for="(bundle, index) in bundles"
        :key="bundle.id"
        class="glass-card rounded-2xl p-3 flex items-center justify-between transition-all active:scale-[0.98] relative overflow-hidden card-hover-effect opacity-0 animate-slide-up"
        :class="getBundleGlowClass(index)"
        :style="{
          animationDelay: `${(typeof index === 'number' ? index : parseInt(index, 10)) * 150}ms`,
        }"
      >
        <div
          v-if="bundle.bestValue"
          class="absolute -left-10 top-3 -rotate-45 bg-accent-pink text-white w-32 text-center text-[9px] font-black py-1 shadow-lg z-10 border-y border-white/20 tracking-wider"
        >
          BEST BUY
        </div>

        <div class="flex items-center gap-3">
          <div class="w-16 h-16 flex-shrink-0 flex items-center justify-center">
            <img
              :src="bundle.image || '/images/shop/package-default.png'"
              class="w-full h-full object-contain drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]"
              :alt="bundle.name"
            />
          </div>
          <div class="pl-2">
            <h3 class="text-base font-bold leading-tight" :class="getBundleIconClass(index)">
              {{ bundle.name }}
            </h3>
            <p class="text-[10px] text-white/40">{{ bundle.desc }}</p>
          </div>
        </div>
        <div class="flex items-center gap-4 z-10">
          <div class="flex flex-col items-end">
            <span class="text-lg font-black" :class="getBundleIconClass(index)"
              >${{ formatCurrency(Number(bundle.price)) }}</span
            >
            <span
              v-if="Number(bundle.bonus) > 0"
              class="text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-tighter"
              :class="getBundlePillClass(index)"
            >
              +{{ formatCurrency(Number(bundle.bonus)) }} FREE
            </span>
          </div>
          <button
            @click="selectBundle(bundle)"
            class="h-10 w-16 rounded-xl flex items-center justify-center font-bold text-xs bg-primary text-white shadow-[0_0_15px_rgba(0,112,255,0.25)] hover:bg-primary/90 hover:scale-105 transition-all"
          >
            BUY
          </button>
        </div>
      </div>

      <div
        class="pt-6 animate-slide-up opacity-0"
        :style="{ animationDelay: `${(bundles.length || 0) * 150}ms` }"
      >
        <p class="text-xs font-bold text-white/80 mb-3 uppercase tracking-widest">Custom Amount</p>
        <div
          class="glass-card h-14 rounded-2xl flex items-center px-4 gap-4 border border-white/10 focus-within:border-primary/50 transition-all card-hover-effect"
        >
          <span class="text-xl font-bold text-white/30">$</span>
          <input
            v-model="customAmount"
            class="bg-transparent border-none text-lg font-black focus:ring-0 w-full text-white placeholder-white/20 p-0"
            type="number"
            placeholder="Enter amount"
            min="1"
            step="0.01"
          />
          <button
            v-if="customAmount && parseFloat(customAmount) > 0"
            @click="selectCustomBundle"
            class="h-9 px-5 rounded-lg bg-primary text-white font-bold text-xs shadow-lg uppercase tracking-wide"
          >
            BUY
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

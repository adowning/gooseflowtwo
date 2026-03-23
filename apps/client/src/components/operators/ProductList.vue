<template>
  <div
    v-if="store.products"
    class="w-full h-full min-h-[100dvh] flex flex-col relative bg-[#020617] text-white font-rajdhani overflow-hidden"
  >
    <!-- Main Header -->
    <div class="px-4 ml-5 mr-10 pb-3 flex items-center justify-between shrink-0 z-20 relative">
      <div class="flex items-center gap-3">
        <!-- <button class="w-8 h-8 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 transition">
          <span class="material-symbols-outlined text-xl">chevron_left</span>
        </button> -->
        <div>
          <h1 class="text-xl font-black tracking-tight onacona uppercase">Product Management</h1>
          <p class="text-[10px] text-[#ec4899] font-bold uppercase tracking-widest mt-0.5">
            Inventory Control
          </p>
        </div>
      </div>
      <!-- <div class="w-10 h-10 rounded-full border border-white/10 overflow-hidden ring-2 ring-[#6d28d9]/30 shadow-[0_0_10px_rgba(109,40,217,0.3)]">
        <img alt="Admin" class="w-full h-full object-cover" src="https://ui-avatars.com/api/?name=Op+Admin&background=4c1d95&color=fff&font-size=0.4" />
      </div> -->
    </div>

    <!-- Scrollable List Area -->
    <div class="flex-1 overflow-y-auto px-4 space-y-4 pb-8 pt-2 custom-scrollbar">
      <!-- Create Bundle Action -->
      <button
        @click="openEditor()"
        class="w-full py-4 rounded-2xl bg-[#22c55e] text-[#020617] font-bold text-lg uppercase tracking-wider flex items-center justify-center gap-2 pulse-green hover:brightness-110 active:scale-[0.98] transition-all"
      >
        <span class="material-symbols-outlined font-bold">add_circle</span>
        Create New Bundle
      </button>

      <div class="space-y-4">
        <!-- Filter Controls -->
        <div class="flex items-center justify-between px-1">
          <h3 class="text-xs font-bold uppercase tracking-[0.2em] text-white/60">Active Bundles</h3>
          <div class="flex gap-1.5 bg-white/5 p-1 rounded-lg">
            <button
              v-for="filter in ['all', 'online', 'store']"
              :key="filter"
              @click="activeFilter = filter"
              class="text-[9px] font-bold uppercase px-2.5 py-1 rounded transition-colors"
              :class="
                activeFilter === filter
                  ? 'bg-[#3b82f6] text-[#020617] shadow-sm'
                  : 'text-white/40 hover:text-white/80'
              "
            >
              {{ filter }}
            </button>
          </div>
        </div>

        <!-- Product Cards Iteration -->
        <div
          v-for="product in filteredProducts"
          :key="product.id"
          class="glass-card rounded-2xl p-3 relative overflow-hidden transition-all duration-300 hover:bg-white/[0.05]"
          :class="{
            'neon-border-purple': product.themeColor === 'purple',
            'neon-border-green': product.themeColor === 'green',
            'neon-border-pink': product.themeColor === 'pink',
            'opacity-60 grayscale': !product.isActive,
          }"
        >
          <div class="flex justify-between items-start mb-3">
            <div class="flex gap-2.5">
              <div
                class="w-10 h-10 rounded-lg bg-black/40 p-1.5 border border-white/10 shrink-0 flex items-center justify-center"
              >
                <img :src="product.image" class="w-full h-full object-contain drop-shadow-lg" />
              </div>
              <div>
                <h4 class="text-base font-bold italic tracking-tight uppercase leading-tight">
                  {{ product.title }}
                </h4>
                <div class="flex gap-1.5 mt-0.5 flex-wrap">
                  <span
                    v-if="product.targeting === 'all'"
                    class="text-[8px] px-1.5 py-0.5 rounded bg-[#3b82f6]/20 text-[#3b82f6] border border-[#3b82f6]/30 font-bold uppercase shadow-[0_0_5px_rgba(59,130,246,0.2)]"
                    >All Users</span
                  >
                  <span
                    v-else-if="product.targeting === 'new'"
                    class="text-[8px] px-1.5 py-0.5 rounded bg-[#6d28d9]/20 text-[#6d28d9] border border-[#6d28d9]/30 font-bold uppercase shadow-[0_0_5px_rgba(109,40,217,0.2)]"
                    >New Users Only</span
                  >
                  <span
                    v-else
                    class="text-[8px] px-1.5 py-0.5 rounded bg-[#ec4899]/20 text-[#ec4899] border border-[#ec4899]/30 font-bold uppercase shadow-[0_0_5px_rgba(236,72,153,0.2)]"
                    >VIP: {{ product.minDeposits }}+ Dep</span
                  >
                </div>
              </div>
            </div>
            <div class="text-right shrink-0 ml-2">
              <p class="text-xl font-black text-white leading-none">
                {{ formatCurrency(product.cost) }}
              </p>
              <p class="text-[8px] text-white/40 uppercase font-bold tracking-tighter">
                {{ product.availability }}
              </p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2 mb-1">
            <div class="bg-black/20 rounded-xl p-2 border border-white/5 shadow-inner">
              <p class="text-[8px] text-white/40 uppercase font-bold mb-0.5">Bonus Credits</p>
              <p class="text-base font-bold text-[#eab308] leading-none">
                {{ formatNumber(product.bonusCredits) }} CR
              </p>
            </div>
            <div class="bg-black/20 rounded-xl p-2 border border-white/5 shadow-inner">
              <p class="text-[8px] text-white/40 uppercase font-bold mb-0.5">Free Spins</p>
              <p class="text-base font-bold text-[#3b82f6] leading-none">
                {{ product.freeSpins }} FS
              </p>
            </div>
          </div>

          <div class="flex items-center justify-between pt-1 border-t border-white/5">
            <div class="flex gap-1.5 max-w-[60%]">
              <!-- <p class="text-[10px] font-medium text-white/60 truncate" :title="product.description">{{ product.description }}</p> -->
              <!-- <button @click="openEditor(product)" class="material-symbols-outlined text-white/40 hover:text-white text-xl transition-colors">edit</button> -->
              <button
                @click="toggleProductFeatured(product.id)"
                class="w-10 h-5 rounded-full relative border transition-all duration-300"
                :class="
                  product.isFeatured
                    ? 'bg-[#3b82f6]/20 border-[#3b82f6]/30'
                    : 'bg-white/5 border-white/10'
                "
              >
                <div
                  class="absolute top-0.5 w-3.5 h-3.5 rounded-full transition-all duration-300"
                  :class="
                    product.isFeatured
                      ? 'right-0.5 bg-[#3b82f6] shadow-[0_0_8px_rgba(59,130,246,0.2)]'
                      : 'left-0.5 bg-white/40'
                  "
                ></div>
              </button>
            </div>
            <div class="flex items-center gap-1">
              <button
                @click="openEditor(product)"
                class="material-symbols-outlined text-white/40 hover:text-white text-xl transition-colors"
              >
                edit
              </button>

              <!-- Custom Toggle -->
              <button
                @click="toggleProductActive(product.id)"
                class="w-10 h-5 rounded-full relative border transition-all duration-300"
                :class="
                  product.isActive
                    ? 'bg-[#22c55e]/20 border-[#22c55e]/30'
                    : 'bg-white/5 border-white/10'
                "
              >
                <div
                  class="absolute top-0.5 w-3.5 h-3.5 rounded-full transition-all duration-300"
                  :class="
                    product.isActive
                      ? 'right-0.5 bg-[#22c55e] shadow-[0_0_8px_rgba(34,197,94,0.6)]'
                      : 'left-0.5 bg-white/40'
                  "
                ></div>
              </button>
            </div>
          </div>
        </div>

        <div v-if="filteredProducts.length === 0" class="text-center py-10 opacity-50">
          <span class="material-symbols-outlined text-4xl mb-2">inventory</span>
          <p class="text-sm font-bold uppercase tracking-widest">No bundles found.</p>
        </div>
      </div>
    </div>

    <!-- Editor Modal Component -->
    <ProductConfig
      :is-open="isEditorOpen"
      :initial-data="editingProduct"
      @update:is-open="isEditorOpen = $event"
      @save="handleSaveProduct"
    />
  </div>
</template>

<script setup lang="ts">
import { storeToRefs } from "pinia";
import { computed, onMounted, ref } from "vue";
import { useAuthStore } from "@/stores/auth.store";
import { type UIProduct, useOperatorStore } from "@/stores/operator.store";
import ProductConfig from "./ProductConfig.vue";

const store = useOperatorStore();
const authStore = useAuthStore();
const { products } = storeToRefs(store);

onMounted(async () => {
  if (authStore.userWithRelations?.activeOperatorId) {
    await store.fetchProductsByOperator(authStore.userWithRelations.activeOperatorId);
  }
});
// Component Local State (Replace with your Pinia Store if you have one)
// const products = ref([
//   {
//     id: '1',
//     title: 'Welcome Pack',
//     description: 'One-time purchase for newbies.',
//     image: 'https://cdn-icons-png.flaticon.com/512/2829/2829878.png',
//     cost: 19.0,
//     bonusCredits: 5000,
//     freeSpins: 50,
//     targeting: 'new',
//     minDeposits: 0,
//     availability: 'both',
//     isActive: true,
//     themeColor: 'purple'
//   },
//   {
//     id: '2',
//     title: 'High Roller Special',
//     description: 'Limited edition VIP bundle.',
//     image: 'https://cdn-icons-png.flaticon.com/512/4143/4143150.png',
//     cost: 499.0,
//     bonusCredits: 150000,
//     freeSpins: 250,
//     targeting: 'existing',
//     minDeposits: 10,
//     availability: 'online',
//     isActive: true,
//     themeColor: 'pink'
//   },
//   {
//     id: '3',
//     title: 'Weekend Booster',
//     description: 'Recurring store exclusive.',
//     image: 'https://cdn-icons-png.flaticon.com/512/2618/2618578.png',
//     cost: 49.0,
//     bonusCredits: 12000,
//     freeSpins: 100,
//     targeting: 'all',
//     minDeposits: 0,
//     availability: 'store',
//     isActive: false,
//     themeColor: 'green'
//   }
// ])

const activeFilter = ref("all");
const isEditorOpen = ref(false);
const editingProduct = ref<UIProduct | null>(null);

const filteredProducts = computed(() => {
  if (!products.value) return [];
  if (activeFilter.value === "all") return products.value;
  return products.value.filter(
    (p: UIProduct) => p.availability === activeFilter.value || p.availability === "both",
  );
});

// Formatters
const formatCurrency = (val: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(val || 0);
const formatNumber = (val: number) => new Intl.NumberFormat("en-US").format(val || 0);

// Actions
const toggleProductActive = async (id: string) => {
  const product = products.value.find((p: UIProduct) => p.id === id);
  if (product) {
    const updatedProduct = { ...product, isActive: !product.isActive };
    if (authStore.userWithRelations?.activeOperatorId) {
      try {
        await store.saveProduct(authStore.userWithRelations.activeOperatorId, updatedProduct);
      } catch (error) {
        // Fallback to local update
        product.isActive = !product.isActive;
      }
    } else {
      product.isActive = !product.isActive;
    }
  }
};
const toggleProductFeatured = async (id: string) => {
  const product = products.value.find((p: UIProduct) => p.id === id);
  if (product) {
    const updatedProduct = { ...product, isFeatured: !product.isFeatured };
    if (authStore.userWithRelations?.activeOperatorId) {
      try {
        await store.saveProduct(authStore.userWithRelations.activeOperatorId, updatedProduct);
      } catch (error) {
        // Fallback to local update
        product.isFeatured = !product.isFeatured;
      }
    } else {
      product.isFeatured = !product.isFeatured;
    }
  }
};
const openEditor = (product: UIProduct | null = null) => {
  editingProduct.value = product;
  isEditorOpen.value = true;
};

const handleSaveProduct = async (productData: UIProduct) => {
  if (!authStore.userWithRelations?.activeOperatorId) {
    console.error("No operator ID found");
    return;
  }

  try {
    await store.saveProduct(authStore.userWithRelations.activeOperatorId, productData);
  } catch (error) {
    console.error("Failed to save product:", error);
    // Fallback to local update if API fails
    if (productData.id) {
      const index = products.value.findIndex((p: UIProduct) => p.id === productData.id);
      if (index !== -1) {
        products.value[index] = productData;
      }
    } else {
      products.value.unshift({
        ...productData,
        id: Math.random().toString(36).substr(2, 9),
      } as UIProduct);
    }
  }
};
</script>

<!-- Styles in @/assets/operators.css -->

<template>
  <div
    v-if="isOpen"
    class="absolute inset-0 z-50 bg-[#020617]/95 backdrop-blur-xl flex flex-col animate-slide-up font-rajdhani text-white"
  >
    <div
      class="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0 bg-[#020617] relative"
    >
      <button
        @click="close"
        class="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition z-10"
      >
        <span class="material-symbols-outlined text-xl">arrow_back</span>
      </button>
      <h2
        class="text-lg font-bold uppercase tracking-tight absolute left-1/2 -translate-x-1/2 flex items-center gap-2 whitespace-nowrap"
      >
        {{ isEditing ? "Edit Bundle" : "New Bundle" }}
      </h2>
      <button
        @click="save"
        class="px-3 py-1.5 rounded-lg border border-[#22c55e] text-[#22c55e] text-xs font-bold uppercase tracking-wider hover:bg-[#22c55e]/10 transition-colors z-10 flex items-center gap-1 shadow-[0_0_10px_rgba(34,197,94,0.2)]"
      >
        <span class="material-symbols-outlined text-[14px]">save</span>
        Save
      </button>
    </div>

    <div class="flex-1 overflow-y-auto px-4 py-4 space-y-5 pb-10 custom-scrollbar">
      <!-- Basic Meta -->
      <div class="space-y-3">
        <div class="group">
          <label class="text-[10px] font-bold uppercase tracking-widest text-white/60 mb-1 block"
            >Bundle Title</label
          >
          <input
            v-model="formData.title"
            type="text"
            class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm font-bold focus:border-[#3b82f6] focus:ring-1 focus:ring-[#3b82f6]/50 focus:bg-white/10 transition-all outline-none"
            placeholder="e.g. Weekend Warrior"
          />
        </div>
        <div class="group">
          <label class="text-[10px] font-bold uppercase tracking-widest text-white/60 mb-1 block"
            >Short Description</label
          >
          <!-- <input
            v-model="formData.description"
            type="text"
            class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm font-medium focus:border-[#3b82f6] focus:ring-1 focus:ring-[#3b82f6]/50 focus:bg-white/10 transition-all outline-none"
            placeholder="e.g. Limited time offer"
          /> -->
        </div>
      </div>

      <!-- Icon Selector -->
      <div class="space-y-2 w-full overflow-hidden">
        <label class="text-[10px] font-bold uppercase tracking-widest text-white/60"
          >Bundle Icon</label
        >
        <div
          class="flex gap-2 overflow-x-auto pb-2 custom-scrollbar items-center flex-nowrap w-full snap-x snap-mandatory touch-pan-x"
        >
          <label
            class="w-14 h-14 rounded-xl border-2 border-white/10 border-dashed shrink-0 flex flex-col items-center justify-center bg-white/5 opacity-50 cursor-pointer hover:opacity-100 transition snap-start"
          >
            <span class="material-symbols-outlined text-base mb-0.5">upload</span>
            <span class="text-[7px] uppercase font-bold">Custom</span>
            <input type="file" class="hidden" @change="handleFileUpload" accept="image/*" />
          </label>
          <button
            v-for="img in presetImages"
            :key="img"
            @click="formData.image = img"
            class="w-14 h-14 rounded-xl border-2 shrink-0 flex items-center justify-center transition-all bg-black/40 snap-start"
            :class="
              formData.image === img
                ? 'border-[#ec4899] shadow-[0_0_15px_rgba(236,72,153,0.3)]'
                : 'border-white/10 opacity-50 hover:opacity-100'
            "
          >
            <img
              :src="img"
              class="w-8 h-8 object-contain drop-shadow-md pointer-events-none"
              draggable="false"
            />
          </button>
        </div>
      </div>

      <div class="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent w-full"></div>

      <!-- Economics Sliders -->
      <div class="space-y-4">
        <div>
          <div class="flex justify-between items-center mb-1">
            <label
              class="text-[10px] font-bold uppercase tracking-widest text-[#22c55e] flex items-center gap-1"
              ><span class="material-symbols-outlined text-[12px]">payments</span> Price</label
            >
            <span class="text-sm font-bold text-[#22c55e]">{{
              formatCurrency(formData.cost)
            }}</span>
          </div>
          <input
            v-model.number="formData.cost"
            type="range"
            min="0"
            max="1000"
            step="1"
            class="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#22c55e]"
          />
        </div>
        <div>
          <div class="flex justify-between items-center mb-1">
            <label
              class="text-[10px] font-bold uppercase tracking-widest text-[#eab308] flex items-center gap-1"
              ><span class="material-symbols-outlined text-[12px]">monetization_on</span> Bonus
              Credits</label
            >
            <span class="text-sm font-bold text-[#eab308]"
              >{{ formatNumber(formData.bonusCredits) }} CR</span
            >
          </div>
          <input
            v-model.number="formData.bonusCredits"
            type="range"
            min="0"
            max="500000"
            step="1000"
            class="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#eab308]"
          />
        </div>
        <div>
          <div class="flex justify-between items-center mb-1">
            <label
              class="text-[10px] font-bold uppercase tracking-widest text-[#3b82f6] flex items-center gap-1"
              ><span class="material-symbols-outlined text-[12px]">casino</span> Free Spins</label
            >
            <span class="text-sm font-bold text-[#3b82f6]">{{ formData.freeSpins }} FS</span>
          </div>
          <input
            v-model.number="formData.freeSpins"
            type="range"
            min="0"
            max="1000"
            step="5"
            class="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#3b82f6]"
          />
        </div>
        <div>
          <div class="flex justify-between items-center mb-1">
            <label
              class="text-[10px] font-bold uppercase tracking-widest text-white/60 flex items-center gap-1"
              ><span class="material-symbols-outlined text-[12px]">palette</span> Theme</label
            >
            <span
              class="text-sm font-bold capitalize"
              :class="{
                'text-[#6d28d9]': formData.themeColor === 'purple',
                'text-[#22c55e]': formData.themeColor === 'green',
                'text-[#ec4899]': formData.themeColor === 'pink',
              }"
              >{{ formData.themeColor }} Neon</span
            >
          </div>
          <input
            :value="['purple', 'green', 'pink'].indexOf(formData.themeColor)"
            @input="
              (e: Event) =>
                (formData.themeColor = ['purple', 'green', 'pink'][
                  (e.target as HTMLInputElement).valueAsNumber
                ] as any)
            "
            type="range"
            min="0"
            max="2"
            step="1"
            class="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer"
            :class="{
              'accent-[#6d28d9]': formData.themeColor === 'purple',
              'accent-[#22c55e]': formData.themeColor === 'green',
              'accent-[#ec4899]': formData.themeColor === 'pink',
            }"
          />
        </div>
      </div>

      <div class="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent w-full"></div>

      <!-- Advanced Logic: Targeting -->
      <div class="space-y-3 bg-black/20 p-3 rounded-2xl border border-white/5">
        <label class="text-[10px] font-bold uppercase tracking-widest text-white/60 block mb-2"
          >Targeting Logic</label
        >
        <div class="grid grid-cols-3 gap-2">
          <button
            @click="formData.targeting = 'all'"
            class="py-2 rounded-xl border flex flex-col items-center gap-1 transition-all"
            :class="
              formData.targeting === 'all'
                ? 'bg-[#3b82f6]/20 border-[#3b82f6] text-white shadow-[0_0_10px_rgba(59,130,246,0.3)]'
                : 'bg-white/5 border-white/5 text-white/40 hover:bg-white/10'
            "
          >
            <span class="material-symbols-outlined text-xl">public</span>
            <span class="text-[8px] font-bold uppercase tracking-wider">All Users</span>
          </button>
          <button
            @click="formData.targeting = 'new'"
            class="py-2 rounded-xl border flex flex-col items-center gap-1 transition-all"
            :class="
              formData.targeting === 'new'
                ? 'bg-[#6d28d9]/20 border-[#6d28d9] text-white shadow-[0_0_10px_rgba(109,40,217,0.3)]'
                : 'bg-white/5 border-white/5 text-white/40 hover:bg-white/10'
            "
          >
            <span class="material-symbols-outlined text-xl">person_add</span>
            <span class="text-[8px] font-bold uppercase tracking-wider">New Users</span>
          </button>
          <button
            @click="formData.targeting = 'existing'"
            class="py-2 rounded-xl border flex flex-col items-center gap-1 transition-all"
            :class="
              formData.targeting === 'existing'
                ? 'bg-[#ec4899]/20 border-[#ec4899] text-white shadow-[0_0_10px_rgba(236,72,153,0.3)]'
                : 'bg-white/5 border-white/5 text-white/40 hover:bg-white/10'
            "
          >
            <span class="material-symbols-outlined text-xl">groups</span>
            <span class="text-[8px] font-bold uppercase tracking-wider">Existing</span>
          </button>
        </div>

        <!-- Minimum Deposits Slider (Contextual) -->
        <div
          v-if="formData.targeting === 'existing'"
          class="animate-fade-in mt-3 pt-3 border-t border-white/5"
        >
          <div class="flex justify-between items-center mb-3">
            <span class="text-xs font-bold uppercase text-white/80">Require Past Deposits</span>
            <span class="text-2xl font-bold text-[#ec4899]">{{ formData.minDeposits }}+</span>
          </div>
          <input
            v-model.number="formData.minDeposits"
            type="range"
            min="1"
            max="50"
            step="1"
            class="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#ec4899]"
          />
          <p class="text-[9px] text-white/40 mt-3 font-medium">
            Bundle only visible to veterans with {{ formData.minDeposits }} or more lifetime
            deposits.
          </p>
        </div>
      </div>

      <!-- Channel Availability -->
      <div class="space-y-2">
        <label class="text-[10px] font-bold uppercase tracking-widest text-white/60 block mb-1"
          >Sales Channel</label
        >
        <div class="flex p-1.5 bg-white/5 rounded-xl border border-white/5">
          <button
            v-for="opt in ['online', 'both', 'store']"
            :key="opt"
            @click="formData.availability = opt"
            class="flex-1 py-2 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all"
            :class="
              formData.availability === opt
                ? 'bg-white/10 text-white shadow-sm ring-1 ring-white/20'
                : 'text-white/40 hover:text-white/70'
            "
          >
            {{ opt }}
          </button>
        </div>
      </div>

      <div class="h-12 w-full shrink-0"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, watch } from "vue";
import type { UIProduct } from "@/stores/operator.store";

const props = defineProps<{
  isOpen: boolean;
  initialData: UIProduct | null;
}>();

const emit = defineEmits<{
  (e: "update:isOpen", value: boolean): void;
  (e: "save", value: UIProduct): void;
}>();

const presetImages = [
  "/images/shop/package0.png",
  "/images/shop/package1.png",
  "/images/shop/package2.png",
  "/images/shop/package3.png",
  "/images/shop/package4.png",
];

const emptyForm = () => ({
  title: "",
  // description: '',
  image: presetImages[0],
  cost: 0,
  bonusCredits: 0,
  freeSpins: 0,
  targeting: "all",
  minDeposits: 1,
  availability: "both",
  isActive: true,
  themeColor: "purple",
});

const formData = reactive(emptyForm());
const isEditing = computed(() => !!props.initialData?.id);

// Sync form data when opened
watch(
  () => props.isOpen,
  (newVal) => {
    if (newVal) {
      if (props.initialData) {
        Object.assign(formData, JSON.parse(JSON.stringify(props.initialData)));
      } else {
        Object.assign(formData, emptyForm());
      }
    }
  },
);

const formatCurrency = (val: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(val || 0);
const formatNumber = (val: number) => new Intl.NumberFormat("en-US").format(val || 0);

const handleFileUpload = (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) {
    formData.image = URL.createObjectURL(file);
  }
};

const close = () => {
  emit("update:isOpen", false);
};

const save = () => {
  // Logic validation edge case fix
  if (formData.targeting === "new" || formData.targeting === "all") {
    formData.minDeposits = 0;
  } else if (formData.targeting === "existing" && formData.minDeposits < 1) {
    formData.minDeposits = 1;
  }

  // Pass back a clean copy
  emit("save", JSON.parse(JSON.stringify(formData)) as UIProduct);
  close();
};
</script>

<!-- Styles in @/assets/operators.css -->

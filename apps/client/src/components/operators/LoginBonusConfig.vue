<!-- Styles in @/assets/operators.css -->
<template>
  <!-- <body class="text-white flex flex-col items-center justify-start overflow-hidden bg-gradient-to-b from-brand-navy via-brand-purple-deep to-brand-navy font-rajdhani"> -->

  <div
    id="app"
    class="w-full max-w-[430px] h-screen flex flex-col relative shadow-2xl overflow-hidden"
  >
    <!-- Loading Overlay -->
    <div
      v-if="bonusStore.isLoading"
      class="absolute inset-0 z-50 bg-brand-navy/80 backdrop-blur-sm flex flex-col items-center justify-center"
    >
      <span class="material-symbols-outlined text-4xl text-accent-cyan animate-spin mb-3"
        >autorenew</span
      >
      <p class="text-sm font-bold uppercase tracking-widest text-white/70">Loading Config...</p>
    </div>
    <!-- Status Bar Mock -->
    <!-- <div class="h-10 w-full flex items-center justify-between px-8 pt-2 shrink-0 z-50">
      <span class="text-xs font-semibold">{{ currentTime }}</span>
      <div class="flex gap-1 items-center">
        <span class="material-symbols-outlined text-[16px]">signal_cellular_alt</span>
        <span class="material-symbols-outlined text-[16px]">wifi</span>
        <span class="material-symbols-outlined text-[16px]">battery_full</span>
      </div>
    </div> -->

    <!-- Header -->
    <div class="px-6 pb-2 ml-2 flex items-center justify-between shrink-0">
      <div class="flex items-center gap-3">
        <div>
          <h1 class="text-xl font-black tracking-tight onacona uppercase">5-Day Bonus Config</h1>
          <p class="text-[10px] text-[#ec4899] font-bold uppercase tracking-widest mt-0.5">
            Sequence Setup
          </p>
        </div>
      </div>
      <!-- <div class="w-10 h-10 rounded-full border border-white/10 overflow-hidden">
        <img
          alt="Admin"
          class="w-full h-full object-cover"
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuA3nwWbi4SWBF12wUiFOIoB5vXoN_bjP6txmfiqkUuDtROagQqrsNIoEUTL4N1W9M0En6Dx4aOxtfMzoUBUjr455sVDshB_vqLlBDR1N-hB8aoff1jxQvycMZsXKBktbuo9Uy0kpw5jaBBhLlGpj-Za3Gc_JDbM4bzDyoqtvHjn29UBEoAQHB1tAsyCdh6OXqePpO0Lhjd_X651pbY1dvIrRMSN1uCxu5UBNmfxAvCKL7YfCfjPqtohvysb1PLR9JFoCOqfYU5duj2r"
        />
      </div> -->
    </div>

    <!-- Main Navigation Tabs -->
    <div class="px-6 pb-2 shrink-0 flex gap-5 border-b border-white/10 relative z-20">
      <button
        @click="((activeTab = 'sequence'), (showAddPrizeForm = false))"
        class="pb-2 text-sm font-bold uppercase tracking-wider transition-colors relative"
        :class="activeTab === 'sequence' ? 'text-accent-cyan' : 'text-white/40'"
      >
        Sequence
        <div
          v-if="activeTab === 'sequence'"
          class="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-cyan shadow-[0_0_8px_#06b6d4]"
        ></div>
      </button>
      <button
        @click="activeTab = 'prizes'"
        class="pb-2 text-sm font-bold uppercase tracking-wider transition-colors relative"
        :class="activeTab === 'prizes' ? 'text-accent-pink' : 'text-white/40'"
      >
        Prizes
        <div
          v-if="activeTab === 'prizes'"
          class="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-pink shadow-[0_0_8px_#ec4899]"
        ></div>
      </button>
      <button
        @click="((activeTab = 'settings'), (showAddPrizeForm = false))"
        class="pb-2 text-sm font-bold uppercase tracking-wider transition-colors relative"
        :class="activeTab === 'settings' ? 'text-accent-yellow' : 'text-white/40'"
      >
        Settings
        <div
          v-if="activeTab === 'settings'"
          class="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-yellow shadow-[0_0_8px_#eab308]"
        ></div>
      </button>
    </div>

    <!-- Reward Type Toggle -->
    <div v-show="activeTab === 'sequence'" class="px-6 py-4 shrink-0">
      <div class="bg-brand-navy/60 p-1 rounded-xl flex border border-white/5 relative">
        <!-- Sliding Indicator -->
        <div
          class="w-1/2 h-full absolute top-0 bottom-0 py-1 px-1 transition-all duration-300 ease-out"
          :class="bonusType === 'credit' ? 'left-0' : 'left-1/2'"
        >
          <div class="w-full h-full bg-white/10 rounded-lg border border-white/10"></div>
        </div>

        <button
          @click="bonusType = 'credit'"
          class="flex-1 py-2 text-center text-xs font-bold uppercase tracking-wider relative z-10 transition-colors duration-300"
          :class="bonusType === 'credit' ? 'text-white' : 'text-white/40'"
        >
          Credit Bonus ($)
        </button>
        <button
          @click="bonusType = 'spins'"
          class="flex-1 py-2 text-center text-xs font-bold uppercase tracking-wider relative z-10 transition-colors duration-300"
          :class="bonusType === 'spins' ? 'text-white' : 'text-white/40'"
        >
          Free Spins (FS)
        </button>
      </div>
    </div>

    <!-- Configuration List -->
    <div
      v-show="activeTab === 'sequence'"
      class="flex-1 overflow-y-auto px-5 space-y-4 pb-32 pt-2 scroll-smooth"
    >
      <div
        v-for="(day, index) in days"
        :key="day.id"
        class="glass-card rounded-2xl p-4 relative overflow-hidden group transition-all duration-300"
        :class="{ 'opacity-60 grayscale': !day.active, 'hover:bg-white/5': true }"
      >
        <!-- Accent Line -->
        <div
          class="absolute top-0 left-0 bottom-0 w-1 transition-all duration-300"
          :class="
            day.active
              ? 'bg-gradient-to-b from-accent-pink to-accent-cyan'
              : 'bg-white/10 group-hover:bg-white/20'
          "
        ></div>

        <div class="flex justify-between items-center mb-4 pl-3">
          <h3
            class="text-lg font-bold uppercase tracking-wider"
            :class="!day.active ? 'text-white/70' : ''"
          >
            {{ day.name }}
            <span v-if="day.subtitle" class="text-white/40 text-xs ml-2 font-medium">{{
              day.subtitle
            }}</span>
          </h3>

          <!-- Toggle Switch -->
          <div class="flex items-center gap-2 cursor-pointer" @click="toggleDay(index)">
            <span
              class="text-[10px] uppercase font-bold transition-colors"
              :class="day.active ? 'text-accent-green' : 'text-white/40'"
            >
              {{ day.active ? "Active" : "Inactive" }}
            </span>
            <div
              class="relative inline-flex h-4 w-8 items-center rounded-full transition-colors border"
              :class="
                day.active
                  ? 'bg-accent-green/20 border-accent-green/50'
                  : 'bg-white/5 border-white/10'
              "
            >
              <span
                class="inline-block h-3 w-3 transform rounded-full transition-all duration-300"
                :class="
                  day.active
                    ? 'translate-x-4 bg-accent-green shadow-[0_0_8px_#22c55e]'
                    : 'translate-x-0.5 bg-white/40'
                "
              ></span>
            </div>
          </div>
        </div>

        <div
          class="space-y-6 pl-3 pr-1 transition-opacity duration-300"
          :class="{ 'opacity-50': !day.active }"
        >
          <!-- Min Bonus Slider -->
          <div class="space-y-2">
            <div class="flex justify-between items-end">
              <label
                class="text-[10px] uppercase font-bold tracking-widest transition-colors"
                :class="day.active ? 'text-accent-pink' : 'text-white/50'"
                >Min Bonus</label
              >
              <span
                class="text-sm font-bold font-mono transition-colors"
                :class="day.active ? 'text-accent-pink' : 'text-white/50'"
              >
                {{ formatValue(day.min) }}
              </span>
            </div>
            <div class="relative h-4 flex items-center">
              <!-- Background Track -->
              <div class="absolute w-full h-1 bg-white/10 rounded-full"></div>
              <!-- Fill -->
              <div
                class="absolute h-1 rounded-full transition-all duration-100"
                :class="day.active ? 'bg-accent-pink/50' : 'bg-white/20'"
                :style="{ width: getPercentage(day.min, day.maxLimit) + '%' }"
              ></div>

              <!-- Custom Thumb Glow -->
              <div
                class="w-4 h-4 rounded-full absolute pointer-events-none transition-all duration-100"
                :class="day.active ? 'bg-accent-pink shadow-[0_0_10px_#ec4899]' : 'bg-white/30'"
                :style="{ left: getPercentage(day.min, day.maxLimit) + '%', marginLeft: '-8px' }"
              ></div>

              <!-- Actual Native Input -->
              <input
                type="range"
                class="absolute w-full h-full opacity-0 cursor-pointer z-10"
                :min="0"
                :max="Math.max(day.maxLimit, day.min)"
                :step="day.step"
                v-model.number="day.min"
                @input="enforceLimits(index, 'min')"
                :disabled="!day.active"
              />
            </div>
          </div>

          <!-- Max Bonus Slider -->
          <div class="space-y-2">
            <div class="flex justify-between items-end">
              <label
                class="text-[10px] uppercase font-bold tracking-widest transition-colors"
                :class="day.active ? 'text-accent-cyan' : 'text-white/50'"
                >Max Bonus</label
              >
              <span
                class="text-sm font-bold font-mono transition-colors"
                :class="day.active ? 'text-accent-cyan' : 'text-white/50'"
              >
                {{ formatValue(day.max) }}
              </span>
            </div>
            <div class="relative h-4 flex items-center">
              <!-- Background Track -->
              <div class="absolute w-full h-1 bg-white/10 rounded-full"></div>
              <!-- Fill -->
              <div
                class="absolute h-1 rounded-full transition-all duration-100"
                :class="day.active ? 'bg-accent-cyan/50' : 'bg-white/20'"
                :style="{ width: getPercentage(day.max, day.maxLimit) + '%' }"
              ></div>

              <!-- Custom Thumb Glow -->
              <div
                class="w-4 h-4 rounded-full absolute pointer-events-none transition-all duration-100"
                :class="day.active ? 'bg-accent-cyan shadow-[0_0_10px_#06b6d4]' : 'bg-white/30'"
                :style="{ left: getPercentage(day.max, day.maxLimit) + '%', marginLeft: '-8px' }"
              ></div>

              <!-- Actual Native Input -->
              <input
                type="range"
                class="absolute w-full h-full opacity-0 cursor-pointer z-10"
                :min="0"
                :max="Math.max(day.maxLimit, day.max)"
                :step="day.step"
                v-model.number="day.max"
                @input="enforceLimits(index, 'max')"
                :disabled="!day.active"
              />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Prizes List View -->
    <div
      v-show="activeTab === 'prizes' && !showAddPrizeForm"
      class="flex-1 overflow-y-auto px-5 space-y-3 pb-32 pt-4 scroll-smooth"
    >
      <div
        v-if="prizes.length === 0"
        class="flex flex-col items-center justify-center h-48 opacity-60"
      >
        <span class="material-symbols-outlined text-4xl mb-2 text-white/50">card_giftcard</span>
        <p class="text-sm font-bold uppercase tracking-widest text-white/50">
          No prizes configured
        </p>
      </div>

      <div
        v-for="prize in prizes"
        :key="prize.id"
        class="glass-card rounded-2xl p-3 flex gap-4 items-center group transition-colors hover:bg-white/5 relative overflow-hidden"
      >
        <div class="absolute left-0 top-0 bottom-0 w-1 bg-accent-pink"></div>
        <div
          class="w-16 h-16 rounded-xl bg-black/40 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center"
        >
          <img v-if="prize.imageUrl" :src="prize.imageUrl" class="w-full h-full object-cover" />
          <span v-else class="material-symbols-outlined text-white/30">image</span>
        </div>
        <div class="flex-1 min-w-0">
          <h4 class="font-bold text-lg truncate">{{ prize.name }}</h4>
          <p class="text-[11px] text-white/50 line-clamp-1 mb-1">{{ prize.description }}</p>
          <div class="flex items-center gap-3">
            <span
              class="text-xs font-bold text-accent-green bg-accent-green/10 px-2 py-0.5 rounded-full"
              >${{ prize.value }}</span
            >
            <span
              class="text-xs font-bold text-accent-cyan bg-accent-cyan/10 px-2 py-0.5 rounded-full"
              >{{ prize.quantity }} Qty</span
            >
          </div>
        </div>
      </div>
    </div>

    <!-- Add Prize Form -->
    <div
      v-show="activeTab === 'prizes' && showAddPrizeForm"
      class="flex-1 overflow-y-auto px-5 space-y-4 pb-32 pt-4 scroll-smooth"
    >
      <div class="glass-card rounded-2xl p-4 space-y-4">
        <div class="flex items-center justify-between mb-2">
          <h3 class="text-lg font-bold uppercase tracking-wider text-accent-pink">New Prize</h3>
          <button
            @click="resetPrizeForm"
            class="w-8 h-8 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10"
          >
            <span class="material-symbols-outlined text-sm">close</span>
          </button>
        </div>

        <div class="space-y-1">
          <label class="text-[10px] uppercase font-bold text-white/50 tracking-widest pl-1"
            >Prize Name</label
          >
          <input
            v-model="newPrize.name"
            type="text"
            class="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-accent-pink focus:ring-1 focus:ring-accent-pink transition-all"
            placeholder="e.g. Rolex Watch"
          />
        </div>

        <div class="space-y-1">
          <label class="text-[10px] uppercase font-bold text-white/50 tracking-widest pl-1"
            >Description</label
          >
          <textarea
            v-model="newPrize.description"
            rows="2"
            class="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-accent-pink focus:ring-1 focus:ring-accent-pink transition-all resize-none"
            placeholder="Provide details to assist AI generation..."
          ></textarea>
        </div>

        <div class="flex gap-4">
          <div class="space-y-1 flex-1">
            <label class="text-[10px] uppercase font-bold text-white/50 tracking-widest pl-1"
              >Value ($)</label
            >
            <input
              v-model.number="newPrize.value"
              type="number"
              min="0"
              class="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-accent-green focus:ring-1 focus:ring-accent-green transition-all"
            />
          </div>
          <div class="space-y-1 flex-1">
            <label class="text-[10px] uppercase font-bold text-white/50 tracking-widest pl-1"
              >Quantity</label
            >
            <input
              v-model.number="newPrize.quantity"
              type="number"
              min="1"
              class="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-accent-cyan focus:ring-1 focus:ring-accent-cyan transition-all"
            />
          </div>
        </div>

        <div class="space-y-1 pt-2 border-t border-white/10">
          <label
            class="text-[10px] uppercase font-bold text-white/50 tracking-widest pl-1 flex justify-between"
          >
            <span>Image Upload</span>
            <span class="text-[9px] text-accent-pink/70">Or AI Generated</span>
          </label>

          <div
            class="relative w-full h-32 bg-black/30 border border-dashed border-white/20 rounded-xl overflow-hidden group flex flex-col items-center justify-center hover:border-accent-pink/50 transition-colors cursor-pointer"
          >
            <input
              type="file"
              @change="handleFileUpload"
              accept="image/*"
              class="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />

            <template v-if="newPrize.imageUrl">
              <img :src="newPrize.imageUrl" class="w-full h-full object-cover" />
              <div
                class="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <span class="material-symbols-outlined text-white">edit</span>
              </div>
            </template>
            <template v-else>
              <span
                class="material-symbols-outlined text-3xl text-white/30 mb-1 group-hover:text-accent-pink/70 transition-colors"
                >cloud_upload</span
              >
              <span class="text-xs text-white/50 group-hover:text-white/80 transition-colors"
                >Tap to upload</span
              >
            </template>
          </div>
        </div>
      </div>
    </div>

    <!-- Settings Form -->
    <div
      v-show="activeTab === 'settings'"
      class="flex-1 overflow-y-auto px-5 space-y-4 pb-32 pt-4 scroll-smooth"
    >
      <div class="glass-card rounded-2xl p-4 space-y-4">
        <div class="flex items-center justify-between mb-2">
          <h3 class="text-lg font-bold uppercase tracking-wider text-accent-yellow">
            Company Profile
          </h3>
        </div>

        <div class="space-y-1">
          <label class="text-[10px] uppercase font-bold text-white/50 tracking-widest pl-1"
            >Company Name</label
          >
          <input
            v-model="companySettings.name"
            type="text"
            class="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-accent-yellow focus:ring-1 focus:ring-accent-yellow transition-all"
            placeholder="e.g. Cash Flow Casino"
          />
        </div>

        <div class="space-y-1">
          <label class="text-[10px] uppercase font-bold text-white/50 tracking-widest pl-1"
            >Slogan / Tagline</label
          >
          <input
            v-model="companySettings.slogan"
            type="text"
            class="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-accent-yellow focus:ring-1 focus:ring-accent-yellow transition-all"
            placeholder="e.g. Spin to Win Big!"
          />
        </div>

        <div class="space-y-1 pt-2 border-t border-white/10">
          <label class="text-[10px] uppercase font-bold text-white/50 tracking-widest pl-1"
            >Company Logo</label
          >

          <div
            class="relative w-full h-32 bg-black/30 border border-dashed border-white/20 rounded-xl overflow-hidden group flex flex-col items-center justify-center hover:border-accent-yellow/50 transition-colors cursor-pointer"
          >
            <input
              type="file"
              @change="handleLogoUpload"
              accept="image/*"
              class="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />

            <template v-if="companySettings.logoUrl">
              <img :src="companySettings.logoUrl" class="w-full h-full object-contain p-2" />
              <div
                class="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <span class="material-symbols-outlined text-white">edit</span>
              </div>
            </template>
            <template v-else>
              <span
                class="material-symbols-outlined text-3xl text-white/30 mb-1 group-hover:text-accent-yellow/70 transition-colors"
                >add_photo_alternate</span
              >
              <span class="text-xs text-white/50 group-hover:text-white/80 transition-colors"
                >Upload Logo</span
              >
            </template>
          </div>
        </div>
      </div>

      <div class="glass-card rounded-2xl p-4 flex gap-4 items-center opacity-60">
        <span class="material-symbols-outlined text-accent-cyan text-3xl">info</span>
        <p class="text-xs text-white/70">
          This profile information will be displayed to players on the daily bonus and sequence
          tracker interfaces.
        </p>
      </div>
    </div>

    <!-- Save Button / Bottom Bar -->
    <div
      class="absolute bottom-5 left-0 right-0 p-6 z-50 bg-gradient-to-t from-brand-navy via-brand-navy/90 to-transparent"
    >
      <!-- Error Banner -->
      <div
        v-if="bonusStore.error"
        class="mb-3 px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold text-center"
      >
        {{ bonusStore.error }}
      </div>

      <!-- Sequence Save -->
      <button
        v-show="activeTab === 'sequence'"
        @click="saveChanges"
        :disabled="bonusStore.isSaving"
        class="w-full py-4 rounded-2xl font-bold text-lg uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
        :class="
          bonusStore.saveSuccess
            ? 'bg-accent-cyan text-brand-navy'
            : 'bg-accent-green hover:bg-green-400 text-brand-navy pulse-green'
        "
      >
        <template v-if="bonusStore.isSaving">
          <span class="material-symbols-outlined font-bold animate-spin">autorenew</span>
          Saving...
        </template>
        <template v-else-if="bonusStore.saveSuccess">
          <span class="material-symbols-outlined font-bold">done_all</span>
          Saved!
        </template>
        <template v-else>
          <span class="material-symbols-outlined font-bold">check_circle</span>
          Save Config
        </template>
      </button>

      <!-- Prizes Default: Add New -->
      <button
        v-show="activeTab === 'prizes' && !showAddPrizeForm"
        @click="showAddPrizeForm = true"
        class="w-full py-4 rounded-2xl bg-accent-pink hover:bg-pink-400 text-white font-bold text-lg uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(236,72,153,0.3)] transition-all active:scale-[0.98]"
      >
        <span class="material-symbols-outlined font-bold">add_box</span>
        Add Prize
      </button>

      <!-- Prizes Form: Submit -->
      <button
        v-show="activeTab === 'prizes' && showAddPrizeForm"
        @click="submitPrize"
        :disabled="!newPrize.name || isGeneratingImage"
        class="w-full py-4 rounded-2xl bg-gradient-to-r from-accent-pink to-accent-cyan text-white font-bold text-lg uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <template v-if="isGeneratingImage">
          <span class="material-symbols-outlined font-bold animate-spin">autorenew</span>
          Generating AI...
        </template>
        <template v-else>
          <span class="material-symbols-outlined font-bold">save</span>
          Confirm Prize
        </template>
      </button>

      <!-- Settings Save -->
      <button
        v-show="activeTab === 'settings'"
        @click="saveSettings"
        class="w-full py-4 rounded-2xl bg-accent-yellow hover:bg-yellow-400 text-brand-navy font-bold text-lg uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(234,179,8,0.3)] transition-all active:scale-[0.98]"
      >
        <span class="material-symbols-outlined font-bold">save</span>
        Save Profile
      </button>

      <div class="w-full flex justify-center pt-4 pb-1 pointer-events-none">
        <div class="w-32 h-1 bg-white/20 rounded-full"></div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { useBonusStore } from "@/stores/bonus.store";

const bonusStore = useBonusStore();

const currentTime = ref("9:41");

const activeTab = ref<"sequence" | "prizes" | "settings">("sequence");
const prizes = ref<
  Array<{
    id: number;
    name: string;
    description: string;
    value: number;
    quantity: number;
    imageUrl: string | null;
  }>
>([]);
const showAddPrizeForm = ref(false);
const isGeneratingImage = ref(false);
const newPrize = ref({
  name: "",
  description: "",
  value: 0,
  quantity: 1,
  imageFile: null as File | null,
  imageUrl: null as string | null,
});

const companySettings = ref({
  name: "Cash Flow Casino",
  slogan: "",
  logoFile: null as File | null,
  logoUrl: "https://gameui.cashflowcasino.com/logo.webp",
});

// Delegate to store
const days = computed(() => bonusStore.days);
const bonusType = computed({
  get: () => (bonusStore.rewardType === "cash" ? "credit" : "spins"),
  set: (val: string) => {
    bonusStore.rewardType = val === "credit" ? "cash" : "free_spins";
  },
});

// Load config from backend on mount
onMounted(async () => {
  const updateTime = () => {
    const now = new Date();
    currentTime.value = now.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: false,
    });
  };
  updateTime();
  setInterval(updateTime, 60000);

  await bonusStore.fetchConfig();
});

// Toggle logic
const toggleDay = (index: number) => {
  const day = bonusStore.days[index];
  if (day) day.active = !day.active;
};

// Prevent Min from overlapping Max and vice versa
const enforceLimits = (index: number, changedProperty: "min" | "max") => {
  const days = bonusStore.days;
  const day = days[index]!;
  void day;

  if (changedProperty === "min") {
    // Push Forward
    for (let i = index + 1; i < days.length; i++) {
      const curr = days[i]!;
      const prev = days[i - 1]!;
      if (curr.min <= prev.min) {
        curr.min = prev.min + curr.step;
      }
    }
    // Push Backward
    for (let i = index - 1; i >= 0; i--) {
      const curr = days[i]!;
      const next = days[i + 1]!;
      if (curr.min >= next.min) {
        curr.min = Math.max(0, next.min - curr.step);
      }
    }
  }

  if (changedProperty === "max") {
    // Push Forward
    for (let i = index + 1; i < days.length; i++) {
      const curr = days[i]!;
      const prev = days[i - 1]!;
      if (curr.max <= prev.max) {
        curr.max = prev.max + curr.step;
      }
    }
    // Push Backward
    for (let i = index - 1; i >= 0; i--) {
      const curr = days[i]!;
      const next = days[i + 1]!;
      if (curr.max >= next.max) {
        curr.max = Math.max(0, next.max - curr.step);
      }
    }
  }

  // Final normalization pass to guarantee sequence and intra-day (min <= max) rules
  for (let i = 0; i < days.length; i++) {
    const curr = days[i]!;

    // 1. Intra-day check
    if (curr.max < curr.min) {
      if (changedProperty === "min") {
        curr.max = curr.min;
      } else {
        curr.min = curr.max;
      }
    }

    // 2. Forward sequence verification
    if (i > 0) {
      const prev = days[i - 1]!;
      if (curr.min <= prev.min) {
        curr.min = prev.min + curr.step;
      }
      if (curr.max <= prev.max) {
        curr.max = prev.max + curr.step;
      }
      // Re-check intra-day after sequence push
      if (curr.max < curr.min) {
        curr.max = curr.min;
      }
    }
  }
};

const getPercentage = (value: number, maxLimit: number) => {
  return Math.min(100, Math.max(0, (value / maxLimit) * 100));
};

const formatValue = (value: number) => {
  if (bonusType.value === "credit") {
    return `$${value}`;
  }
  return `${value} FS`;
};

const saveChanges = async () => {
  await bonusStore.saveConfig();
};

// --- NEW PRIZE LOGIC ---
const handleFileUpload = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) {
    newPrize.value.imageFile = file;
    const reader = new FileReader();
    reader.onload = (e) => (newPrize.value.imageUrl = e.target?.result as string);
    reader.readAsDataURL(file);
  }
};

const resetPrizeForm = () => {
  newPrize.value = {
    name: "",
    description: "",
    value: 0,
    quantity: 1,
    imageFile: null,
    imageUrl: null,
  };
  showAddPrizeForm.value = false;
};

const submitPrize = async () => {
  if (!newPrize.value.name) return;

  if (!newPrize.value.imageUrl) {
    isGeneratingImage.value = true;
    try {
      const apiKey = "";
      const promptText = `A vibrant, high-quality, 3D casino game UI icon representing: ${newPrize.value.description || newPrize.value.name}. Isolated on a dark background.`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/imagen-4.0-generate-001:predict?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            instances: { prompt: promptText },
            parameters: { sampleCount: 1 },
          }),
        },
      );

      if (!response.ok) throw new Error("API Error");
      const result = (await response.json()) as {
        predictions?: Array<{ bytesBase64Encoded: string }>;
      };

      if (result.predictions && result.predictions[0]) {
        newPrize.value.imageUrl = `data:image/png;base64,${result.predictions[0]!.bytesBase64Encoded}`;
      } else {
        throw new Error("No image data returned");
      }
    } catch (error: unknown) {
      console.error("Image generation failed:", error);
      // Fallback to text avatar if AI fails
      newPrize.value.imageUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(newPrize.value.name)}&background=1e1b4b&color=fff&size=200`;
    } finally {
      isGeneratingImage.value = false;
    }
  }

  prizes.value.push({
    id: Date.now(),
    name: newPrize.value.name,
    description: newPrize.value.description,
    value: newPrize.value.value,
    quantity: newPrize.value.quantity,
    imageUrl: newPrize.value.imageUrl,
  });

  resetPrizeForm();
};

// --- SETTINGS LOGIC ---
const handleLogoUpload = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) {
    companySettings.value.logoFile = file;
    const reader = new FileReader();
    reader.onload = (e) => (companySettings.value.logoUrl = e.target?.result as string);
    reader.readAsDataURL(file);
  }
};

const saveSettings = () => {
  console.log("Saving Company Settings...", companySettings.value);

  const btn = document.querySelector("button.bg-accent-yellow");
  if (btn) {
    const originalText = btn.innerHTML;
    btn.innerHTML = '<span class="material-symbols-outlined font-bold">done_all</span> Saved!';
    setTimeout(() => {
      btn.innerHTML = originalText;
    }, 2000);
  }
};
</script>

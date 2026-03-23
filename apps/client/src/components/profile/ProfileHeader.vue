<script setup>
import { nextTick, watch } from "vue";

const props = defineProps({
  activeTab: String,
});

const emit = defineEmits(["update:activeTab"]);

// If using lucide-static or CDN in the main app
const refreshIcons = () => {
  if (window.lucide) {
    nextTick(() => window.lucide.createIcons());
  }
};

watch(() => props.activeTab, refreshIcons);
</script>

<template>
  <header class="pt-10 px-4 flex flex-col items-center">
    <!-- Centered Avatar with Frame -->
    <div class="relative w-52 h-52 mb-2">
      <div
        class="absolute inset-0 rounded-full border-2 border-dashed border-[#00F5FF]/30 frame-spin"
      ></div>
      <div class="absolute -inset-1 rounded-full border"></div>

      <div
        class="absolute inset-2 rounded-full border-2 border-[#00F5FF] p-1 bg-[#131722] shadow-[0_0_20px_rgba(0,245,255,0.2)] overflow-hidden"
      >
        <img
          src="https://gameui.cashflowcasino.com/public/avatars/avatar-12.webp"
          class="z-5 w-full h-full object-cover rounded-full grayscale hover:grayscale-0 transition-all duration-500"
          alt="Profile"
        />
      </div>

      <!-- Name Placard -->
      <div class="absolute -bottom-3 left-1/2 -translate-x-1/2 w-32">
        <div class="p-[1px] rounded-sm skew-x-[-12deg] shadow-lg">
          <div class="px-2 py-1 flex items-center justify-center">
            <transition name="fade-slide" mode="out-in">
              <span
                :key="activeTab"
                class="text-[10px] font-black uppercase italic tracking-tighter text-white whitespace-nowrap"
              >
                {{ activeTab === "recent" ? "Live Feed" : "Hall of Fame" }}
              </span>
            </transition>
          </div>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.frame-spin {
  animation: spin 10s linear infinite;
}
@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: all 0.2s ease;
}
.fade-slide-enter-from {
  opacity: 0;
  transform: translateY(-5px);
}
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(5px);
}
</style>

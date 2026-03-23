<script setup lang="ts">
import { ref } from "vue";
import FunrizeClubProgress from "@/components/vip/FunrizeClubProgress.vue";
import HowItWorks from "@/components/vip/HowItWorks.vue";
import StatusesAndLevels from "@/components/vip/StatusesAndLevels.vue";
import Footer from "@/components/vip/VipFooter.vue";
import { useModalsStore } from "@/stores/modal.store";

const target = ref<HTMLElement | null>(null);
const modalsStore = useModalsStore();

function clickClose() {
  if (target.value) {
    target.value.classList.add(`animate__animated`, "animate__bounceOut");
  }
  setTimeout(() => {
    modalsStore.close();
  }, 300);
}
</script>

<template>
  <div ref="target" class="rewards-modal-container animate__animated animate__fadeIn">
    <div class="rewards-modal-content flex flex-col justify-start overflow-hidden h-full">
      <div class="text-white font-poppins overflow-x-hidden flex flex-col m-auto w-full mt-[18px]">
        <div class="absolute right-1 top-2 flex cursor-pointer" @click="clickClose()">
          <img
            src="/images/common/close.webp"
            class="z-[999] w-10 h-10 relative right-[10px] top-0"
            alt="Close"
          />
        </div>
        <FunrizeClubProgress />
        <StatusesAndLevels />
        <HowItWorks />
        <Footer />
      </div>
    </div>
  </div>
</template>

<style scoped>
.rewards-modal-container {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 9999;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 2px;
}

.rewards-modal-content {
  width: 100%;
  max-width: 1400px;
  margin: 0 auto;
  padding: 30px;
  background-repeat: no-repeat;
  background-size: 100% 100%;
  border-image: url("/images/common/cell-2.webp") 20 20 20 20 fill / 20px 20px 20px 20px;
  z-index: 9999;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.7s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.glow {
  font-size: 30px;
  font-weight: 800;
  color: #fff;
  text-align: end;
  text-shadow:
    0px 0px 10px #fff,
    0 0 20px #c74dff,
    0 0 30px #720fc4;
}

.not-glow {
  font-size: 18px;
  font-weight: 900;
  color: #fff;
  text-align: center;
}
</style>

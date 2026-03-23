<template>
  <div
    class="login-view-container overflow-hidden p-2 flex flex-col items-start justify-start min-h-screen relative"
  >
    <Logo class="logo-main"></Logo>

    <div class="w-full max-w-sm mx-auto relative z-10 transition-all duration-500">
      <CashflowContainer :title="isSignUpMode ? 'SIGN UP' : 'LOGIN'">
        <!-- Modern Toggle Switch -->
        <div class="flex justify-center items-center gap-2 pb-2 mb-6 my-1">
          <span
            :class="[
              'text-sm my-4 font-black tracking-widest transition-all duration-300',
              !isSignUpMode ? 'text-white scale-110' : 'text-slate-400 opacity-70',
            ]"
            style="font-family: &quot;Onacona&quot;, sans-serif"
            >LOGIN</span
          >
          <button
            class="relative w-20 h-8 rounded-full bg-[#0a0212] border border-purple-500/30 shadow-[0_0_15px_rgba(168,85,247,0.2)] transition-all duration-300 hover:border-purple-400 group"
            @click="toggleMode"
          >
            <div
              :class="[
                'absolute top-0.5 w-8 min-w-8 h-7 rounded-full bg-linear-to-tr from-purple-500 to-blue-400 shadow-[0_0_10px_rgba(168,85,247,0.5)] transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] flex items-center justify-center',
                isSignUpMode ? 'left-11.5' : 'left-0.5',
              ]"
            >
              <div class="w-2 h-2 rounded-full bg-white/60 blur-[0.5px]"></div>
            </div>
          </button>
          <span
            :class="[
              'text-sm font-black tracking-widest transition-all duration-300',
              isSignUpMode ? 'text-white scale-110' : 'text-slate-400 opacity-70',
            ]"
            style="font-family: &quot;Onacona&quot;, sans-serif"
            >SIGNUP</span
          >
        </div>

        <div class="flip-card-perspective">
          <div ref="flipCardInner" class="flip-card__inner">
            <div class="flip-card__front">
              <LoginForm />
            </div>
            <div class="flip-card__back">
              <RegisterForm />
            </div>
          </div>
        </div>
      </CashflowContainer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { storeToRefs } from "pinia"; // Import storeToRefs
import { onMounted, onUnmounted, ref, watch } from "vue"; // Import necessary Vue 3 APIs
import { useAuthStore } from "@/stores/auth.store";
import LoginForm from "./LoginForm.vue";
import RegisterForm from "./RegisterForm.vue";

const authStore = useAuthStore();
const { isSignUpMode } = storeToRefs(authStore);

const flipCardInner = ref<HTMLElement | null>(null);

function toggleMode() {
  authStore.toggleSignUpMode();
}

watch(isSignUpMode, (newVal) => {
  if (flipCardInner.value) {
    flipCardInner.value.style.transform = newVal ? "rotateY(180deg)" : "rotateY(0deg)";
  }
});

onMounted(() => {
  authStore.setIsAppLoading(false);
  authStore.setSignUpMode(false);
});

onUnmounted(() => {
  authStore.setIsAppLoading(false);
});
</script>

<style scoped>
.login-view-container {
  width: 100%;
  height: 100vh;
  margin: 0;
  display: flex;
  flex-direction: column;
  justify-content: start;
  align-items: center;
  background-color: #021130;
  background-image: url("/images/starsbg.webp");
  background-size: 150% 150%;
  background-position: center;
  background-repeat: no-repeat;
  box-sizing: border-box;
}

.logo-main {
  width: 60%;
  max-width: 400px;
  height: auto;
  margin-bottom: 20px;
  z-index: 20;
}

/* Flip card styles */
.flip-card-perspective {
  perspective: 1000px;
  width: 100%;
  min-height: 260px;
}

.flip-card__inner {
  width: 100%;
  height: 100%;
  position: relative;
  transition: transform 0.8s cubic-bezier(0.4, 0, 0.2, 1);
  transform-style: preserve-3d;
}

.flip-card__front,
.flip-card__back {
  width: 100%;
  height: 100%;
  position: absolute;
  top: 0;
  left: 0;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  background: transparent;
  display: flex;
  flex-direction: column;
}

.flip-card__back {
  transform: rotateY(180deg);
}
</style>

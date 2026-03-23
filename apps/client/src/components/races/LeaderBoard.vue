<script setup lang="ts">
import type { UserWithRelations } from "@cashflow/core/db";
import { useMotion } from "@vueuse/motion";
import { onMounted, ref } from "vue";
import AuroraText from "@/components/common/AuroraText.vue";
import { useUserStore } from "@/stores/user.store";

defineProps<{
  isOpen: boolean;
  userWithRelations: UserWithRelations | null;
}>();

const emit = defineEmits<{
  close: [];
}>();

const userStore = useUserStore();
const closePressed = ref(false);
const list = ref<UserWithRelations[]>([]);
const target = ref<HTMLElement>();

function close() {
  closePressed.value = true;
  emit("close");
}

const { apply } = useMotion(target, {
  initial: {
    scale: 0.6,
    opacity: 1,
  },
  enter: {
    opacity: 1,
    scale: 1,
  },
});

const customEvent = async () => {
  await apply({
    scale: 1.2,
    transition: {
      type: "spring",
      stiffness: 200,
      damping: 10,
      mass: 0.4,
    },
  });
  await apply("enter");
};

customEvent();

const mounted = ref(false);

onMounted(async () => {
  const { success, data } = await userStore.fetchLeaderboard();
  if (success && data) {
    console.log(data);
    data.sort((a: any, b: any) => b.activeWallet.creditBalance - a.activeWallet.creditBalance);
    list.value = data;
  }
  mounted.value = true;
});
</script>

<template>
  <transition name="fade" mode="out-in">
    <div
      v-if="isOpen && mounted"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      @click.self="emit('close')"
    >
      <div
        class="flex flex-col items-center justify-start overflow-y-hidden max-w-md w-full mt-6 h-[90vh]"
        style="
          background-image: url(&quot;/images/leaderboard/600x900-popup.avif&quot;);
          background-repeat: no-repeat;
          overflow: hidden;
          background-size: 100% 100%;
          background-position-y: top;
        "
        @click.stop
      >
        <div
          v-if="list && list.length > 0 && mounted"
          class="w-100 flex flex-col items-start justify-start"
          style="max-width: 100%"
        >
          <div class="w-full flex justify-between items-center">
            <div class="flex-1"></div>
            <div class="mt-6 mb-2 text-4xl flex w-full justify-center items-center">
              <AuroraText> BETA BATTLE </AuroraText>
            </div>
            <div class="flex-1 flex justify-end">
              <button
                class="absolute top-12 right-0 p-2 rounded-full text-white transition-colors hover:bg-white/10 z-20"
                aria-label="Close leaderboard"
                @click="close()"
              >
                <img
                  :src="
                    closePressed ? '/images/common/close-pressed.webp' : '/images/common/close.webp'
                  "
                  style="width: 45px; height: 45px"
                />
              </button>
            </div>
          </div>
          <div class="w-full flex justify-center">
            <div
              v-if="list[2]"
              class="flex"
              :style="`background-image: url('/images/avatars/${list[2].avatar}'); background-repeat: no-repeat;
                background-size: 70% 48%;
                border-radius: 22px;
                background-position-x: 10px;
                background-position-y: 32px; `"
            >
              <img
                src="/images/leaderboard/leader2.avif"
                style="position: relative; height: 100px; top: 0px; bottom: 0px; left: 0px"
              />
            </div>
            <div
              v-if="list[1]"
              class="flex"
              style="transform: scale(1.3)"
              :style="`background-image: url('/images/avatars/${list[1].avatar}');
                background-repeat: no-repeat;
                background-size: 50% 45%;
                border-radius: 22px;
                clip: rect(1px, 10em, 3rem, 2ch);
                background-position-x: 20px;
                background-position-y: 30px; `"
            >
              <img src="/images/leaderboard/leader1.avif" style="height: 100px" />
            </div>
            <div
              v-if="list[3]"
              class="flex"
              style="transform: scale(1.3)"
              :style="`background-image: url('/images/avatars/${list[3].avatar}');
                background-repeat: no-repeat;
                background-size: 55% 40%;
                clip: rect(10em, 10em, 3rem, 2em);
                border-radius: 20% 20% 20% 20%;
                background-position-x: 10px;
                background-position-y: 32px; `"
            >
              <img
                src="/images/leaderboard/leader3.avif"
                style="
                  position: relative;
                  padding-top: 20px;
                  height: 100px;
                  bottom: 0px;
                  left: 0px;
                  transform: scale(0.9) translateY(-12px);
                "
              />
            </div>
          </div>
          <div class="scroll-wrapper relative">
            <div class="fade-overlay"></div>
            <div
              class="mt-0 flex pt-1 flex-col w-full px-8 scroll-container"
              style="height: 42vh; overflow-y: scroll; margin-inline: auto"
            >
              <div
                v-for="(user, i) of list"
                :key="user.id"
                class="product my-1 justify-start pl-2 pt-0 w-full align-baseline inline-block"
                :style="` background-image: url(${user.username !== userWithRelations?.username ? '/images/leaderboard/leaderrow.avif' : '/images/leaderboard/leaderbar-users.avif'});
                border-radius: 12px;background-repeat: no-repeat; 
                background-size: 100% 100%; background-position-y: center;background-position-x: start;`"
              >
                <div
                  class="align-middle inline-block flex-row justify-start gap-1 pr-1"
                  style="min-width: 90%; line-height: 1.5; text-align: middle"
                >
                  <div class="justify-start inline-block align-middle">
                    <div
                      style="
                        background-image: url(&quot;/images/leaderboard/leaderboard-flag.avif&quot;);
                        background-repeat: no-repeat;
                        background-size: cover;
                        height: 100%;
                        width: 30px;
                        padding: 6px;
                        font-family: bungeecolor;
                        font-size: 22px;
                        font-weight: 800;
                      "
                    >
                      {{ i }}
                    </div>
                    <div v-if="i < 3">
                      <img
                        src="/images/leaderboard/trophy1.avif"
                        style="width: 25px; height: 25px"
                        class="mt-2 min-h-[25px] min-w-[25px]"
                      />
                    </div>
                    <div v-else>
                      <div style="width: 5px; height: 25px" />
                    </div>
                    <div>
                      <img
                        :src="`/images/avatars/${user.avatar}`"
                        style="
                          width: 40px;
                          min-width: 40px;
                          min-height: 40px;
                          max-width: 40px;
                          max-height: 40px;
                        "
                        class="rounded-full m-1"
                      />
                    </div>
                  </div>

                  <div class="not-glow grow justify-start pt-2 align-baseline inline-block">
                    {{ user.username.substring(0, 12) }}
                  </div>
                  <div
                    class="flex-row w-full justify-end mr-1 ml-5 py-3 grow inline-block align-middle"
                  >
                    <img
                      src="/images/leaderboard/coinicon.avif"
                      style="width: 25px; height: 25px"
                      class="inline-block align-middle"
                    />
                    <div style="font-size: 22px" class="inline-block align-middle">
                      {{ (user.activeWallet.creditBalance * 100) / 100 }}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="flex m-auto w-full">
              <img
                src="/images/leaderboard/leaderboard-prizes.avif"
                style="margin: auto; margin-bottom: 18px; width: 90%"
                class="mt-0 py-0"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<style scoped>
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
  font-weight: 700;
  color: #fff;
  text-align: center;
  text-shadow:
    2px 2px 10px #c74dff,
    0 0 20px #c74dff,
    0 0 30px #720fc4;
}

.not-glow {
  font-size: 18px;
  font-weight: 900;
  color: #fff;
  text-align: center;
}

.scroll-wrapper {
  position: relative;
}

.fade-overlay {
  position: absolute;
  top: -2px;
  left: 0;
  right: 0;
  width: 85%;
  margin: auto;
  height: 20px;
  background: linear-gradient(
    to bottom,
    rgba(8, 11, 42, 1) 10%,
    rgba(8, 11, 42, 0.9) 10%,
    rgba(8, 11, 42, 0.7) 30%,
    rgba(8, 11, 42, 0.4) 50%,
    rgba(8, 11, 42, 0.2) 60%,
    transparent 100%
  );
  pointer-events: none;
  z-index: 10;
}

.scroll-container {
  position: relative;
}
</style>

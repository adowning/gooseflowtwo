<script setup lang="ts">
import { storeToRefs } from "pinia";
import { onMounted, ref } from "vue";
import { useAuthStore } from "@/stores/auth.store";
import { useModalsStore } from "@/stores/modal.store";
import { TournamentStatus, useTournamentStore } from "@/stores/tournament.store";
import HowItWorksModal from "./HowItWorksModal.vue";
import Leaderboard from "./LeaderBoard.vue";
import RacingTitansCard from "./RacingTitansCard.vue";
import SwipeCupCard from "./SwipeCupCard.vue";

const target = ref();
const modalsStore = useModalsStore();

async function close() {
  target.value?.classList.add(`animate__animated`, "animate__fadeOut");
  setTimeout(() => {
    modalsStore.setShow(null);
  }, 500);
}

const authStore = useAuthStore();
const { userWithRelations } = storeToRefs(authStore);

const tournamentStore = useTournamentStore();

const isLeaderboardModalOpen = ref(false);
const isHowItWorksModalOpen = ref(false);
const selectedTournamentForModal = ref();

onMounted(async () => {
  await tournamentStore.fetchTournaments({ status: TournamentStatus.ACTIVE });
  await tournamentStore.fetchTournaments({ status: TournamentStatus.pending });
  await tournamentStore.fetchTournaments({
    status: TournamentStatus.COMPLETED,
  });
});
</script>

<template>
  <div ref="target" class="shop-modal-container animate__animated animate__fadeIn">
    <div class="shop-modal-content flex flex-col items-center justify-start overflow-hidden">
      <div
        class="mt-3 flex w-full flex-col items-center justify-center"
        style="
          max-width: 480px;
          margin-top: 4px;
          margin-bottom: 0px;
          padding: 0px;
          background-color: transparent;
        "
      >
        <div class="pt-0 flex flex-row align-center justify-around w-full" style="font-size: 50px">
          <h3 class="text-3xl flex w-full sticky justify-center font-bold m-8 mb-12 h-16 pt-6">
            <AuroraText>Cashflow Races</AuroraText>
          </h3>
          <div class="absolute right-0 top-1 flex">
            <img
              src="/images/common/close.webp"
              style="z-index: 999; width: 40px; height: 40px; right: 0px; top: 0px"
              class="cursor-pointer"
              @click="close()"
            />
          </div>
        </div>

        <main class="p-1 pb-24 pt-0 overflow-y-auto h-[90vh] flex flex-col gap-3 items-center">
          <RacingTitansCard class="mb-8" />
          <SwipeCupCard class="mb-8" />
        </main>

        <Leaderboard
          :is-open="isLeaderboardModalOpen"
          :user-with-relations="userWithRelations as any"
          @close="isLeaderboardModalOpen = false"
        />

        <HowItWorksModal
          :is-open="isHowItWorksModalOpen"
          :tournament-name="selectedTournamentForModal?.name"
          @close="isHowItWorksModalOpen = false"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.shop-modal-container {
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

.shop-modal-content {
  width: 100%;
  max-width: 480px;
  height: 100%;
  margin: auto;
  padding: 0px;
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

.font-sans {
  font-family: "Inter", sans-serif;
}
</style>

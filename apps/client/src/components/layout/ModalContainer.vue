<script setup lang="ts">
import { storeToRefs } from "pinia";
import { computed, defineAsyncComponent } from "vue";
import { type ModalName, useModalsStore } from "@/stores/modal.store";

// Lazy-load modal components to reduce initial bundle size
const VipRewards = defineAsyncComponent(() => import("@/components/vip/VipRewards.vue"));
const FunRizeRaces = defineAsyncComponent(() => import("@/components/races/FunRizeRaces.vue"));
const ShopView = defineAsyncComponent(() => import("@/components/shop/ShopView.vue"));
const DailyWheel = defineAsyncComponent(() => import("@/components/home/DailyWheel.vue"));
const SettingsView = defineAsyncComponent(() => import("@/components/home/SettingsView.vue"));
const OutOfCoins = defineAsyncComponent(() => import("@/components/games/OutOfCoins.vue"));
const BetTooHigh = defineAsyncComponent(() => import("@/components/games/BetTooHigh.vue"));
const LoginBonusGames = defineAsyncComponent(
  () => import("@/components/bonus/LoginBonusGames.vue"),
);
// Reward modals
const DailyRewardsModal = defineAsyncComponent(
  () => import("@/components/rewards/DailyRewardsModal.vue"),
);
const InviteFriendsModal = defineAsyncComponent(
  () => import("@/components/rewards/InviteFriendsModal.vue"),
);
const DailyPlaybackModal = defineAsyncComponent(
  () => import("@/components/rewards/DailyPlaybackModal.vue"),
);
const VerifyPhoneModal = defineAsyncComponent(
  () => import("@/components/rewards/VerifyPhoneModal.vue"),
);
const LuckyReelsModal = defineAsyncComponent(
  () => import("@/components/rewards/LuckyReelsInfoModal.vue"),
);
const LuckyReelsInfoModal = defineAsyncComponent(
  () => import("@/components/rewards/LuckyReelsInfoModal.vue"),
);
const TeamRaceModal = defineAsyncComponent(() => import("@/components/races/SwipeCupCard.vue"));
const RewardsBottomSheet = defineAsyncComponent(
  () => import("@/components/rewards/RewardsBottomSheet.vue"),
);

const modalsStore = useModalsStore();
const { show } = storeToRefs(modalsStore);

/**
 * Map modal names to their component definitions.
 * When a modal is shown, we look up the component here.
 */
const modalComponents: Record<
  Exclude<ModalName, null>,
  ReturnType<typeof defineAsyncComponent> | null
> = {
  shop: ShopView,
  outOfCoins: OutOfCoins,
  betTooHigh: BetTooHigh,
  vip: VipRewards,
  wheel: DailyWheel,
  settings: SettingsView,
  leaderboard: FunRizeRaces,
  races: FunRizeRaces,
  battles: FunRizeRaces, // Battles uses same component as races
  auth: null, // Auth is handled separately (login page)
  deposit: null, // These are sub-modals of shop
  withdraw: null,
  cash: null,
  account: null,
  referral: null,
  bonus: LoginBonusGames,
  rewards: null,
  BlackjackRules: null,
  sessionExpired: null,
  // Reward modals
  dailyRewards: DailyRewardsModal,
  inviteFriends: InviteFriendsModal,
  dailyPlayback: DailyPlaybackModal,
  verifyPhone: VerifyPhoneModal,
  luckyReels: LuckyReelsModal,
  luckyReelsInfo: LuckyReelsInfoModal,
  teamRace: TeamRaceModal,
};

/**
 * The currently active modal component, or null if none.
 */
const currentModalComponent = computed(() => {
  if (!show.value) return null;
  return modalComponents[show.value as Exclude<ModalName, null>];
});

/**
 * Handle clicking on the overlay background to close modal.
 */
function handleOverlayClick() {
  modalsStore.close();
}
</script>

<template>
  <!-- Teleport modals to body for proper z-index stacking -->
  <Teleport to="body">
    <Transition name="modal-fade">
      <OverlayLayer
        v-if="show && currentModalComponent"
        z-index="z-[999]"
        @overlay-click="handleOverlayClick"
      >
        <component :is="currentModalComponent" />
      </OverlayLayer>
    </Transition>
  </Teleport>
  <!-- RewardsBottomSheet manages its own visibility via rewardsStore.isSheetOpen -->
  <RewardsBottomSheet />
</template>

<style scoped>
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.25s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>

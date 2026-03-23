import { defineStore } from "pinia";
import { ref } from "vue";

/**
 * All possible modal names that can be shown.
 * Add new modal names here as the union grows.
 */
export type ModalName =
  | "shop"
  | "wheel"
  | "leaderboard"
  | "rewards"
  | "vip"
  | "settings"
  | "auth"
  | "deposit"
  | "withdraw"
  | "cash"
  | "account"
  | "referral"
  | "bonus"
  | "races"
  | "battles"
  | "outOfCoins"
  | "betTooHigh"
  | "BlackjackRules"
  | "sessionExpired"
  | "dailyRewards"
  | "inviteFriends"
  | "dailyPlayback"
  | "verifyPhone"
  | "luckyReels"
  | "luckyReelsInfo"
  | "teamRace"
  | null;

/**
 * UI overlay state - migrated from appBar.store.ts
 */
export type OverlayScrimState = {
  show: boolean;
  opacity?: number;
};

export const useModalsStore = defineStore(
  "modals",
  () => {
    const show = ref<ModalName>(null);
    const data = ref<Record<string, unknown> | null>(null);
    const overlayScrimShow = ref<boolean>(false);

    /**
     * Open a modal by name, optionally passing data.
     */
    function open(name: Exclude<ModalName, null>, modalData?: Record<string, unknown>) {
      show.value = name;
      data.value = modalData ?? null;
    }

    /**
     * Close the currently open modal and clear data.
     */
    function close() {
      show.value = null;
      data.value = null;
    }

    function setShow(newShow: ModalName) {
      show.value = newShow;
    }

    function setData(newData: Record<string, unknown> | null) {
      data.value = newData;
    }

    function setOverlayScrimShow(show: boolean) {
      overlayScrimShow.value = show;
    }

    function toggleWheelVisible() {
      if (show.value === "wheel") {
        show.value = null;
      } else {
        show.value = "wheel";
      }
    }

    return {
      show,
      data,
      overlayScrimShow,
      open,
      close,
      setShow,
      setData,
      setOverlayScrimShow,
      toggleWheelVisible,
    };
  },
  {
    persist: false,
  },
);

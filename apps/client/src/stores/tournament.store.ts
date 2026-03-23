import { defineStore } from "pinia";
import { ref } from "vue";

export const TournamentStatus = {
  ACTIVE: "active",
  pending: "pending",
  COMPLETED: "completed",
} as const;
export type TournamentStatus = (typeof TournamentStatus)[keyof typeof TournamentStatus];

export const useTournamentStore = defineStore("tournament", () => {
  const isLoadingLeaderboard = ref(false);
  const tournaments = ref<any[]>([]);

  async function fetchTournaments(params?: { status: TournamentStatus }) {
    // TODO: Implement API call
    console.warn("fetchTournaments not implemented", params);
    return [];
  }

  function subscribeToTournamentUpdates() {
    // TODO: Implement socket subscription
    console.warn("subscribeToTournamentUpdates not implemented");
  }

  function subscribeToGeneralTournamentAnnouncements() {
    // TODO: Implement socket subscription
    console.warn("subscribeToGeneralTournamentAnnouncements not implemented");
  }

  return {
    isLoadingLeaderboard,
    tournaments,
    fetchTournaments,
    subscribeToTournamentUpdates,
    subscribeToGeneralTournamentAnnouncements,
  };
});

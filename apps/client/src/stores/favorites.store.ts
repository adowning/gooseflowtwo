import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { apiClient } from "@/libs/orpc";

export interface FavoriteGame {
  id: string;
  gameId: string;
  name: string;
  title: string;
  thumbnailUrl: string | null;
  developer: string | null;
  category: string | null;
  isActive: boolean;
  createdAt: Date;
}

export interface GameSummary {
  id: string;
  name: string;
  title: string;
  thumbnailUrl?: string | null;
  developer?: string | null;
  category?: string | null;
  isActive?: boolean;
}

export const useFavoritesStore = defineStore(
  "favorites",
  () => {
    const favorites = ref<FavoriteGame[]>([]);
    const isLoading = ref(false);
    const hasFetched = ref(false);

    const favoriteIds = computed(() => new Set(favorites.value.map((f) => f.gameId)));
    const hasFavorites = computed(() => favorites.value.length > 0);

    function isFavorite(gameId: string): boolean {
      return favoriteIds.value.has(gameId);
    }

    async function fetchFavorites(page = 1, perPage = 50) {
      isLoading.value = true;
      try {
        const response = await apiClient.favorites.listFavorites({ page, perPage });
        favorites.value = response.items.map((item) => ({
          id: item.id,
          gameId: item.gameId,
          name: item.gameName ?? "",
          title: item.gameTitle ?? "",
          thumbnailUrl: item.gameThumbnailUrl ?? null,
          developer: item.gameDeveloper ?? null,
          category: item.gameCategory ?? null,
          isActive: item.gameIsActive ?? true,
          createdAt: new Date(item.createdAt),
        }));
        hasFetched.value = true;
      } catch (error) {
        console.error("Failed to fetch favorites:", error);
        throw error;
      } finally {
        isLoading.value = false;
      }
    }

    async function addFavorite(game: GameSummary) {
      const tempFavorite: FavoriteGame = {
        id: `temp-${Date.now()}`,
        gameId: game.id,
        name: game.name,
        title: game.title,
        thumbnailUrl: game.thumbnailUrl ?? null,
        developer: game.developer ?? null,
        category: game.category ?? null,
        isActive: game.isActive ?? true,
        createdAt: new Date(),
      };

      // Optimistic update
      favorites.value.unshift(tempFavorite);

      try {
        await apiClient.favorites.addFavorite({ gameId: game.id });
      } catch (error) {
        // Rollback on error
        favorites.value = favorites.value.filter((f) => f.id !== tempFavorite.id);
        console.error("Failed to add favorite:", error);
        throw error;
      }
    }

    async function removeFavorite(gameId: string) {
      const removedIndex = favorites.value.findIndex((f) => f.gameId === gameId);
      if (removedIndex === -1) return;

      const removed = favorites.value.splice(removedIndex, 1)[0]!;

      try {
        await apiClient.favorites.removeFavorite({ gameId });
      } catch (error) {
        favorites.value.splice(removedIndex, 0, removed);
        console.error("Failed to remove favorite:", error);
        throw error;
      }
    }

    async function toggleFavorite(game: GameSummary) {
      if (isFavorite(game.id)) {
        await removeFavorite(game.id);
      } else {
        await addFavorite(game);
      }
    }

    return {
      favorites,
      isLoading,
      hasFetched,
      favoriteIds,
      hasFavorites,
      isFavorite,
      fetchFavorites,
      addFavorite,
      removeFavorite,
      toggleFavorite,
    };
  },
  {
    persist: {
      pick: ["favorites"],
    },
  },
);

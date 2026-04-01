import type { GameSessionWithRelations, GameSummary } from "@cashflow/core/db";
import { defineStore } from "pinia";
import { ref } from "vue";
import { apiClient } from "../libs/orpc";
import { useAuthStore } from "./auth.store";
import { useModalsStore } from "./modal.store";

type dialogType = "login" | "signup";

export interface BigWin {
  id: string;
  gameName: string;
  playerName?: string;
  creditsWon: number;
  createdAt: Date;
}

export const useGameStore = defineStore(
  "game",
  () => {
    const success = ref<boolean>(false);
    const gameSession = ref<GameSessionWithRelations | null>(null);
    const errMessage = ref<string>("");
    const isPlaying = ref<boolean>(false);
    const isGameLoading = ref<boolean>(false);
    const isGameLoaderReady = ref<boolean>(false);
    const isPortrait = ref<boolean>(true);
    const gameCategories = ref<Array<string>>([]);
    const bigWinSpins = ref<Array<BigWin>>([]);
    const gamedevelopers = ref<Array<string>>([]);

    const gameSearchList = ref<{
      items: GameSummary[];
      total: number;
    }>({
      items: [],
      total: 0,
    });

    const allGames = ref<GameSummary[]>([]);

    const enterGameItem = ref({
      method: "POST",
      parames: "",
      developer: "",
      reserve: "", // This will hold the session ID/token
      weburl: "",
    });

    const searchGameDialogShow = ref<boolean>(false);
    const mobileMenuShow = ref<boolean>(true);
    const searchTextList = ref<Array<string>>([]);
    const gameFilterText = ref<string>("");
    const language = ref<string>(localStorage.getItem("lang") || "en");
    const favoriteGameList = ref<Array<string>>([]);

    // Win animation state (game-specific UI)
    const lastWinAmount = ref<number>(0);
    const showingWinAnimation = ref<boolean>(false);

    // Bets state (migrated from general.store.ts)
    interface Bet {
      _id: string;
      method: string;
      users: { id: string } | null;
      updatedAt: string | Date;
      amount: number | { main: number; sideLeft: number; sideRight: number };
      payout: number;
      multiplier: number;
      user?: { id: string };
    }

    interface BetsState {
      all: Bet[];
      whale: Bet[];
      lucky: Bet[];
      my: Bet[];
    }

    const bets = ref<BetsState>({
      all: [],
      whale: [],
      lucky: [],
      my: [],
    });
    const betsLoading = ref<boolean>(false);

    // --- Setters ---
    function setSuccess(_success: boolean) {
      success.value = _success;
    }

    function setGameSession(_gameSession: GameSessionWithRelations | null) {
      gameSession.value = _gameSession;
    }

    function setIsPlaying(_isPlaying: boolean) {
      isPlaying.value = _isPlaying;
    }

    function setIsGameLoading(_isGameLoading: boolean) {
      isGameLoading.value = _isGameLoading;
    }

    function setIsPortrait(_isPortrait: boolean) {
      isPortrait.value = _isPortrait;
    }

    function setGameLoaderReady(_isReady: boolean) {
      isGameLoaderReady.value = _isReady;
    }

    function setErrorMessage(message: string) {
      errMessage.value = message;
    }

    function setGameCategories(_gameCategories: Array<string>) {
      gameCategories.value = _gameCategories;
    }

    function setGamedevelopers(_gamedevelopers: Array<string>) {
      gamedevelopers.value = _gamedevelopers;
    }

    function setGameSearchList(items: GameSummary[], total: number) {
      gameSearchList.value = { items, total };
    }

    function setGameEnterItem(reserve: string) {
      enterGameItem.value.reserve = reserve;
    }

    function setSearchGameDialogShow(_searchGameDialogShow: boolean) {
      searchGameDialogShow.value = _searchGameDialogShow;
    }

    function setSearchTextList(searchText: string) {
      if (!searchTextList.value.includes(searchText)) {
        searchTextList.value.push(searchText);
      }
    }

    function setAllGamesList(games: GameSummary[]) {
      allGames.value = games;
    }

    function removeSearchTextList(index: number) {
      searchTextList.value.splice(index, 1);
    }

    function removeAllSearchTextList() {
      searchTextList.value = [];
    }

    function setGameFilterText(_gameFilterText: string) {
      gameFilterText.value = _gameFilterText;
    }

    function setMobileMenuShow(_mobileMenuShow: boolean) {
      mobileMenuShow.value = _mobileMenuShow;
    }

    function setLanguage(lang: string) {
      language.value = lang;
      localStorage.setItem("lang", lang);
    }

    function setFavoriteGameList(_favoriteGameList: Array<string>) {
      favoriteGameList.value = _favoriteGameList;
    }

    function openDialog(_type: dialogType) {
      const modalsStore = useModalsStore();
      const authStore = useAuthStore();
      authStore.setAuthDialogVisible(true);
      modalsStore.setOverlayScrimShow(false);
    }

    function setGameBigWins(_bigWinSpins: BigWin[]) {
      bigWinSpins.value = _bigWinSpins;
    }

    /**
     * Triggers a win animation display.
     * Called by wsclient on WinToHold events.
     */
    function showWinAnimation(amount: number) {
      lastWinAmount.value = amount;
      showingWinAnimation.value = true;

      // Auto-hide after 3 seconds
      setTimeout(() => {
        showingWinAnimation.value = false;
      }, 3000);
    }

    /**
     * Hides the win animation manually.
     */
    function hideWinAnimation() {
      showingWinAnimation.value = false;
    }

    // --- Bets Actions (migrated from general.store.ts) ---
    function addBet(bet: Bet, type: "all" | "whale" | "lucky" | "my") {
      bets.value[type].unshift(bet);
      // Sort by updatedAt descending
      bets.value[type].sort(
        (a: Bet, b: Bet) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );
      // Keep only last 15
      if (bets.value[type].length > 15) {
        bets.value[type].pop();
      }
    }

    function removeLastBet(type: "all" | "whale" | "lucky" | "my") {
      bets.value[type].pop();
    }

    function setBetsLoading(loading: boolean) {
      betsLoading.value = loading;
    }

    function getBetsData(_data: unknown) {
      if (betsLoading.value) return;
      betsLoading.value = true;
      // TODO: Implement actual fetch
      betsLoading.value = false;
    }

    // --- Actions ---

    async function dispatchGameCategories() {
      try {
        const categories = await apiClient.games.categories();
        setGameCategories(categories.map((c: any) => c.category as string));
        setSuccess(true);
      } catch (error: any) {
        setErrorMessage(error.message || "Failed to fetch categories");
      }
    }

    async function dispatchGameDevelopers() {
      try {
        const developers = await apiClient.games.developers();
        setGamedevelopers(developers);
        setSuccess(true);
      } catch (error: any) {
        setErrorMessage(error.message || "Failed to fetch developers");
      }
    }

    async function dispatchGameSearch(query?: string, category?: string) {
      setSuccess(false);
      try {
        const response = await apiClient.games.list({
          query,
          category,
          perPage: 50,
        });
        setGameSearchList(response.items as unknown as GameSummary[], response.total);
        setSuccess(true);
      } catch (error: any) {
        setGameSearchList([], 0);
        setErrorMessage(error.message || "Search failed");
      }
    }

    async function dispatchGameLeave() {
      setSuccess(false);
      try {
        await apiClient.games.leave();
        setGameSession(null);
        setIsPlaying(false);
        setGameLoaderReady(false);

        const authStore = useAuthStore();
        await authStore.initializeAuth();

        setSuccess(true);
        setErrorMessage("");
      } catch (error: any) {
        setErrorMessage(error.message || "Failed to leave game");
      }
    }

    async function dispatchGameHistory() {
      setSuccess(false);
      try {
        const response = await apiClient.games.history({ perPage: 50 });
        setSuccess(true);
        return response.record;
      } catch (error: any) {
        setErrorMessage(error.message || "Failed to fetch history");
        return [];
      }
    }

    async function dispatchGetAllGames(page: number = 1, perPage: number = 75) {
      setSuccess(false);
      try {
        const response = await apiClient.games.list({ page, perPage });
        if (page === 1) {
          setAllGamesList(response.items as unknown as GameSummary[]);
        } else {
          setAllGamesList([...allGames.value, ...(response.items as unknown as GameSummary[])]);
        }
        setSuccess(true);
      } catch (error: any) {
        if (page === 1) setAllGamesList([]);
        setErrorMessage(error.message || "Failed to fetch games");
      }
    }

    async function dispatchGameBigWins() {
      setSuccess(false);
      try {
        const response = await apiClient.games.topWins({ limit: 20 });
        setGameBigWins(response as BigWin[]);
        setSuccess(true);
      } catch (error: any) {
        setErrorMessage(error.message || "Failed to fetch top wins");
      }
    }

    /**
     * Launches a game by getting the game URL from the backend
     * and entering the game session
     * @param gameName - The name of the game to launch
     * @param version - The game version (optional, matches server schema)
     * @returns Object containing gameUrl and session token
     */
    async function dispatchLaunchGame(
      gameName: string,
      developer: string,
      version: string | undefined,
    ) {
      setIsGameLoading(true);
      setSuccess(false);
      try {
        // Validate gameName is non-empty (matches server z.string().min(1))
        if (!gameName || gameName.trim().length === 0) {
          throw new Error("Game name is required and cannot be empty");
        }
        // const response = await apiClient..enter({

        let enterResponse: any;

        switch (developer) {
          case "nolimit":
            console.log("entering hacksaw game", gameName);
            enterResponse = await apiClient.providers.nolimit.enter({
              gameName,
              version,
            });
            break;
          case "skywind":
            console.log("entering skywind game", gameName);
            enterResponse = await apiClient.providers.skywind.enter({
              gameName,
              gameId: gameName,
            });
            break;
          case "cq9":
            console.log("entering cq9 game", gameName);
            enterResponse = await apiClient.providers.cq9.enter({
              gameName,
              gameId: gameName,
            });
            break;
          case "hacksaw":
            console.log("entering hacksaw game", gameName);
            enterResponse = await apiClient.providers.hacksaw.enter({
              gameName,
              gameId: gameName,
              version,
            });
            break;
          case "netgame":
            // gameUrl = `games/${gameName}/index.html?gameId=${gameName}&token=${enterResponse.token}`
            enterResponse = await apiClient.providers.netgame.enter({
              gameName,
            });
            break;
          case "pragmatic":
            // gameUrl = `games/${gameName}/index.html?gameId=${gameName}&token=${enterResponse.token}`
            enterResponse = await apiClient.providers.pragmatic.enter({
              gameName,
            });
            break;
          case "kickass":
            // gameUrl = `games/${gameName}/index.html?gameId=${gameName}&token=${enterResponse.token}`
            enterResponse = await apiClient.providers.kickass.enter({
              gameName,
              gameId: gameName,
            });
            break;
          case "relax":
          case "relaxg":
            enterResponse = await apiClient.providers.relax.enter({
              gameName,
            });
            break;
          case "redtiger":
          case "red_tiger":
            enterResponse = await apiClient.providers.redtiger.enter({
              gameName,
            });
            break;
          default:
            throw new Error(`Unsupported developer: ${developer}`);
        }

        if (!enterResponse) {
          throw new Error("Failed to receive response from game entry");
        }

        setGameSession(enterResponse.session as unknown as GameSessionWithRelations);
        setGameEnterItem(enterResponse.token);
        setIsPortrait(enterResponse.isPortrait !== undefined ? enterResponse.isPortrait : true);

        // Refresh user data to get updated balance/session state
        const authStore = useAuthStore();
        await authStore.initializeAuth();

        setSuccess(true);
        setErrorMessage("");
        setIsPlaying(true);
        setIsGameLoading(false);

        return {
          gameUrl: enterResponse.gameUrl,
          token: enterResponse.token,
          session: enterResponse.session,
          isPortrait: enterResponse.isPortrait || true,
          version,
        };
      } catch (error: any) {
        setIsGameLoading(false);
        setErrorMessage(error.message || "Failed to launch game");
        throw error;
      }
    }

    return {
      bigWinSpins,
      gameSession,
      success,
      errMessage,
      gameCategories,
      gamedevelopers,
      gameSearchList,
      enterGameItem,
      searchGameDialogShow,
      mobileMenuShow,
      searchTextList,
      gameFilterText,
      language,
      favoriteGameList,
      // Win animation state
      lastWinAmount,
      showingWinAnimation,
      setSuccess,
      isPlaying,
      isGameLoading,
      isGameLoaderReady,
      isPortrait,
      setIsPlaying,
      setIsGameLoading,
      setIsPortrait,
      setGameLoaderReady,
      setErrorMessage,
      setGameCategories,
      setGamedevelopers,
      setGameSearchList,
      setGameEnterItem,
      setSearchGameDialogShow,
      setSearchTextList,
      removeSearchTextList,
      removeAllSearchTextList,
      setGameFilterText,
      setMobileMenuShow,
      setLanguage,
      allGames,
      setFavoriteGameList,
      openDialog,
      setGameBigWins,
      // Win animation methods
      showWinAnimation,
      hideWinAnimation,
      // Bets state and methods
      bets,
      betsLoading,
      addBet,
      removeLastBet,
      setBetsLoading,
      getBetsData,
      dispatchGameCategories,
      dispatchGameDevelopers,
      dispatchGameSearch,
      // dispatchGameEnter,
      dispatchGameHistory,
      dispatchGameBigWins,
      dispatchGetAllGames,
      dispatchGameLeave,
      dispatchLaunchGame,
      handleWinToHold: (payload: { winAmount: number }) => {
        if (payload.winAmount > 0) {
          showWinAnimation(payload.winAmount);
        }
      },
    };
  },
  {
    persist: {
      storage: localStorage,
      key: "game-store",
      pick: ["bigWinSpins", "allGames"],
    },
  },
);

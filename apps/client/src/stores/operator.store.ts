import type { Product } from "@cashflow/core/db";
import type { EventPayloads } from "@cashflow/core/events";
import { defineStore } from "pinia";
import { ref, watch } from "vue";
import { useEventManager } from "@/composables/useEventManager";
import { apiClient as orpc } from "@/libs/orpc";
import { useAuthStore } from "@/stores/auth.store";

export interface Metric {
  label: string;
  value: string;
  trend: string;
  trendColor: string;
  cardClass: string;
  textClass: string;
}

export interface GameStat {
  name: string;
  value: number;
  colorClass: string;
}

export interface TrafficBar {
  height: string;
  highlight: boolean;
}

export interface RevenueFlowPoint {
  revenue: number;
  winnings: number;
  revenueHeight: string;
  winningsHeight: string;
}

export interface Activity {
  id: number;
  user: string;
  type: "withdrawal" | "deposit";
  desc: string;
  time: string;
  amount: string;
  img: string | null;
  initials: string | null;
}

export interface TransactionItem {
  id: number;
  user: string;
  type: "withdrawal" | "deposit";
  desc: string;
  time: string;
  amount: string;
  img: string | null;
  initials: string | null;
  status: string;
}

export interface WinItem {
  id: number;
  user: string;
  game: string;
  wager: string;
  win: string;
  time: string;
  img: string | null;
  initials: string | null;
  multiplier: string;
}

export interface FeedItem {
  id: number;
  type:
    | "jackpot"
    | "win"
    | "bet"
    | "big-win"
    | "user_online"
    | "user_offline"
    | "deposit"
    | "withdrawal"
    | "session_update";
  label?: string;
  user: string;
  avatar: string;
  time: string;
  amount: string;
  game: string;
  img?: string;
  initials?: string;
  icon: string;
  userId?: string;
}

export interface GameItem {
  name: string;
  active: number;
  icon: string;
  img: string;
  color: string;
  stroke: string;
  borderClass: string;
  chartData: number[];
  totalBet: string;
  payout: string;
  highlight: boolean;
}

export interface OverviewResponse {
  metrics: Metric[];
  gameStats: GameStat[];
  trafficData: TrafficBar[];
  revenueFlow: RevenueFlowPoint[];
  recentActivity: Activity[];
  feedItems: FeedItem[];
  gamesList: GameItem[];
  playerDirectory: Player[];
}

export interface Player {
  id: string;
  name: string;
  credits: string;
  img: string;
  statusColor: string;
  gameName?: string;
  status: string;
  lastActivity: string;
  lastActivityCalled?: string;
}

export interface PlayerDetail {
  id: string;
  displayName: string;
  username: string;
  email: string;
  avatar: string;
  status: string;
  vipLevel: number;
  xp: number;
  createdAt: string;
  creditBalance: number;
  totalFiatDeposited: number;
  totalCreditsBet: number;
  totalBonusGranted: number;
  totalCreditsWon: number;
  balance: {
    estimated: string;
    tokens: string;
    crystals: string;
  };
  wageringProgress: number;
  gameHistory: Array<{
    id: string;
    gameName: string;
    wager: string;
    payout: string;
    result: string;
    status: string;
    time: string;
  }>;
  transactions: Array<{
    id: string;
    type: "deposit" | "withdrawal";
    method: string;
    date: string;
    status: string;
    amount: string;
  }>;
  playerStats: Array<{
    label: string;
    value: string;
    icon: string;
    color: string;
    bg: string;
    border: string;
  }>;
  vipInfo: {
    rank: {
      name: string;
    };
    xpToNextLevel: number;
    progressPercent: number;
  };
}

export interface UIProduct extends Product {
  title: string;
  image: string;
  cost: number;
  bonusCredits: number;
  freeSpins: number;
  targeting: "all" | "new" | "existing";
  minDeposits: number;
  availability: "online" | "store" | "both";
  isActive: boolean;
  themeColor: "purple" | "green" | "pink";
}

const FEED_STORAGE_KEY = "operator-feed-items";
const MAX_PERSISTED_FEED_ITEMS = 20;
const MAX_FEED_ITEMS = 50;

function loadPersistedFeedItems(): FeedItem[] {
  try {
    const raw = localStorage.getItem(FEED_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FeedItem[];
      if (Array.isArray(parsed)) return parsed.slice(0, MAX_PERSISTED_FEED_ITEMS);
    }
  } catch {
    // Corrupted data — discard
  }
  return [];
}

function persistFeedItems(items: FeedItem[]): void {
  try {
    localStorage.setItem(
      FEED_STORAGE_KEY,
      JSON.stringify(items.slice(0, MAX_PERSISTED_FEED_ITEMS)),
    );
  } catch {
    // Storage full or unavailable — silently ignore
  }
}

function getInitials(name: string): string {
  if (!name) return "?";
  return name
    .split(/[ \-_.]/)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export const useOperatorStore = defineStore("operator", () => {
  const authStore = useAuthStore();
  const eventManager = useEventManager();

  const activeTab = ref<"games" | "history" | "players" | "products" | "analytics">("games");
  const selectedPlayer = ref<Player | null>(null);
  const selectedGame = ref<GameItem | null>(null);
  const currentTime = ref("9:41");
  const isLoading = ref(false);

  const metrics = ref<Metric[]>([]);
  const gameStats = ref<GameStat[]>([]);
  const trafficData = ref<TrafficBar[]>([]);
  const revenueFlow = ref<RevenueFlowPoint[]>([]);
  const recentActivity = ref<Activity[]>([]);
  const feedItems = ref<FeedItem[]>(loadPersistedFeedItems());
  const gamesList = ref<GameItem[]>([]);
  const playerDirectory = ref<Player[]>([]);
  const livePlayers = ref(0);
  const isDataFetched = ref(false);
  const products = ref<UIProduct[]>([]);
  const isProductsLoading = ref(false);
  const withdrawals = ref<TransactionItem[]>([]);
  const deposits = ref<TransactionItem[]>([]);
  const biggestWins = ref<WinItem[]>([]);
  const luckiestWins = ref<WinItem[]>([]);
  const playerDetail = ref<PlayerDetail | null>(null);
  const isPlayerDetailLoading = ref(false);

  // Persist feed items whenever they change
  watch(
    feedItems,
    (items) => {
      persistFeedItems(items);
    },
    { deep: true },
  );

  const tabs = ref<
    [
      { id: "games"; label: string; icon: string },
      { id: "history"; label: string; icon: string },
      { id: "players"; label: string; icon: string },
      { id: "products"; label: string; icon: string },
      { id: "analytics"; label: string; icon: string },
    ]
  >([
    { id: "games", label: "Games", icon: "casino" },
    { id: "history", label: "Live Feed", icon: "history" },
    { id: "players", label: "Players", icon: "group" },
    { id: "products", label: "Products", icon: "casino" },
    { id: "analytics", label: "Analytics", icon: "monitoring" },
  ]);

  function setActiveTab(tabId: "games" | "history" | "players" | "products" | "analytics") {
    activeTab.value = tabId;
    selectedPlayer.value = null;
    selectedGame.value = null;
  }

  function selectPlayer(player: Player) {
    selectedPlayer.value = player;
  }

  function clearSelectedPlayer() {
    selectedPlayer.value = null;
  }

  function selectGame(game: GameItem) {
    selectedGame.value = game;
  }

  function clearSelectedGame() {
    selectedGame.value = null;
  }

  function addFeedItem(item: Omit<FeedItem, "id">) {
    const newItem: FeedItem = {
      ...item,
      id: Date.now(),
    };
    feedItems.value = [newItem, ...feedItems.value].slice(0, MAX_FEED_ITEMS);
  }

  /**
   * Update a player's gameName in the directory when a session.update event fires.
   */
  function updatePlayerGame(userId: string, gameName: string, avatarUrl?: string) {
    const player = playerDirectory.value.find((p) => p.id === userId);
    if (player) {
      player.gameName = gameName;
      player.lastActivityCalled = new Date().toISOString();
      if (avatarUrl) player.img = avatarUrl;
    }
  }

  // ─── Event Listeners ─────────────────────────────────────────────────────

  function setupEventListeners() {
    if (!authStore.isAuthenticated) return;

    eventManager.on("operator:balance_updated", handleBalanceUpdate);
    eventManager.on("operator:deposit_completed", handleDepositCompleted);
    eventManager.on("operator:withdrawal_completed", handleWithdrawalCompleted);
    eventManager.on("operator:user_online", handleUserOnline);
    eventManager.on("operator:user_offline", handleUserOffline);
    eventManager.on("operator:session_update", handleSessionUpdate);
  }

  function cleanupEventListeners() {
    eventManager.off("operator:balance_updated", handleBalanceUpdate);
    eventManager.off("operator:deposit_completed", handleDepositCompleted);
    eventManager.off("operator:withdrawal_completed", handleWithdrawalCompleted);
    eventManager.off("operator:user_online", handleUserOnline);
    eventManager.off("operator:user_offline", handleUserOffline);
    eventManager.off("operator:session_update", handleSessionUpdate);
  }

  function handleBalanceUpdate(data: EventPayloads["operator:balance_updated"]) {
    const balanceData = data as unknown as {
      delta?: number;
      userId?: string;
      reason?: string;
    };
    if (balanceData.delta && balanceData.reason === "gameplay") {
      fetchData();
    }
  }

  function handleDepositCompleted(data: EventPayloads["operator:deposit_completed"]) {
    const depositData = data as unknown as {
      username?: string;
      avatar?: string;
      userId: string;
      amount?: number;
      amountCents?: number;
    };
    fetchData();
    if (depositData.userId && (depositData.amount || depositData.amountCents)) {
      const amount =
        depositData.amount || (depositData.amountCents ? depositData.amountCents / 100 : 0);
      addFeedItem({
        type: "deposit",
        user: depositData.username || "User",
        avatar: depositData.avatar || "",
        userId: depositData.userId,
        initials: getInitials(depositData.username || "U"),
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        amount: `$${amount.toFixed(0)}`,
        game: "Deposit",
        icon: "trending_up",
      });
    }
  }

  function handleWithdrawalCompleted(data: EventPayloads["operator:withdrawal_completed"]) {
    const withdrawalData = data as unknown as {
      username?: string;
      avatar?: string;
      userId: string;
      amount?: number;
      amountCents?: number;
    };
    fetchData();
    if (withdrawalData.userId && (withdrawalData.amount || withdrawalData.amountCents)) {
      const amount =
        withdrawalData.amount ||
        (withdrawalData.amountCents ? withdrawalData.amountCents / 100 : 0);
      addFeedItem({
        type: "withdrawal",
        user: withdrawalData.username || "User",
        avatar: withdrawalData.avatar || "",
        userId: withdrawalData.userId,
        initials: getInitials(withdrawalData.username || "U"),
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        amount: `$${amount.toFixed(0)}`,
        game: "Withdrawal",
        icon: "trending_up",
      });
    }
  }

  function handleUserOnline(data: EventPayloads["operator:user_online"]) {
    const onlineData = data as unknown as
      | {
          username: string;
          avatar: string;
          userId?: string;
          operatorId?: string;
        }
      | null
      | undefined;
    fetchData();
    if (onlineData?.userId) {
      addFeedItem({
        type: "user_online",
        user: onlineData.username,
        avatar: onlineData.avatar,
        userId: onlineData.userId,
        initials: getInitials(onlineData.username),
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        amount: "",
        game: "",
        icon: "trending_up",
      });
    }
  }

  function handleUserOffline(data: EventPayloads["operator:user_offline"]) {
    const offlineData = data as unknown as
      | {
          username: string;
          avatar: string;
          userId: string;
          operatorId?: string;
        }
      | null
      | undefined;
    fetchData();
    if (offlineData?.userId) {
      addFeedItem({
        type: "user_offline",
        user: offlineData.username || "User",
        avatar: offlineData.avatar || "",
        userId: offlineData.userId,
        initials: getInitials(offlineData.username || "U"),
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        amount: "",
        game: "",
        icon: "trending_up",
      });
    }
  }

  function handleSessionUpdate(data: EventPayloads["operator:session_update"]) {
    const sessionData = data as unknown as
      | {
          username: string;
          avatar?: string;
          avatarUrl?: string;
          userId: string;
          operatorId?: string;
          gameName?: string;
        }
      | null
      | undefined;

    if (sessionData?.userId) {
      updatePlayerGame(
        sessionData.userId,
        sessionData.gameName || "",
        sessionData.avatar || sessionData.avatarUrl,
      );

      addFeedItem({
        type: "session_update",
        user: sessionData.username,
        avatar: sessionData.avatar || sessionData.avatarUrl || "",
        userId: sessionData.userId,
        initials: getInitials(sessionData.username),
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        amount: "",
        game: sessionData.gameName || "",
        icon: "trending_up",
      });
    }
  }

  function updateTime() {
    const now = new Date();
    currentTime.value = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  async function fetchData() {
    isLoading.value = true;
    try {
      const data = (await orpc.operators.getOverview()) as unknown as OverviewResponse;

      metrics.value = data.metrics;
      gameStats.value = data.gameStats;
      trafficData.value = data.trafficData;
      revenueFlow.value = data.revenueFlow;
      recentActivity.value = data.recentActivity;

      console.log(
        "[OperatorStore] fetchData got feedItems:",
        data.feedItems.length,
        data.feedItems.map((i: FeedItem) => ({
          user: i.user,
          amount: i.amount,
          type: i.type,
        })),
      );
      // Only seed feedItems from API on the very first load (when empty).
      // Once the stream adds events or we have persisted items, don't clobber them.
      if (feedItems.value.length === 0 && data.feedItems.length > 0) {
        feedItems.value = data.feedItems;
      }

      gamesList.value = data.gamesList.map((g: GameItem) => ({
        name: g.name,
        active: g.active,
        icon: g.icon,
        img: g.img,
        color: g.color,
        stroke: g.stroke,
        borderClass: g.borderClass,
        chartData: g.chartData,
        totalBet: g.totalBet,
        payout: g.payout,
        highlight: g.highlight,
      }));
      playerDirectory.value = data.playerDirectory.sort((a, b) => {
        const aTime = a.lastActivityCalled ?? a.lastActivity ?? "";
        const bTime = b.lastActivityCalled ?? b.lastActivity ?? "";
        return bTime.localeCompare(aTime);
      });
      livePlayers.value = (data as unknown as { livePlayers: number }).livePlayers ?? 0;

      console.log(
        "[OperatorStore] After assignment, feedItems:",
        feedItems.value.length,
        "livePlayers:",
        livePlayers.value,
      );
    } catch (error) {
      console.error("Failed to fetch operator dashboard data:", error);
    } finally {
      isLoading.value = false;
      isDataFetched.value = true;
    }
  }

  async function fetchProductsByOperator(operatorId: string) {
    isProductsLoading.value = true;
    try {
      // Fetch all active products and filter by operatorId
      const response = await orpc.operators.getOperatorInfo();
      if (response?.products) {
        const packageImages = [
          "/images/shop/package0.png",
          "/images/shop/package1.png",
          "/images/shop/package2.png",
          "/images/shop/package3.png",
          "/images/shop/package4.png",
        ];

        products.value = (response.products as unknown as UIProduct[])
          .filter((product) => product.operatorId === operatorId)
          .map((product, index) => ({
            ...product,
            image:
              product.image ||
              packageImages[index % packageImages.length] ||
              "/images/shop/package0.png",
            cost: product.priceInCents / 100,
            bonusCredits: product.amountToReceiveInCredits,
            freeSpins: product.bonusSpins,
            isActive: product.isActive ?? true,
            themeColor:
              (product.themeColor as "purple" | "green" | "pink") ||
              (index % 3 === 0 ? "purple" : index % 3 === 1 ? "green" : "pink"),
            targeting: (product.targeting as "all" | "new" | "existing") || "all",
            availability: (product.availability as "online" | "store" | "both") || "both",
            minDeposits: product.minDeposits ?? 0,
          }));
      }
    } catch (error) {
      console.error("Failed to fetch products for operator:", error);
      products.value = [];
    } finally {
      isProductsLoading.value = false;
    }
  }

  async function saveProduct(_operatorId: string, productData: UIProduct) {
    try {
      // Transform UIProduct to database format
      const dbProductData = {
        id: productData.id,
        title: productData.title,
        priceInCents: Math.round(productData.cost * 100),
        amountToReceiveInCredits: productData.bonusCredits,
        bonusTotalInCredits: productData.bonusCredits,
        bonusSpins: productData.freeSpins,
        image: productData.image,
        targeting: productData.targeting,
        minDeposits: productData.minDeposits,
        availability: productData.availability,
        themeColor: productData.themeColor,
        isActive: productData.isActive,
        isFeatured: productData.isFeatured ?? false,
      };

      const saved = (await orpc.operators.upsertProduct(dbProductData)) as unknown as UIProduct;

      // Update local state
      if (productData.id) {
        // Update existing
        const index = products.value.findIndex((p) => p.id === productData.id);
        if (index !== -1) {
          products.value[index] = {
            ...saved,
            cost: saved.priceInCents / 100,
            bonusCredits: saved.amountToReceiveInCredits,
            freeSpins: saved.bonusSpins,
            targeting: saved.targeting as "all" | "new" | "existing",
            minDeposits: saved.minDeposits,
            availability: saved.availability as "online" | "store" | "both",
            themeColor: saved.themeColor as "purple" | "green" | "pink",
          };
        }
      } else {
        // Add new
        products.value.unshift({
          ...saved,
          cost: saved.priceInCents / 100,
          bonusCredits: saved.amountToReceiveInCredits,
          freeSpins: saved.bonusSpins,
          targeting: saved.targeting as "all" | "new" | "existing",
          minDeposits: saved.minDeposits,
          availability: saved.availability as "online" | "store" | "both",
          themeColor: saved.themeColor as "purple" | "green" | "pink",
        });
      }

      return saved;
    } catch (error) {
      console.error("Failed to save product:", error);
      throw error;
    }
  }

  async function fetchWithdrawals() {
    try {
      const data = (await orpc.operators.getWithdrawals()) as unknown as TransactionItem[];
      withdrawals.value = data;
    } catch (error) {
      console.error("Failed to fetch withdrawals:", error);
    }
  }

  async function fetchDeposits() {
    try {
      const data = (await orpc.operators.getDeposits()) as unknown as TransactionItem[];
      deposits.value = data;
    } catch (error) {
      console.error("Failed to fetch deposits:", error);
    }
  }

  async function fetchBiggestWins() {
    try {
      const data = (await orpc.operators.getBiggestWins()) as unknown as WinItem[];
      biggestWins.value = data;
    } catch (error) {
      console.error("Failed to fetch biggest wins:", error);
    }
  }

  async function fetchLuckiestWins() {
    try {
      const data = (await orpc.operators.getLuckiestWins()) as unknown as WinItem[];
      luckiestWins.value = data;
    } catch (error) {
      console.error("Failed to fetch luckiest wins:", error);
    }
  }

  async function fetchPlayerDetail(playerId: string) {
    isPlayerDetailLoading.value = true;
    try {
      const data = (await orpc.dashboard.getPlayerDetail({
        playerId,
      })) as unknown as PlayerDetail;
      playerDetail.value = data;
    } catch (error) {
      console.error("Failed to fetch player detail:", error);
    } finally {
      isPlayerDetailLoading.value = false;
    }
  }

  function clearPlayerDetail() {
    playerDetail.value = null;
  }

  return {
    activeTab,
    selectedPlayer,
    selectedGame,
    currentTime,
    metrics,
    gameStats,
    trafficData,
    revenueFlow,
    recentActivity,
    feedItems,
    gamesList,
    playerDirectory,
    livePlayers,
    tabs,
    isLoading,
    setActiveTab,
    selectPlayer,
    clearSelectedPlayer,
    selectGame,
    clearSelectedGame,
    addFeedItem,
    updatePlayerGame,
    updateTime,
    fetchData,
    isDataFetched,
    products,
    isProductsLoading,
    fetchProductsByOperator,
    saveProduct,
    withdrawals,
    deposits,
    biggestWins,
    luckiestWins,
    fetchWithdrawals,
    fetchDeposits,
    fetchBiggestWins,
    fetchLuckiestWins,
    playerDetail,
    isPlayerDetailLoading,
    fetchPlayerDetail,
    clearPlayerDetail,
    // Stream
    setupEventListeners,
    cleanupEventListeners,
    // Stream (now handled by stream.store.ts)
  };
});

import type { UserWithRelations } from "@cashflow/core/db";
import { defineStore } from "pinia";
import { computed, type Ref, ref } from "vue";
import { useEventManager } from "@/composables/useEventManager";

import { apiClient } from "@/libs/orpc";
import { useAuthStore } from "./auth.store";

// Mock client removed
// Mock consumeEventIterator removed
export interface OnlineUserSnapshot {
  id: string;
  username: string;
  avatar: string | null;
  operatorId: string;
}

type UserBasicUpdateResponse = Pick<UserWithRelations, "id" | "username" | "avatar">;
interface ApiError extends Error {
  code?: string | number;
  details?: any;
  [key: string]: any;
}

type UserAvatarUpdateResponse = Pick<UserWithRelations, "id" | "avatar">;

type ReferredUserSubset = Pick<UserWithRelations, "id" | "username" | "avatar" | "createdAt">;

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

interface PatchApiUserByIdData {
  body: {
    username?: string;
    displayName?: string;
    avatar?: string;
    email?: string;
    cashtag?: string;
    cashtagName?: string;
  };
}
export const useUserStore = defineStore("user", () => {
  const authStore = useAuthStore();
  const eventManager = useEventManager();

  // State
  const isProfileOpen = ref(false);
  const isLoading = ref(false);
  const error = ref<ApiError | null>(null) as Ref<ApiError | null>;
  const myReferrals = ref<ReferredUserSubset[] | null>(null);
  const leaderboard = ref<UserWithRelations[] | null>(null);
  const allUsers = ref<UserWithRelations[] | null>(null);

  // ==========================================
  // PRESENCE STATE (O(1) Map Pattern)
  // ==========================================
  const onlineUsers = ref<Map<string, OnlineUserSnapshot>>(new Map());
  const isHydratingPresence = ref(false);

  // Computeds strictly for UI rendering
  const onlineUsersList = computed(() => Array.from(onlineUsers.value.values()));
  const onlineCount = computed(() => onlineUsers.value.size);

  function initializeStreaming() {
    if (!authStore.isAuthenticated) {
      console.warn("Cannot initialize streaming: user not authenticated");
      return;
    }

    eventManager.on("user:update", (data: any) => {
      // Handle user update
      if (authStore.userWithRelations && data.id === authStore.userWithRelations.id) {
        authStore.setUser({ ...authStore.userWithRelations, ...data });
      }
    });
  }

  function stopStreaming() {
    eventManager.off("user:update");
  }

  // Actions
  function setProfileOpenState(isOpen: boolean): void {
    isProfileOpen.value = isOpen;
  }

  async function updateUser(
    payload: PatchApiUserByIdData,
  ): Promise<ApiResponse<UserBasicUpdateResponse>> {
    if (!authStore.userWithRelations?.id) {
      return {
        success: false,
        error: { name: "AuthError", message: "User not authenticated" },
      };
    }

    isLoading.value = true;
    error.value = null;

    try {
      const response = await apiClient.users.patch({
        id: authStore.userWithRelations.id,
        ...payload.body,
      });

      if (authStore.userWithRelations && response) {
        authStore.setUser({ ...authStore.userWithRelations, ...response });
      }

      return {
        success: true,
        data: response as unknown as UserBasicUpdateResponse,
      };
    } catch (e: any) {
      const err = normalizeError(e);
      error.value = err;
      return { success: false, error: err };
    } finally {
      isLoading.value = false;
    }
  }

  async function updateUserAvatar(payload: {
    avatarUrl: string;
  }): Promise<ApiResponse<UserAvatarUpdateResponse>> {
    if (!authStore.userWithRelations?.id) {
      return {
        success: false,
        error: { name: "AuthError", message: "User not authenticated" },
      };
    }

    isLoading.value = true;
    error.value = null;

    try {
      const response = await apiClient.users.patch({
        id: authStore.userWithRelations.id,
        avatar: payload.avatarUrl,
      });

      if (authStore.userWithRelations && response) {
        authStore.setUser({
          ...authStore.userWithRelations,
          avatar: (response as unknown as UserAvatarUpdateResponse).avatar,
        });
      }

      return {
        success: true,
        data: response as unknown as UserAvatarUpdateResponse,
      };
    } catch (e: any) {
      const err = normalizeError(e);
      error.value = err;
      return { success: false, error: err };
    } finally {
      isLoading.value = false;
    }
  }

  async function fetchMyReferrals(): Promise<{
    success: boolean;
    data?: ReferredUserSubset[] | null;
    error?: ApiError;
  }> {
    if (!authStore.isAuthenticated) {
      return {
        success: false,
        error: { name: "AuthError", message: "Not authenticated" },
      };
    }

    isLoading.value = true;
    error.value = null;

    try {
      const response = await apiClient.users.referrals.list({
        page: 1,
        perPage: 100, // Default or handle pagination
      });
      myReferrals.value = response.data as unknown as ReferredUserSubset[];
      return { success: true, data: myReferrals.value };
    } catch (e: any) {
      const err = normalizeError(e);
      error.value = err;
      return { success: false, error: err, data: null };
    } finally {
      isLoading.value = false;
    }
  }

  async function fetchLeaderboard(
    _page: number = 1,
    _limit: number = 10,
  ): Promise<{
    success: boolean;
    data?: UserWithRelations[] | null;
    error?: ApiError;
  }> {
    if (!authStore.isAuthenticated) {
      return {
        success: false,
        error: { name: "AuthError", message: "Not authenticated" },
      };
    }

    isLoading.value = true;
    error.value = null;

    try {
      // Use listUsers sorted by total credits bet as leaderboard
      const response = await apiClient.users.listUsers({
        page: _page,
        perPage: _limit,
        sortKey: "wallet.totalCreditsBet",
        sortDirection: "desc",
      });
      leaderboard.value = response.data as unknown as UserWithRelations[];
      return { success: true, data: leaderboard.value };
    } catch (e: any) {
      const err = normalizeError(e);
      error.value = err;
      return { success: false, error: err, data: null };
    } finally {
      isLoading.value = false;
    }
  }

  async function fetchAllUsers(params?: {
    page?: number;
    limit?: number;
    search?: string;
    orderBy?: "username" | "createdAt" | "totalXpFromOperator";
    orderDirection?: "asc" | "desc";
  }): Promise<{
    success: boolean;
    data?: UserWithRelations[] | null;
    error?: ApiError;
  }> {
    if (!authStore.isAuthenticated) {
      return {
        success: false,
        error: { name: "AuthError", message: "Not authenticated" },
      };
    }

    isLoading.value = true;
    error.value = null;

    try {
      const response = await apiClient.users.listUsers({
        page: params?.page || 1,
        perPage: params?.limit || 50,
        // Map orderBy if necessary, or pass through if 'users.listUsers' supports it
        // The router supports sortKey: "vipLevel" | "createdAt" | "wallet.creditBalance" etc.
        // We might need to map 'username' to 'id' or default.
        sortKey: params?.orderBy === "createdAt" ? "createdAt" : undefined,
        sortDirection: params?.orderDirection,
      });

      allUsers.value = response.data as unknown as UserWithRelations[];

      return { success: true, data: allUsers.value };
    } catch (e: any) {
      const err = normalizeError(e);
      error.value = err;
      return { success: false, error: err, data: null };
    } finally {
      isLoading.value = false;
    }
  }

  function clearActionError(errorType?: string): void {
    if (!error.value) return;

    // Clear the specific error property or all errors if no type is provided
    if (errorType && errorType in error.value) {
      // Create a new object to maintain type safety
      error.value = { ...error.value, [errorType]: undefined };
    } else {
      error.value = null;
    }
  }

  function normalizeError(e: unknown): ApiError {
    if (e instanceof Error) {
      const errorObj: ApiError = {
        name: e.name,
        message: e.message,
        ...("code" in e && { code: (e as Error & { code?: string | number }).code }),
        ...("details" in e && { details: (e as Error & { details?: unknown }).details }),
      };
      return errorObj;
    }
    return {
      name: "UnknownError",
      message: typeof e === "string" ? e : "An unknown error occurred",
    };
  }

  async function dispatchUserCashtag(
    cashtag: string,
  ): Promise<ApiResponse<UserBasicUpdateResponse>> {
    return updateUser({ body: { cashtag } });
  }

  async function dispatchUserCashtagName(
    cashtagName: string,
  ): Promise<ApiResponse<UserBasicUpdateResponse>> {
    return updateUser({ body: { cashtagName } });
  }
  // ==========================================
  // PRESENCE ACTIONS
  // ==========================================
  async function initializePresence() {
    if (isHydratingPresence.value) return;
    isHydratingPresence.value = true;

    try {
      const snapshot = await apiClient.users.getOnline();

      const currentMap = onlineUsers.value;
      snapshot.forEach((user) => currentMap.set(user.id, user));

      onlineUsers.value = new Map(currentMap);
    } catch (error) {
      console.error("[Presence] Failed to fetch snapshot:", error);
    } finally {
      isHydratingPresence.value = false;
    }
  }

  function handleUserOnline(user: OnlineUserSnapshot) {
    const newMap = new Map(onlineUsers.value);
    newMap.set(user.id, user);
    onlineUsers.value = newMap;
  }

  function handleUserOffline(userId: string) {
    if (!onlineUsers.value.has(userId)) return;
    const newMap = new Map(onlineUsers.value);
    newMap.delete(userId);
    onlineUsers.value = newMap;
  }
  // Expose state and actions
  return {
    // State
    isProfileOpen,
    isLoading: computed(() => isLoading.value),
    error: computed(() => error.value),
    myReferrals: computed(() => myReferrals.value),
    leaderboard: computed(() => leaderboard.value),
    allUsers: computed(() => allUsers.value),
    // Actions
    updateUser,
    updateUserAvatar,
    fetchMyReferrals,
    fetchLeaderboard,
    fetchAllUsers,
    dispatchUserCashtag,
    dispatchUserCashtagName,
    clearActionError,
    setProfileOpenState,
    initializeStreaming,
    stopStreaming,
    // Export Presence
    onlineUsers,
    onlineUsersList,
    onlineCount,
    initializePresence,
    handleUserOnline,
    handleUserOffline,
  };
});

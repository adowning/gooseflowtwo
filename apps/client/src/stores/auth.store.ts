import type {
  Operator,
  OperatorWithProducts,
  User,
  UserWithRelations,
  VipInfo,
  Wallet,
} from "@cashflow/core/db";
import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { authClient } from "@/libs/auth";
import { apiClient } from "@/libs/orpc";
import { useNotificationStore } from "./notification.store";
import { useTransactionStore } from "./transaction.store";
import { useVipStore } from "./vip.store";

// Constants
const DEFAULT_AVATAR_FALLBACK = "avatar-7.webp";

// Types
export type AuthErrorState = {
  message: string;
  error?: string | null;
  code?: number | string;
  details?: unknown;
};

export interface AuthCredentials {
  username: string;
  password: string;
  operatorId: string;
}

export interface HydrationData {
  user: User & { activeWallet?: Wallet };
  operator?: Partial<Operator>;
  vipInfo?: Partial<VipInfo> | null;
  session?: {
    token?: string;
  };
}

export const useAuthStore = defineStore(
  "auth",
  () => {
    // --- Dependencies ---
    const notificationStore = useNotificationStore();
    const transactionStore = useTransactionStore();
    const vipStore = useVipStore();

    // --- State ---
    const accessToken = ref<string | null>(null);
    const userWithRelations = ref<UserWithRelations | null>(null);
    const isLoading = ref<boolean>(false);
    const authError = ref<AuthErrorState | null>(null);
    const isInitialized = ref<boolean>(false);
    const authDialogVisible = ref<boolean>(false);

    // UI State (migrated from appBar.store.ts)
    const isSignUpMode = ref<boolean>(false);
    const isAppLoading = ref<boolean>(false);

    // Time sync state (migrated from general.store.ts)
    const timeDiff = ref<number | null>(null);

    function setTimeDiff(diff: number | null) {
      timeDiff.value = diff;
    }

    // --- Getters ---
    const isAuthenticated = computed(() => !!accessToken.value && !!userWithRelations.value);

    const userAvatar = computed(() => {
      const avatar = userWithRelations.value?.avatar;
      // Handle special case for zero-padded avatar names if legacy format exists
      if (avatar && avatar.length > 8 && avatar.charAt(7) === "0") {
        return avatar.slice(0, 7) + avatar.slice(8);
      }
      return avatar || DEFAULT_AVATAR_FALLBACK;
    });

    // --- Actions ---

    function resetState() {
      accessToken.value = null;
      userWithRelations.value = null;
      authError.value = null;
      // We do not automatically disconnect websocket here to avoid
      // aggressive disconnects on minor state invalidations,
      // but explicit logout handles it.
    }

    /**
     * Parsing error helper
     */
    function parseError(error: unknown, prefix: string): AuthErrorState {
      const defaultError = {
        message: `${prefix}: An unexpected error occurred`,
        error: "UNKNOWN_ERROR",
        code: "UNKNOWN",
      };

      if (!error) return defaultError;

      // Better Auth error format
      if (typeof error === "object" && "error" in error) {
        const authErr = error as {
          error?: { message?: string; code?: string; status?: number };
        };
        if (authErr.error) {
          return {
            message: `${prefix}: ${authErr.error.message || "Authentication failed"}`,
            error: authErr.error.code || "AUTH_ERROR",
            code: authErr.error.status ? String(authErr.error.status) : "UNKNOWN",
          };
        }
      }

      // API/Zodios error format
      if (typeof error === "object" && "response" in error) {
        const apiErr = error as {
          response?: { status: number; data: any };
          message?: string;
        };
        const data = apiErr.response?.data || {};
        return {
          message: `${prefix}: ${data.message || data.error || apiErr.message || "Unknown API error"}`,
          error: data.error || "API_ERROR",
          code: apiErr.response?.status ? String(apiErr.response.status) : "UNKNOWN",
          details: data.details,
        };
      }

      if (error instanceof Error) {
        return {
          message: `${prefix}: ${error.message}`,
          error: error.name,
          code: "ERROR",
        };
      }

      return defaultError;
    }

    /**
     * Unifies data hydration from session results
     */
    function hydrateSession(data: HydrationData): boolean {
      try {
        const user = data.user;
        const wallet = data.user.activeWallet;
        const operator = data.operator;
        const vipInfo = data.vipInfo;

        // Update token if present in session
        if (data.session?.token) {
          accessToken.value = data.session.token;
        }

        if (user && wallet && operator) {
          userWithRelations.value = { ...user, activeWallet: wallet } as UserWithRelations;
          transactionStore.setOperatorData(operator as OperatorWithProducts);
          transactionStore.setWalletData(wallet);
          if (vipInfo) vipStore.setVipInfo(vipInfo as VipInfo);
          isInitialized.value = true;
          console.log("Hydration successful isInitialized:", isInitialized.value);
          return true;
        }

        console.error("Hydration failed: Missing critical user data", {
          user: !!user,
          wallet: !!wallet,
          operator: !!operator,
        });
        resetState();
        return false;
      } catch (e) {
        console.error("Hydration error:", e);
        resetState();
        return false;
      }
    }

    /**
     * Core initialization logic
     * Checks existing session or restores from local storage
     */
    async function initializeAuth() {
      if (isInitialized.value) return;

      isLoading.value = true;
      console.log("Auth: Initializing...");

      try {
        // If no token in state, check session from server
        // This validates the token if we have one in cookie/localStorage (handled by authClient)
        const sessionResult = await authClient.getSession();

        if (sessionResult.data?.session && sessionResult.data?.user) {
          const success = hydrateSession(sessionResult.data);
          if (success) {
            console.log("Auth: Session restored successfully");
            // Fetch fresh user data to get roles (Better Auth session doesn't include them)
            refreshUserData();
          }
        } else {
          console.log("Auth: No active session found");
          resetState();
        }
      } catch (error) {
        console.warn("Auth: Initialization check failed", error);
        resetState();
      } finally {
        isLoading.value = false;
        isInitialized.value = true;
      }
    }

    async function signInWithPassword(creds: AuthCredentials): Promise<boolean> {
      isLoading.value = true;
      authError.value = null;

      try {
        // 1. Sign in
        const { data, error } = await authClient.signIn.username({
          username: creds.username,
          password: creds.password,
        });

        if (error) throw new Error(error.message || "Sign in failed");
        if (!data?.token) throw new Error("No token returned from sign in");

        // 2. Fetch full session data (needed for custom fields like operator/wallet that might not be in signIn response)
        const sessionResult = await authClient.getSession();

        if (!sessionResult.data) {
          throw new Error("Failed to retrieve session details after sign in");
        }

        // 3. Hydrate
        const success = hydrateSession(sessionResult.data);
        if (success) {
          // WebSocket connection is handled by App.vue
          return true;
        }
        return false;
      } catch (error) {
        authError.value = parseError(error, "Sign in failed");
        notificationStore.addNotification("error", authError.value.message);
        resetState();
        return false;
      } finally {
        isLoading.value = false;
      }
    }

    async function signUpNewUser(creds: AuthCredentials): Promise<boolean> {
      isLoading.value = true;
      authError.value = null;

      try {
        const email = `${creds.username}@cashflowcasino.com`;

        // 1. Sign up
        const { data, error } = await authClient.signUp.email({
          email,
          password: creds.password,
          name: creds.username,
          username: creds.username,
          image: DEFAULT_AVATAR_FALLBACK,
          // activeOperatorId is handled server-side or via separate API call
        });

        if (error) throw new Error(error.message || "Sign up failed");
        if (!data?.token) throw new Error("No token returned from sign up");

        // 2. Fetch full session
        const sessionResult = await authClient.getSession();
        if (!sessionResult.data) {
          throw new Error("Failed to retrieve session details after sign up");
        }

        // 3. Hydrate
        const success = hydrateSession(sessionResult.data);
        if (success) {
          // WebSocket connection is handled by App.vue
          return true;
        }
        return false;
      } catch (error) {
        authError.value = parseError(error, "Sign up failed");
        notificationStore.addNotification("error", authError.value.message);
        resetState();
        return false;
      } finally {
        isLoading.value = false;
      }
    }

    async function logout() {
      isLoading.value = true;
      try {
        await authClient.signOut();
      } catch (error) {
        console.warn("Logout warning:", error);
      } finally {
        resetState();
        isLoading.value = false;
      }
    }

    // --- Simple State Mutators ---
    function setUser(user: User) {
      userWithRelations.value = user as UserWithRelations;
    }

    function updateUser<K extends keyof UserWithRelations>(field: K, value: UserWithRelations[K]) {
      if (userWithRelations.value) {
        userWithRelations.value[field] = value;
      }
    }

    /**
     * Fetches fresh user data from the server.
     * Call this on app initialization to ensure we have latest user fields (phoneVerified, etc).
     */
    async function refreshUserData(): Promise<boolean> {
      if (!isAuthenticated.value) return false;

      try {
        const response = await apiClient.users.getMe({});
        if (response?.user) {
          userWithRelations.value = response.user as UserWithRelations;
          return true;
        }
      } catch (error) {
        console.error("Failed to refresh user data:", error);
      }
      return false;
    }

    // --- UI State Actions (migrated from appBar.store.ts) ---
    function toggleSignUpMode() {
      isSignUpMode.value = !isSignUpMode.value;
    }

    function setSignUpMode(mode: boolean) {
      isSignUpMode.value = mode;
    }

    function setIsAppLoading(loading: boolean) {
      isAppLoading.value = loading;
    }

    return {
      // State
      accessToken,
      userWithRelations,
      isLoading,
      authError,
      initialAuthCheckComplete: isInitialized,
      authDialogVisible,
      isSignUpMode,
      isAppLoading,
      timeDiff,

      // Getters
      isAuthenticated,
      userAvatar,

      // Actions
      initializeAuth,
      signInWithPassword,
      signUpNewUser,
      logout,

      // Setters/Utilities
      setUser,
      updateUser,
      refreshUserData,
      setAuthDialogVisible: (visible: boolean) => {
        authDialogVisible.value = visible;
      },
      clearAuthError: () => {
        authError.value = null;
      },
      toggleSignUpMode,
      setSignUpMode,
      setIsAppLoading,
      setTimeDiff,
    };
  },
  {
    persist: {
      storage: localStorage,
      key: "auth-store",
      pick: ["accessToken"],
    },
  },
);

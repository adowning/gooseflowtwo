import type { AppRouterClient } from "@cashflow/api";
import { createORPCClient, onError } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";

/**
 * Module-level token store for synchronous access.
 * This is needed because Pinia's persist plugin writes to localStorage asynchronously,
 * which causes a race condition when making API calls immediately after login.
 */
let currentAccessToken: string | null = null;

/**
 * Sets the access token for immediate use in API requests.
 * Call this immediately after receiving a token from login/signup.
 */
export function setAccessToken(token: string | null): void {
  currentAccessToken = token;
}

/**
 * Clears the access token. Call this on logout.
 */
export function clearAccessToken(): void {
  currentAccessToken = null;
}

/**
 * Retrieves the access token, checking the module-level store first,
 * then falling back to the persisted auth store in localStorage.
 */
function getAccessToken(): string | null {
  // Check module-level token first (for immediate post-login use)
  if (currentAccessToken) {
    return currentAccessToken;
  }

  // Fall back to localStorage for page refreshes/initial loads
  try {
    const authStoreRaw = localStorage.getItem("auth-store");
    if (!authStoreRaw) return null;

    const authStore = JSON.parse(authStoreRaw);
    return authStore?.accessToken ?? null;
  } catch {
    return null;
  }
}
// GlobalAnimationsPlugin.install(app)

const rpcLink = new RPCLink({
  url: `${window.location.origin}/rpc`,
  // url: `https//api.cashflowcasino.com/rpc`,
  headers: () => {
    const token = getAccessToken();
    if (token) {
      return { authorization: `Bearer ${token}` };
    }
    return {};
  },
  // fetch: <-- provide fetch polyfill fetch if needed
  interceptors: [
    onError((error: any) => {
      console.error(error);
    }),
  ],
});

// Create a client for your router
export const apiClient: AppRouterClient = createORPCClient(rpcLink);

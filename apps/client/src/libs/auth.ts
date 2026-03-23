import type { Auth } from "@cashflow/core/auth";
import { customSessionClient, usernameClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/vue";

/**
 * Better Auth client instance configured with:
 * - username plugin: Enables username-based authentication
 * - bearer token support: Automatically handled by Better Auth
 */
export const authClient = createAuthClient({
  baseURL: window.location.origin,
  // baseURL: 'http://localhost:3000',

  // baseURL: 'https://api.cashflowcasino.com',
  plugins: [usernameClient(), customSessionClient<Auth>()],
  fetchOptions: {
    onSuccess: (ctx) => {
      const authToken = ctx.response.headers.get("set-auth-token");

      if (authToken) {
        localStorage.setItem("access_token", authToken);
      }
    },
  },
});

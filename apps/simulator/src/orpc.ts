import type { AppRouterClient } from "@cashflow/api";
import { createORPCClient, onError } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { logger } from "@cashflow/api";

/**
 * Per-user token store for multi-actor simulation.
 * Each userId gets its own token, avoiding the race condition
 * where concurrent actors overwrite each other's auth.
 */
const tokenMap = new Map<string, string>();

/**
 * Sets the access token for a specific user.
 * Call this immediately after receiving a token from login/signup.
 */
export function setAccessToken(userId: string, token: string): void {
  tokenMap.set(userId, token);
}

/**
 * Clears the access token for a specific user. Call this on logout.
 */
export function clearAccessToken(userId: string): void {
  tokenMap.delete(userId);
}

/**
 * Retrieves the access token for a specific user.
 */
export function getAccessToken(userId: string): string | undefined {
  return tokenMap.get(userId);
}

/**
 * Creates a per-user oRPC client that looks up the token dynamically.
 * Each actor gets its own client instance with its own userId closure.
 */
export function createApiClient(userId: string): AppRouterClient {
  const rpcLink = new RPCLink({
    url: `http://localhost:3000/rpc`,
    headers: () => {
      const token = tokenMap.get(userId);
      if (token) {
        return { authorization: `Bearer ${token}` };
      }
      return {};
    },
    interceptors: [
      onError((error: any) => {
        logger.error(`${error}`);
      }),
    ],
  });

  return createORPCClient(rpcLink);
}

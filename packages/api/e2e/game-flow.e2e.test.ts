/**
 * E2E Test: Complete Game Flow
 *
 * Tests the full player journey:
 * 1. Register a new player via Better Auth
 * 2. Login and obtain session (cookies for HTTP, token for WebSocket)
 * 3. Call /rpc/games/enter with cookie auth
 * 4. Extract x-game-session-id from response headers
 * 5. Connect to WebSocket with token in query params
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { GameSessionWithGame } from "@cashflow/core";

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const API_URL = process.env.E2E_API_URL || "http://localhost:4000";
const TEST_GAME_NAME = "SpaceCatKA";
const TEST_USER_EMAIL = `test-${Date.now()}@e2e.test`;
const TEST_USER_PASSWORD = "TestPassword123!";
const TEST_USER_NAME = `testuser${Date.now()}`;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AuthResponse {
  token: string;
  user: {
    id: string;
    email: string;
    name?: string;
    username?: string;
    image?: string;
  };
}

interface SessionResponse {
  session: {
    id: string;
    token: string;
    userId: string;
  };
  user: {
    id: string;
    email: string;
    name?: string;
  };
}

// ---------------------------------------------------------------------------
// Helper: Extract cookie from Set-Cookie header
// ---------------------------------------------------------------------------

function extractSessionCookie(setCookie: string | null): string | null {
  if (!setCookie) return null;
  // Extract just the name=value part before the first semicolon
  const match = setCookie.match(/^([^;]+)/);
  return match ? match[1]! : null;
}

// ---------------------------------------------------------------------------
// Test Suite
// ---------------------------------------------------------------------------

describe("E2E: Game Flow", () => {
  let sessionCookie: string;
  let authToken: string;
  let gameSessionId: string;
  let ws: WebSocket | null = null;

  // ---------------------------------------------------------------------------
  // Setup: Ensure server is reachable
  // ---------------------------------------------------------------------------

  beforeAll(async () => {
    try {
      const health = await fetch(`${API_URL}/health`);
      if (!health.ok) {
        throw new Error(`Health check failed: ${health.status}`);
      }
      console.log(`[E2E] Server is reachable at ${API_URL}`);
    } catch (error) {
      console.error(`[E2E] Cannot reach server at ${API_URL}. Make sure the server is running.`);
      throw error;
    }
  });

  afterAll(() => {
    if (ws) {
      ws.close();
      ws = null;
    }
  });

  // ---------------------------------------------------------------------------
  // Step 1: Register Player
  // ---------------------------------------------------------------------------

  test("Step 1: Register a new player", async () => {
    const response = await fetch(`${API_URL}/auth/sign-up/email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: TEST_USER_EMAIL,
        password: TEST_USER_PASSWORD,
        name: "E2E Test Player",
        username: TEST_USER_NAME,
        image: "https://example.com/avatar.png",
      }),
    });

    expect(response.ok).toBe(true);

    // Extract session cookie from Set-Cookie header
    const setCookie = response.headers.get("set-cookie");
    sessionCookie = extractSessionCookie(setCookie) ?? "";
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie.length).toBeGreaterThan(0);

    const data = (await response.json()) as AuthResponse;
    expect(data.user).toBeDefined();
    expect(data.user.email).toBe(TEST_USER_EMAIL);
    expect(data.token).toBeDefined();

    // Store token for WebSocket connection
    authToken = data.token;

    console.log(`[E2E] Registered user: ${data.user.id}`);
    console.log(`[E2E] Session cookie: ${sessionCookie.substring(0, 30)}...`);
  });

  // ---------------------------------------------------------------------------
  // Step 2: Verify Session
  // ---------------------------------------------------------------------------

  test("Step 2: Verify session with cookie", async () => {
    const sessionResponse = await fetch(`${API_URL}/auth/get-session`, {
      headers: {
        Cookie: sessionCookie,
      },
    });

    expect(sessionResponse.ok).toBe(true);
    const sessionData = (await sessionResponse.json()) as SessionResponse;
    expect(sessionData.user).toBeDefined();

    console.log(`[E2E] Session verified for user: ${sessionData.user.id}`);
  });

  // ---------------------------------------------------------------------------
  // Step 3: Enter Game (POST /rpc/games/enter)
  // ---------------------------------------------------------------------------
  test("Step 3: Enter game via /rpc/games/enter", async () => {
    // oRPC expects body in format: { json: { ...input }, meta: [] }
    const response = await fetch(`${API_URL}/rpc/games/enter`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: sessionCookie,
      },
      body: JSON.stringify({
        json: { gameName: TEST_GAME_NAME },
        meta: [],
      }),
    });

    // Check response
    expect(response.ok).toBe(true);

    // Extract game session ID from response headers
    const headerGameSessionId = response.headers.get("x-game-session-id");
    expect(headerGameSessionId).toBeDefined();
    expect(headerGameSessionId).not.toBeNull();

    gameSessionId = headerGameSessionId!;

    // Verify response body
    const _data = (await response.json()) as any;
    const data = _data.json as GameSessionWithGame;
    expect(data.id).toBe(gameSessionId);
    expect(data.gameName).toBe(TEST_GAME_NAME);
    expect(data.status).toBe("active");

    console.log(`[E2E] Entered game, session ID: ${gameSessionId}`);
  });

  // ---------------------------------------------------------------------------
  // Step 4: WebSocket Connection
  // ---------------------------------------------------------------------------

  test("Step 4: Connect to WebSocket", async () => {
    return new Promise<void>((resolve, reject) => {
      const wsUrl = `${API_URL}/ws?gameName=${TEST_GAME_NAME}&token=${authToken}&gameSessionId=${gameSessionId}`;

      console.log(`[E2E] Connecting to WebSocket: ${wsUrl.replace(authToken, "REDACTED")}`);

      ws = new WebSocket(wsUrl);

      const timeout = setTimeout(() => {
        reject(new Error("WebSocket connection timeout"));
      }, 10000);

      ws.onopen = () => {
        clearTimeout(timeout);
        console.log("[E2E] WebSocket connected successfully");
        expect(ws?.readyState).toBe(WebSocket.OPEN);
        resolve();
      };

      ws.onerror = (error) => {
        clearTimeout(timeout);
        console.error("[E2E] WebSocket error:", error);
        reject(new Error("WebSocket connection failed"));
      };

      ws.onclose = (event) => {
        clearTimeout(timeout);
        if (event.code !== 1000) {
          reject(
            new Error(`WebSocket closed unexpectedly: code=${event.code}, reason=${event.reason}`),
          );
        }
      };
    });
  });

  // ---------------------------------------------------------------------------
  // Step 5: WebSocket Message Exchange
  // ---------------------------------------------------------------------------

  test("Step 5: Send and receive WebSocket message", async () => {
    return new Promise<void>((resolve, reject) => {
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        reject(new Error("WebSocket not connected"));
        return;
      }

      const testMessage = JSON.stringify({
        type: "ping",
        timestamp: Date.now(),
      });

      const timeout = setTimeout(() => {
        reject(new Error("WebSocket message timeout"));
      }, 5000);

      ws.onmessage = (event) => {
        clearTimeout(timeout);
        console.log("[E2E] WebSocket received:", event.data);
        expect(event.data).toBeDefined();
        resolve();
      };

      ws.send(testMessage);
      console.log("[E2E] WebSocket sent:", testMessage);
    });
  });

  // ---------------------------------------------------------------------------
  // Cleanup
  // ---------------------------------------------------------------------------

  test("Cleanup: Close WebSocket connection", async () => {
    return new Promise<void>((resolve) => {
      if (!ws) {
        resolve();
        return;
      }

      ws.onclose = () => {
        console.log("[E2E] WebSocket closed");
        resolve();
      };

      ws.close(1000, "Test complete");
    });
  });
});

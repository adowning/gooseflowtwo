/**
 * E2E Test: Arcade Game Flow Orchestrator
 *
 * This test orchestrates the full arcade game testing flow:
 * 1. Runs the standard game-flow authentication and session setup
 * 2. Extracts token, gameName, and gameSessionId
 * 3. Writes session data to a file for Playwright to consume
 * 4. Triggers the Playwright browser test
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { GameSessionWithGame } from "@cashflow/core";
import { spawn } from "child_process";
import { existsSync, unlinkSync, writeFileSync } from "fs";
import { join } from "path";

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const API_URL = process.env.E2E_API_URL || "http://localhost:3000";
const APP_URL = process.env.E2E_APP_URL || "http://localhost:3000";
const TEST_GAME_NAME = "SpaceCatKA";
const TEST_USER_EMAIL = `test-${Date.now()}@e2e.test`;
const TEST_USER_PASSWORD = "TestPassword123!";
const TEST_USER_NAME = `testuser${Date.now()}`;
const SESSION_DATA_FILE = join(import.meta.dir, ".arcade-session.json");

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

interface ArcadeSessionData {
  token: string;
  gameName: string;
  gameSessionId: string;
  userId: string;
  appUrl: string;
}

// ---------------------------------------------------------------------------
// Helper: Extract cookie from Set-Cookie header
// ---------------------------------------------------------------------------

function extractSessionCookie(setCookie: string | null): string | null {
  if (!setCookie) return null;
  const match = setCookie.match(/^([^;]+)/);
  return match ? match[1]! : null;
}

// ---------------------------------------------------------------------------
// Helper: Run Playwright tests
// ---------------------------------------------------------------------------

async function runPlaywrightTests(): Promise<void> {
  return new Promise((resolve, reject) => {
    console.log("[Arcade] Starting Playwright tests...");

    const playwright = spawn(
      "bunx",
      ["playwright", "test", "--config=playwright.config.ts", "--project=chromium"],
      {
        cwd: join(import.meta.dir, "../.."), // api/ directory
        stdio: "inherit",
        env: {
          ...process.env,
          ARCADE_SESSION_FILE: SESSION_DATA_FILE,
        },
      },
    );

    playwright.on("close", (code) => {
      if (code === 0) {
        console.log("[Arcade] Playwright tests completed successfully");
        resolve();
      } else {
        reject(new Error(`Playwright tests failed with code ${code}`));
      }
    });

    playwright.on("error", (error) => {
      reject(new Error(`Failed to start Playwright: ${error.message}`));
    });
  });
}

// ---------------------------------------------------------------------------
// Test Suite
// ---------------------------------------------------------------------------

describe("E2E: Arcade Game Flow", () => {
  let sessionCookie: string;
  let authToken: string;
  let gameSessionId: string;
  let userId: string;
  let ws: WebSocket | null = null;

  // ---------------------------------------------------------------------------
  // Setup: Ensure server is reachable
  // ---------------------------------------------------------------------------

  beforeAll(async () => {
    // Clean up any existing session file
    if (existsSync(SESSION_DATA_FILE)) {
      unlinkSync(SESSION_DATA_FILE);
    }

    try {
      const health = await fetch(`${API_URL}/health`);
      if (!health.ok) {
        throw new Error(`Health check failed: ${health.status}`);
      }
      console.log(`[Arcade] API server is reachable at ${API_URL}`);
    } catch (error) {
      console.error(`[Arcade] Cannot reach server at ${API_URL}. Make sure the server is running.`);
      throw error;
    }
  });

  afterAll(() => {
    if (ws) {
      ws.close();
      ws = null;
    }
    // Clean up session file
    if (existsSync(SESSION_DATA_FILE)) {
      unlinkSync(SESSION_DATA_FILE);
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
        activeOperatorId: "xsygS7w3rf4fCyhouse",
      }),
    });

    expect(response.ok).toBe(true);

    const setCookie = response.headers.get("set-cookie");
    sessionCookie = extractSessionCookie(setCookie) ?? "";
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie.length).toBeGreaterThan(0);

    const data = (await response.json()) as AuthResponse;
    expect(data.user).toBeDefined();
    expect(data.user.email).toBe(TEST_USER_EMAIL);
    expect(data.token).toBeDefined();

    authToken = data.token;
    userId = data.user.id;

    // Save token for persistent runner
    const tokenData = { authToken, sessionCookie, userId };
    writeFileSync(join(import.meta.dir, ".arcade-token.json"), JSON.stringify(tokenData, null, 2));

    console.log(`[Arcade] Registered user: ${userId}`);
    console.log(`[Arcade] Token saved to .arcade-token.json`);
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

    console.log(`[Arcade] Session verified for user: ${sessionData.user.id}`);
  });

  // ---------------------------------------------------------------------------
  // Step 3: Enter Game
  // ---------------------------------------------------------------------------

  test("Step 3: Enter game via /rpc/games/enter", async () => {
    const response = await fetch(`${API_URL}/rpc/games/enter`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: sessionCookie,
      },
      body: JSON.stringify({
        json: { name: TEST_GAME_NAME },
        meta: [],
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error(`[Arcade] Enter game failed with status ${response.status}:`, errorBody);
    }

    expect(response.ok).toBe(true);

    const headerGameSessionId = response.headers.get("x-game-session-id");
    expect(headerGameSessionId).toBeDefined();
    expect(headerGameSessionId).not.toBeNull();

    gameSessionId = headerGameSessionId!;

    const _data = (await response.json()) as any;
    console.log(_data);
    const data = _data.json as GameSessionWithGame;
    expect(data.id).toBe(gameSessionId);
    expect(data.gameName).toBe(TEST_GAME_NAME);
    expect(data.status).toBe("active");

    console.log(`[Arcade] Entered game, session ID: ${gameSessionId}`);
  });

  // ---------------------------------------------------------------------------
  // Step 4: WebSocket Connection
  // ---------------------------------------------------------------------------

  test("Step 4: Connect to WebSocket", async () => {
    return new Promise<void>((resolve, reject) => {
      const wsUrl = `${API_URL}/ws?gameName=${TEST_GAME_NAME}&token=${authToken}&gameSessionId=${gameSessionId}`;

      console.log(`[Arcade] Connecting to WebSocket: ${wsUrl.replace(authToken, "REDACTED")}`);

      ws = new WebSocket(wsUrl);

      const timeout = setTimeout(() => {
        reject(new Error("WebSocket connection timeout"));
      }, 10000);

      ws.onopen = () => {
        clearTimeout(timeout);
        console.log("[Arcade] WebSocket connected successfully");
        expect(ws?.readyState).toBe(WebSocket.OPEN);
        resolve();
      };

      ws.onerror = (error) => {
        clearTimeout(timeout);
        console.error("[Arcade] WebSocket error:", error);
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
  // Step 5: Write Session Data for Playwright
  // ---------------------------------------------------------------------------

  test("Step 5: Write session data for Playwright", async () => {
    const sessionData: ArcadeSessionData = {
      token: authToken,
      gameName: TEST_GAME_NAME,
      gameSessionId,
      userId,
      appUrl: APP_URL,
    };

    writeFileSync(SESSION_DATA_FILE, JSON.stringify(sessionData, null, 2));
    console.log(`[Arcade] Session data written to ${SESSION_DATA_FILE}`);
    console.log(`[Arcade] Token: ${authToken.substring(0, 20)}...`);
    console.log(`[Arcade] GameSessionId: ${gameSessionId}`);
    console.log(`[Arcade] UserId: ${userId}`);

    expect(existsSync(SESSION_DATA_FILE)).toBe(true);
  });

  // ---------------------------------------------------------------------------
  // Step 6: Run Playwright Browser Tests
  // ---------------------------------------------------------------------------

  test(
    "Step 6: Run Playwright browser tests",
    async () => {
      console.log("[Arcade] Triggering Playwright tests...");
      await runPlaywrightTests();
      console.log("[Arcade] Playwright tests completed");
    },
    { timeout: 120000 },
  );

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
        console.log("[Arcade] WebSocket closed");
        resolve();
      };

      ws.close(1000, "Test complete");
    });
  });
});

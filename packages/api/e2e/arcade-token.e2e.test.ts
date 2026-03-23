/**
 * Arcade Game E2E: Orchestrator
 *
 * Uses a saved auth token to:
 * 1. Enter the game (creates a game session)
 * 2. Write session data and run Playwright to simulate the browser client
 *
 * Playwright handles WS connection, frame monitoring, idle detection, and error checking.
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { GameSessionWithGame } from "@cashflow/core";
import { spawn } from "child_process";
import { existsSync, readFileSync, unlinkSync, writeFileSync } from "fs";
import { join } from "path";

const API_URL = process.env.E2E_API_URL || "http://localhost:3000";
const APP_URL = process.env.E2E_APP_URL || "http://localhost:3000";
// const TEST_GAME_NAME = 'SpaceCatKA'
const TEST_GAME_NAME = "AirCombatKA";
const TOKEN_FILE = join(import.meta.dir, ".arcade-token.json");
const SESSION_DATA_FILE = join(import.meta.dir, ".arcade-session.json");

interface TokenData {
  authToken: string;
  sessionCookie: string;
  userId: string;
}

interface ArcadeSessionData {
  token: string;
  gameName: string;
  gameSessionId: string;
  userId: string;
  appUrl: string;
}

async function runPlaywrightTests(): Promise<void> {
  return new Promise((resolve, reject) => {
    console.log("[Orchestrator] Starting Playwright tests...");

    const playwright = spawn(
      "bunx",
      ["playwright", "test", "--config=playwright.config.ts", "--project=chromium"],
      {
        cwd: join(import.meta.dir, "../.."),
        stdio: "inherit",
        env: {
          ...process.env,
          ARCADE_SESSION_FILE: SESSION_DATA_FILE,
        },
      },
    );

    playwright.on("close", (code) => {
      if (code === 0) {
        console.log("[Orchestrator] Playwright tests passed");
        resolve();
      } else {
        reject(new Error(`Playwright tests failed with exit code ${code}`));
      }
    });

    playwright.on("error", (error) => {
      reject(new Error(`Failed to start Playwright: ${error.message}`));
    });
  });
}

describe("E2E: Arcade Token-Based Runner", () => {
  let tokenData: TokenData;
  let gameSessionId: string;

  beforeAll(async () => {
    if (!existsSync(TOKEN_FILE)) {
      throw new Error(`Token file not found at ${TOKEN_FILE}. Run arcade.e2e.test.ts first.`);
    }
    tokenData = JSON.parse(readFileSync(TOKEN_FILE, "utf-8"));
    console.log(`[Orchestrator] Loaded token for user: ${tokenData.userId}`);

    if (existsSync(SESSION_DATA_FILE)) {
      unlinkSync(SESSION_DATA_FILE);
    }

    const health = await fetch(`${API_URL}/health`);
    if (!health.ok) throw new Error(`Server health check failed: ${health.status}`);
    console.log(`[Orchestrator] Server reachable at ${API_URL}`);
  });

  afterAll(() => {
    if (existsSync(SESSION_DATA_FILE)) {
      unlinkSync(SESSION_DATA_FILE);
    }
  });

  test("Step 1: Enter game via /rpc/games/enter", async () => {
    const response = await fetch(`${API_URL}/rpc/games/enter`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: tokenData.sessionCookie,
      },
      body: JSON.stringify({
        json: { name: TEST_GAME_NAME },
        meta: [],
      }),
    });

    expect(response.ok).toBe(true);

    const headerGameSessionId = response.headers.get("x-game-session-id");
    expect(headerGameSessionId).toBeDefined();
    gameSessionId = headerGameSessionId!;

    const _data = (await response.json()) as any;
    const data = _data.json as GameSessionWithGame;
    expect(data.id).toBe(gameSessionId);

    console.log(`[Orchestrator] Game session created: ${gameSessionId}`);
  });

  test(
    "Step 2: Run Playwright browser simulation",
    async () => {
      const sessionData: ArcadeSessionData = {
        token: tokenData.authToken,
        gameName: TEST_GAME_NAME,
        gameSessionId,
        userId: tokenData.userId,
        appUrl: APP_URL,
      };
      writeFileSync(SESSION_DATA_FILE, JSON.stringify(sessionData, null, 2));

      console.log("[Orchestrator] Session data written, launching Playwright...");
      await runPlaywrightTests();
    },
    { timeout: 120000 },
  );
});

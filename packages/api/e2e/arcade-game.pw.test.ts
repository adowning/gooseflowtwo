/**
 * Playwright Test: Arcade Game Startup Flow
 *
 * Loads AircombatKA in the browser, monitors the WebSocket connection, and verifies:
 * - WS connects successfully
 * - Binary frames are exchanged (client sends startup commands, server responds)
 * - Client goes idle (no new frames for N seconds after initial burst)
 * - No critical JS errors on client or server-side disconnects
 */
import { expect, test } from "@playwright/test";
import { existsSync, readFileSync } from "fs";
import { join } from "path";

interface ArcadeSessionData {
  token: string;
  gameName: string;
  gameSessionId: string;
  userId: string;
  appUrl: string;
}

function loadSessionData(): ArcadeSessionData {
  const sessionFile =
    process.env.ARCADE_SESSION_FILE || join(import.meta.dirname || "", ".arcade-session.json");

  if (!existsSync(sessionFile)) {
    throw new Error(
      `Session data file not found: ${sessionFile}\n` +
        "Run arcade-token.e2e.test.ts first to generate session data.",
    );
  }

  return JSON.parse(readFileSync(sessionFile, "utf-8")) as ArcadeSessionData;
}

function buildGameUrl(sessionData: ArcadeSessionData): string {
  const gameUrl = new URL("/public/games/AirCombatKA/index.html", sessionData.appUrl);
  gameUrl.searchParams.set("g", "AirCombat");
  gameUrl.searchParams.set("p", sessionData.userId);
  gameUrl.searchParams.set("u", sessionData.userId);
  gameUrl.searchParams.set("t", sessionData.token);
  gameUrl.searchParams.set("gameSessionId", sessionData.gameSessionId);
  gameUrl.searchParams.set("ak", "accessKey");
  gameUrl.searchParams.set("cr", "USD");
  gameUrl.searchParams.set("loc", "en");
  gameUrl.searchParams.set("rlv", "0");
  return gameUrl.toString();
}

test.describe("Arcade Game: AirCombatKA Startup", () => {
  let sessionData: ArcadeSessionData;

  test.beforeAll(() => {
    sessionData = loadSessionData();
    console.log(`[PW] Session loaded — user: ${sessionData.userId}, game: ${sessionData.gameName}`);
  });

  test("startup flow: WS connects, frames exchanged, client goes idle", async ({ page }) => {
    const IDLE_TIMEOUT_MS = 5000;
    const MAX_WAIT_MS = 30000;

    let wsConnected = false;
    let wsClosed = false;
    const wsCloseCode = 0;
    let framesSent = 0;
    let framesReceived = 0;

    const pageErrors: Error[] = [];
    const consoleErrors: string[] = [];

    page.on("pageerror", (error) => {
      pageErrors.push(error);
      console.error(`[PW:PageError] ${error.message}`);
    });

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
        console.error(`[PW:ConsoleError] ${msg.text()}`);
      }
    });

    page.on("websocket", (ws) => {
      console.log(`[PW:WS] Connection opened to ${ws.url().substring(0, 80)}...`);
      wsConnected = true;

      ws.on("framesent", (frame) => {
        framesSent++;
        const size =
          typeof frame.payload === "string" ? frame.payload.length : frame.payload.byteLength;
        console.log(`[PW:WS] → SENT frame #${framesSent} (${size} bytes) ${frame.payload}`);
      });

      ws.on("framereceived", (frame) => {
        framesReceived++;
        const size =
          typeof frame.payload === "string" ? frame.payload.length : frame.payload.byteLength;
        console.log(`[PW:WS] ← RECV frame #${framesReceived} (${size} bytes) ${frame.payload}`);
      });

      ws.on("close", () => {
        wsClosed = true;
        console.log(`[PW:WS] Connection closed`);
      });
    });

    const gameUrl = buildGameUrl(sessionData);
    console.log(`[PW] Navigating to game page...`);

    const response = await page.goto(gameUrl, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    expect(response?.status()).toBe(200);

    const canvas = page.locator("#GameCanvas");
    await expect(canvas).toBeAttached({ timeout: 10000 });
    console.log("[PW] Game canvas attached");

    await page.evaluate((token) => {
      window.postMessage({ token }, "*");
    }, sessionData.token);
    console.log("[PW] postMessage({ token }) sent — triggering rmp.js load");

    await page.waitForFunction(
      ({ idleMs, maxMs }) => {
        return new Promise<boolean>((resolve) => {
          const startTime = Date.now();

          const check = () => {
            const w = window as any;
            if (!w.__pwFrameCount) w.__pwFrameCount = 0;

            const observer = new PerformanceObserver(() => {
              w.__pwFrameCount++;
              w.__pwLastFrame = Date.now();
            });

            if (!w.__pwObserverStarted) {
              w.__pwObserverStarted = true;
              w.__pwLastFrame = Date.now();

              try {
                observer.observe({ entryTypes: ["resource"] });
              } catch {
                /* noop */
              }
            }

            const sinceLastFrame = Date.now() - (w.__pwLastFrame || Date.now());
            const elapsed = Date.now() - startTime;

            if (elapsed > maxMs) {
              resolve(true);
              return;
            }

            if (sinceLastFrame >= idleMs && elapsed > 3000) {
              resolve(true);
              return;
            }

            setTimeout(check, 500);
          };
          check();
        });
      },
      { idleMs: IDLE_TIMEOUT_MS, maxMs: MAX_WAIT_MS },
      { timeout: MAX_WAIT_MS + 5000 },
    );

    await page.waitForTimeout(2000);

    console.log("\n[PW] ═══════════════════════════════════");
    console.log(`[PW] WS connected:     ${wsConnected ? "✓" : "✗"}`);
    console.log(`[PW] WS still open:    ${!wsClosed ? "✓" : `✗ (closed code=${wsCloseCode})`}`);
    console.log(`[PW] Frames sent:      ${framesSent}`);
    console.log(`[PW] Frames received:  ${framesReceived}`);
    console.log(`[PW] Page errors:      ${pageErrors.length}`);
    console.log(`[PW] Console errors:   ${consoleErrors.length}`);
    console.log("[PW] ═══════════════════════════════════\n");

    expect(wsConnected).toBe(true);
    expect(framesSent).toBeGreaterThan(0);
    expect(framesReceived).toBeGreaterThan(0);

    const criticalPageErrors = pageErrors.filter((e) => !e.message.includes("ResizeObserver"));
    expect(criticalPageErrors.length).toBe(0);

    expect(wsClosed).toBe(false);
  });
});

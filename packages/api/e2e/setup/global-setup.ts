/**
 * Playwright Global Setup
 *
 * Runs once before all tests to:
 * 1. Ensure test user exists in database
 * 2. Log in via UI to generate session cookies
 * 3. Save storage state for reuse across tests
 */
import { chromium, type FullConfig } from "@playwright/test";
import { mkdir } from "fs/promises";
import { dirname } from "path";
import { ensureTestUser, TEST_USER_CREDENTIALS } from "./test-user";

const AUTH_FILE = "./e2e/.auth/agent-user.json";
const CLIENT_URL = process.env.E2E_CLIENT_URL || "http://localhost:5173";

async function globalSetup(_config: FullConfig): Promise<void> {
  console.log("[GlobalSetup] Starting...");

  await mkdir(dirname(AUTH_FILE), { recursive: true });

  const testUser = await ensureTestUser();
  console.log(`[GlobalSetup] Test user ready: ${testUser.email}`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    console.log("[GlobalSetup] Navigating to login page...");
    await page.goto(`${CLIENT_URL}/login`, { waitUntil: "networkidle" });

    console.log("[GlobalSetup] Filling login form...");
    await page
      .locator('input[type="email"], input[name="email"]')
      .fill(TEST_USER_CREDENTIALS.email);
    await page
      .locator('input[type="password"], input[name="password"]')
      .fill(TEST_USER_CREDENTIALS.password);

    console.log("[GlobalSetup] Submitting login form...");
    await page.locator('button[type="submit"]').click();

    await page.waitForURL(/\/(home|dashboard|)$/, { timeout: 10000 });
    console.log("[GlobalSetup] Login successful, authenticated as:", page.url());

    await page.waitForTimeout(1000);

    await context.storageState({ path: AUTH_FILE });
    console.log(`[GlobalSetup] Storage state saved to ${AUTH_FILE}`);
  } catch (error) {
    console.error("[GlobalSetup] Login failed:", error);
    throw error;
  } finally {
    await browser.close();
  }

  console.log("[GlobalSetup] Complete.");
}

export default globalSetup;

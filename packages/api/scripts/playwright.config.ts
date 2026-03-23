import { defineConfig, devices } from "@playwright/test";

const CLIENT_URL = Bun.env.E2E_CLIENT_URL || "http://localhost:5173";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.pw.test.ts",
  fullyParallel: false,
  forbidOnly: !!Bun.env.CI,
  retries: Bun.env.CI ? 2 : 0,
  workers: 1,
  reporter: "list",
  timeout: 60_000,

  globalSetup: "./e2e/setup/global-setup.ts",

  use: {
    baseURL: CLIENT_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },

  projects: [
    {
      name: "setup",
      testMatch: /.*\.setup\.ts$/,
    },
    {
      name: "authenticated",
      use: {
        ...devices["Desktop Chrome"],
        storageState: "./e2e/.auth/agent-user.json",
      },
      dependencies: ["setup"],
    },
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});

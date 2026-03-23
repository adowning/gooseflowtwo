import { expect as baseExpect, test as baseTest, type Page } from "@playwright/test";
import { getTestUser, type TestUser } from "../setup/test-user";

export { baseExpect as expect };

interface AuthFixtures {
  testUser: TestUser;
  authenticatedPage: Page;
  secondAuthenticatedPage: Page;
}

export const test = baseTest.extend<AuthFixtures>({
  testUser: async (_, use) => {
    const user = await getTestUser();
    await use(user);
  },

  authenticatedPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      storageState: "./e2e/.auth/agent-user.json",
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },

  secondAuthenticatedPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      storageState: "./e2e/.auth/agent-user.json",
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
});

export { test as default };

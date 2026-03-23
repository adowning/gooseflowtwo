import { expect, test } from "../fixtures/auth-fixtures";

const CLIENT_URL = process.env.E2E_CLIENT_URL || "http://localhost:5173";

test.describe("Authenticated User Tests", () => {
  test("agent can access authenticated routes", async ({ authenticatedPage, testUser }) => {
    await authenticatedPage.goto(`${CLIENT_URL}/profile`);

    const pageContent = await authenticatedPage.content();
    expect(pageContent).toContain(testUser.username);
  });

  test("authenticated user can view wallet", async ({ authenticatedPage }) => {
    await authenticatedPage.goto(`${CLIENT_URL}/wallet`);

    await expect(authenticatedPage.locator("body")).toBeVisible();
  });

  test("two authenticated clients can operate independently", async ({
    authenticatedPage,
    secondAuthenticatedPage,
  }) => {
    await authenticatedPage.goto(`${CLIENT_URL}/home`);
    await secondAuthenticatedPage.goto(`${CLIENT_URL}/home`);

    const url1 = authenticatedPage.url();
    const url2 = secondAuthenticatedPage.url();

    expect(url1).toBe(url2);
    expect(authenticatedPage).not.toBe(secondAuthenticatedPage);
  });

  test("test user credentials are available", async ({ testUser }) => {
    expect(testUser.email).toBe("agent-test@cashflow.local");
    expect(testUser.username).toBe("agent_tester");
    expect(testUser.password).toBeDefined();
    expect(testUser.id).toBeDefined();
  });
});

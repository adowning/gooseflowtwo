/**
 * Test User Setup for Playwright E2E Tests
 *
 * Creates and manages a deterministic test user that persists across test runs.
 * This allows agents to easily run authenticated tests without creating new users each time.
 */

import { auth } from "@cashflow/core/auth";
import { db, users } from "@cashflow/core/db";
import type { User } from "@cashflow/core/db";
import { eq } from "drizzle-orm";

export interface TestUser {
  id: string;
  email: string;
  username: string;
  password: string;
}

// Deterministic test user credentials
export const TEST_USER_CREDENTIALS = {
  email: "agent-test@cashflow.local",
  username: "agent_tester",
  password: "TestAgent123!",
  name: "Agent Test User",
} as const;

export async function testUserExists(): Promise<boolean> {
  const result = await db
    .select()
    .from(users)
    .where(eq(users.email, TEST_USER_CREDENTIALS.email))
    .limit(1);
  return result.length > 0;
}

export async function getExistingTestUser(): Promise<TestUser | null> {
  const result = await db
    .select()
    .from(users)
    .where(eq(users.email, TEST_USER_CREDENTIALS.email))
    .limit(1);
  const user = result[0] as User | undefined;

  if (!user) return null;

  return {
    id: user.id,
    email: user.email,
    username: user.username ?? TEST_USER_CREDENTIALS.username,
    password: TEST_USER_CREDENTIALS.password,
  };
}

/**
 * Create the test user using Better Auth API
 * Automatically handles wallet creation via auth hooks
 */
export async function createTestUser(): Promise<TestUser> {
  console.log("[TestUser] Creating new test user...");

  // Use Better Auth's API to create user (handles password hashing, wallet creation, etc.)
  const response = await auth.api.signUpEmail({
    body: {
      email: TEST_USER_CREDENTIALS.email,
      password: TEST_USER_CREDENTIALS.password,
      username: TEST_USER_CREDENTIALS.username,
      name: TEST_USER_CREDENTIALS.name,
    },
  });

  if (!response?.user) {
    throw new Error("[TestUser] Failed to create user - no user returned from auth");
  }

  console.log(`[TestUser] Created user: ${response.user.id}`);

  return {
    id: response.user.id,
    email: TEST_USER_CREDENTIALS.email,
    username: TEST_USER_CREDENTIALS.username,
    password: TEST_USER_CREDENTIALS.password,
  };
}

/**
 * Ensure test user exists - creates if not present
 * This is the main entry point for agents
 */
export async function ensureTestUser(): Promise<TestUser> {
  const exists = await testUserExists();

  if (exists) {
    console.log("[TestUser] Test user already exists, reusing...");
    const user = await getExistingTestUser();
    if (user) return user;
    // Fallback: if exists check passed but get failed, try creating
  }

  return createTestUser();
}

/**
 * Get or create test user - convenience export
 */
export async function getTestUser(): Promise<TestUser> {
  return ensureTestUser();
}

// CLI execution
if (import.meta.main) {
  const user = await ensureTestUser();
  console.log("\n[TestUser] Test user ready:");
  console.log(`  ID: ${user.id}`);
  console.log(`  Email: ${user.email}`);
  console.log(`  Username: ${user.username}`);
  console.log(`  Password: ${user.password}`);
  console.log("\nUse these credentials in your Playwright tests.");
}

/**
 * Script to create an API key for the bot server via HTTP
 * Usage: bun run packages/api/scripts/create-bot-api-key-http.ts
 */

import { env } from "@cashflow/core/config/server.env";
import { logger } from "../utils/logger";

interface ApiKeyResponse {
  id: string;
  name: string;
  key: string;
  prefix: string;
  createdAt: string;
  expiresAt?: string;
}

const API_URL = env.server.url;
const ADMIN_EMAIL = "admin@cashflow.com";
const ADMIN_PASSWORD = "admin123";

async function createBotApiKey() {
  logger.info("🔑 Creating API key for bot server via HTTP...\n");
  logger.info(`API URL: ${API_URL}`);

  // Step 1: Sign in as admin to get a session cookie
  logger.info("\n1. Signing in as admin...");

  const signInResponse = await fetch(`${API_URL}/api/auth/sign-in/email`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    }),
  });

  if (!signInResponse.ok) {
    const error = await signInResponse.text();
    logger.error("❌ Sign in failed: " + error);
    throw new Error(`Sign in failed: ${error}`);
  }

  const cookies = signInResponse.headers.get("set-cookie");
  logger.info("✅ Signed in successfully");

  // Step 2: Create API key using the session cookie
  logger.info("\n2. Creating API key...");

  const createKeyResponse = await fetch(`${API_URL}/api-key/create`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookies || "",
    },
    body: JSON.stringify({
      name: "bot-server-api-key",
      // No expiration
      expiresIn: null,
      // High rate limits for bot operations
      rateLimitEnabled: true,
      rateLimitMax: 10000,
      rateLimitTimeWindow: 60 * 60 * 1000, // 1 hour
      // No request limit
      remaining: null,
    }),
  });

  if (!createKeyResponse.ok) {
    const error = await createKeyResponse.text();
    logger.error("❌ Failed to create API key: " + error);
    throw new Error(`Failed to create API key: ${error}`);
  }

  const apiKey = (await createKeyResponse.json()) as ApiKeyResponse;
  logger.info("\n✅ API Key created successfully!");
  logger.info("\n📋 API Key Details:");
  logger.info(`   ID: ${apiKey.id}`);
  logger.info(`   Name: ${apiKey.name}`);
  logger.info(`   Key: ${apiKey.key}`);
  logger.info(`   Prefix: ${apiKey.prefix}`);
  logger.info(`   Created: ${apiKey.createdAt}`);
  logger.info(`   Expires: ${apiKey.expiresAt || "Never"}`);

  logger.info("\n📝 Add this to your bots/.env file:");
  logger.info(`API_KEY=${apiKey.key}`);

  logger.info("\n⚠️  IMPORTANT: Store this key securely!");
  logger.info("   The key is only shown once and cannot be retrieved later.");

  return apiKey;
}

createBotApiKey()
  .then(() => {
    logger.info("\n✨ Done!");
    process.exit(0);
  })
  .catch((error) => {
    logger.error("\n💥 Error: " + (error instanceof Error ? error.message : error));
    process.exit(1);
  });

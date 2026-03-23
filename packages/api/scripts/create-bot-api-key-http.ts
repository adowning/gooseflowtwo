/**
 * Script to create an API key for the bot server via HTTP
 * Usage: bun run packages/api/scripts/create-bot-api-key-http.ts
 */

import { env } from "@cashflow/core/config/server.env";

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
  console.log("🔑 Creating API key for bot server via HTTP...\n");
  console.log(`API URL: ${API_URL}`);

  // Step 1: Sign in as admin to get a session cookie
  console.log("\n1. Signing in as admin...");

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
    console.error("❌ Sign in failed:", error);
    throw new Error(`Sign in failed: ${error}`);
  }

  const cookies = signInResponse.headers.get("set-cookie");
  console.log("✅ Signed in successfully");

  // Step 2: Create API key using the session cookie
  console.log("\n2. Creating API key...");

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
    console.error("❌ Failed to create API key:", error);
    throw new Error(`Failed to create API key: ${error}`);
  }

  const apiKey = (await createKeyResponse.json()) as ApiKeyResponse;
  console.log("\n✅ API Key created successfully!");
  console.log("\n📋 API Key Details:");
  console.log(`   ID: ${apiKey.id}`);
  console.log(`   Name: ${apiKey.name}`);
  console.log(`   Key: ${apiKey.key}`);
  console.log(`   Prefix: ${apiKey.prefix}`);
  console.log(`   Created: ${apiKey.createdAt}`);
  console.log(`   Expires: ${apiKey.expiresAt || "Never"}`);

  console.log("\n📝 Add this to your bots/.env file:");
  console.log(`API_KEY=${apiKey.key}`);

  console.log("\n⚠️  IMPORTANT: Store this key securely!");
  console.log("   The key is only shown once and cannot be retrieved later.");

  return apiKey;
}

createBotApiKey()
  .then(() => {
    console.log("\n✨ Done!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n💥 Error:", error);
    process.exit(1);
  });

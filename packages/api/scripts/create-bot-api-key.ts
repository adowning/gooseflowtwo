/**
 * Script to create an API key for the bot server
 * Usage: bun run packages/api/scripts/create-bot-api-key.ts
 */

import { createId } from "@paralleldrive/cuid2";
import { apiKeys, db } from "@cashflow/core/db";

async function createBotApiKey() {
  console.log("Creating API key for bot server...");

  try {
    const keyId = createId();
    const keyValue = `bot_${crypto.randomUUID().replace(/-/g, "")}${crypto.randomUUID().replace(/-/g, "")}`;

    const [result] = await db
      .insert(apiKeys)
      .values({
        id: keyId,
        name: "bot-server-api-key",
        key: keyValue,
        userId: "system",
        rateLimitEnabled: true,
        rateLimitMax: 10000,
        rateLimitTimeWindow: 60 * 60 * 1000,
        remaining: null,
      })
      .returning();

    if (!result) {
      throw new Error("Failed to create API key - no result returned");
    }

    console.log("API Key created successfully!");
    console.log(`ID: ${result.id}`);
    console.log(`Key: ${result.key}`);
    console.log("\n⚠️  IMPORTANT: Store this key securely - it cannot be retrieved later.");

    return result;
  } catch (error: unknown) {
    console.error("Failed to create API key:", error);
    throw error;
  }
}

createBotApiKey()
  .then(() => {
    console.log("Done!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Error:", error);
    process.exit(1);
  });

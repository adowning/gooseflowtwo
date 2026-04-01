/**
 * Script to create an API key for the bot server
 * Usage: bun run packages/api/scripts/create-bot-api-key.ts
 */

import { createId } from "@paralleldrive/cuid2";
import { apiKeys, db } from "@cashflow/core/db";
import { logger } from "../utils/logger";

async function createBotApiKey() {
  logger.info("Creating API key for bot server...");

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

    logger.info("API Key created successfully!");
    logger.info(`ID: ${result.id}`);
    logger.info(`Key: ${result.key}`);
    logger.info("\n⚠️  IMPORTANT: Store this key securely - it cannot be retrieved later.");

    return result;
  } catch (error: unknown) {
    logger.error("Failed to create API key: " + (error instanceof Error ? error.message : error));
    throw error;
  }
}

createBotApiKey()
  .then(() => {
    logger.info("Done!");
    process.exit(0);
  })
  .catch((error) => {
    logger.error("Error: " + (error instanceof Error ? error.message : error));
    process.exit(1);
  });

// import "dotenv/config";
import { z } from "zod";

/**
 * Bot Service Configuration
 * Validates environment variables for the bots service
 */
const configSchema = z.object({
  // Target API URL (the main Cashflow server)
  TARGET_API_URL: z.string().url().default("http://localhost:3000"),

  // Admin UI Configuration
  BOTS_PORT: z.coerce.number().default(3002),
  BOT_ADMIN_PASSWORD: z.string().min(8).default("botadmin123"),
  // API_KEY: z.string().default('cf_NgeWeSCvQBmjkfU8zzCayRwT5BUvW8w2DyYnBB0tJCfi3Erp6sXSRpYEjK68h2pe'),
  API_KEY: z
    .string()
    .default("project-api-keyHmiISfpdmTPvlrIajHuWpbzSdxdlRqzqwSmQDRMdQRkZLmaBQURSSAUZLLmJZasp"),
  // Bot Limits
  MAX_BOTS: z.coerce.number().default(1),

  // Environment
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

export const config = configSchema.parse({
  TARGET_API_URL: import.meta.env.VITE_TARGET_API_URL || "http://localhost:3000",
  BOTS_PORT: Number(import.meta.env.VITE_BOTS_PORT) || 3002,
  BOT_ADMIN_PASSWORD: import.meta.env.VITE_BOT_ADMIN_PASSWORD,
  MAX_BOTS: Number(import.meta.env.VITE_MAX_BOTS) || (import.meta.env.PROD ? 50 : 1),
  NODE_ENV: import.meta.env.MODE,
  API_KEY:
    import.meta.env.VITE_API_KEY ||
    "project-api-keyHmiISfpdmTPvlrIajHuWpbzSdxdlRqzqwSmQDRMdQRkZLmaBQURSSAUZLLmJZasp",
});

export type Config = typeof config;

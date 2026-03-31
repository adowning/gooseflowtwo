/**
 * Production safety guard.
 * Prevents accidental execution against production databases.
 */
import { env } from "@cashflow/core/config/server.env";
import { logger } from "@cashflow/api";

export function checkSafety(): void {
  // 1. NODE_ENV must NOT be "production"
  if (env.NODE_ENV === "production") {
    throw new Error("BLOCKED: Cannot run simulator in production environment");
  }

  // 2. Must have explicit safety latch
  if (env.SIMULATION_SAFETY_LATCH !== "I_KNOW_WHAT_I_AM_DOING") {
    throw new Error("BLOCKED: Set SIMULATION_SAFETY_LATCH=I_KNOW_WHAT_I_AM_DOING to proceed");
  }

  // 3. Warn if DATABASE_URL points to a non-local/non-dev database
  const dbUrl = env.DATABASE_URL || "";
  if (dbUrl.includes("neon.tech") || dbUrl.includes("aws") || dbUrl.includes("prod")) {
    logger.warn("⚠️  WARNING: DATABASE_URL appears to point to a remote/production database");
  }

  logger.info("✅ Safety checks passed");
}

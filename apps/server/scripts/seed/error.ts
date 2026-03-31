import { logger } from "@cashflow/api";
import { TimeState } from "./shared";

export class SimError extends Error {
  public context: Record<string, any>;

  constructor(message: string, context: Record<string, any> = {}) {
    super(message);
    this.name = "SimulationError";
    this.context = context;
  }
}

export function panic(error: any, context: Record<string, any> = {}): never {
  logger.error("\n\n🚨 🚨 🚨 SIMULATION CRASHED 🚨 🚨 🚨");
  logger.error("────────────────────────────────────────");

  if (error instanceof SimError) {
    logger.error(`❌ ERROR: ${error.message}`);
    logger.error(`DATA DUMP: ${JSON.stringify({ ...error.context, ...context }, null, 2)}`);
  } else if (error instanceof Error) {
    logger.error(`❌ SYSTEM ERROR: ${error.message}`);
    logger.error(`STACK: ${error.stack}`);
    if (Object.keys(context).length) {
      logger.error(`CONTEXT: ${JSON.stringify(context, null, 2)}`);
    }
  } else {
    logger.error(`❌ UNKNOWN ERROR: ${error}`);
  }

  // Dump Time State
  const virtualDate = new Date(TimeState.now());
  logger.error("────────────────────────────────────────");
  logger.error(`🕒 VIRTUAL TIME OF DEATH: ${virtualDate.toISOString()}`);
  logger.error(`⏳ TIMESTAMP: ${TimeState.now()}`);
  logger.error("────────────────────────────────────────");

  process.exit(1);
}

// Strict assertion helper
export function assert(
  condition: any,
  message: string,
  context?: Record<string, any>,
): asserts condition {
  if (!condition) {
    throw new SimError(`Assertion Failed: ${message}`, context);
  }
}

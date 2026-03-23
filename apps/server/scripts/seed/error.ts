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
  console.error("\n\n🚨 🚨 🚨 SIMULATION CRASHED 🚨 🚨 🚨");
  console.error("────────────────────────────────────────");

  if (error instanceof SimError) {
    console.error(`❌ ERROR: ${error.message}`);
    console.error("DATA DUMP:", JSON.stringify({ ...error.context, ...context }, null, 2));
  } else if (error instanceof Error) {
    console.error(`❌ SYSTEM ERROR: ${error.message}`);
    console.error(`STACK: ${error.stack}`);
    if (Object.keys(context).length) {
      console.error("CONTEXT:", JSON.stringify(context, null, 2));
    }
  } else {
    console.error("❌ UNKNOWN ERROR:", error);
  }

  // Dump Time State
  const virtualDate = new Date(TimeState.now());
  console.error("────────────────────────────────────────");
  console.error(`🕒 VIRTUAL TIME OF DEATH: ${virtualDate.toISOString()}`);
  console.error(`⏳ TIMESTAMP: ${TimeState.now()}`);
  console.error("────────────────────────────────────────");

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

import { logger } from "@cashflow/api";
import { checkSafety } from "./safety";

const args = process.argv.slice(2);
const mode = args[0]; // "historical" or "live"

function printUsage(): void {
  logger.info(`
🎰 Cashflow Simulator

Usage:
  bun run src/index.ts <mode> [options]

Modes:
  historical    Generate data via direct DB batch inserts
  live          Generate data via ORPC client + WebSocket (stress test)

Historical options:
  --fast        5 users, 7 days (default)
  --full        100 users, 90 days
  --users=N     Custom user count
  --days=N      Custom day count

Live options:
  --actors=N    Number of concurrent bot actors (default: 10)
  --duration=N  Run duration in ms (default: 300000 = 5 min)
  --url=URL     Server URL (default: http://localhost:5173)
  `);
}

function parseFlag(name: string, defaultValue: string): string {
  const flag = args.find((a) => a.startsWith(`--${name}=`));
  return flag ? flag.split("=")[1]! : defaultValue;
}

function hasFlag(name: string): boolean {
  return args.some((a) => a === `--${name}`);
}

async function main(): Promise<void> {
  if (!mode || mode === "--help" || mode === "-h") {
    printUsage();
    process.exit(0);
  }

  // Safety check before ANY DB or network operations
  checkSafety();

  if (mode === "historical") {
    const { runHistorical } = await import("./historical/seeder");
    await runHistorical({
      fast: hasFlag("fast"),
      full: hasFlag("full"),
      users: parseFlag("users", "") ? Number.parseInt(parseFlag("users", "0")) : undefined,
      days: parseFlag("days", "") ? Number.parseInt(parseFlag("days", "0")) : undefined,
    });
  } else if (mode === "live") {
    const { runLive } = await import("./live/engine");
    await runLive({
      actorCount: Number.parseInt(parseFlag("actors", "2")),
      duration: Number.parseInt(parseFlag("duration", "300000")),
      serverUrl: parseFlag("url", "http://localhost:3000"),
    });
  } else {
    logger.error(`Unknown mode: ${mode}`);
    printUsage();
    process.exit(1);
  }
}

main().catch((err) => {
  logger.error(`💥 Simulator crashed: ${err}`);
  process.exit(1);
});

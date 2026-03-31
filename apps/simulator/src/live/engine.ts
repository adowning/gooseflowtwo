/**
 * Live engine — orchestrates a pool of bot actors.
 * Each actor connects via ORPC + WebSocket to exercise the full stack.
 */

import { logger } from "@cashflow/api";
import { printLiveReport } from "../shared/reporting";
import { type ActorResult, BotActor } from "./actor";
import { ConcurrencyLimiter } from "./limiter";

interface LiveOptions {
  actorCount: number;
  duration: number; // ms
  serverUrl: string;
}

interface LiveConfig {
  serverUrl: string;
  rpcUrl: string;
  wsUrl: string;
  actorCount: number;
  duration: number;
  maxConcurrent: number;
  spawnDelay: { min: number; max: number };
}

export async function runLive(options: LiveOptions): Promise<void> {
  const config: LiveConfig = {
    serverUrl: options.serverUrl,
    rpcUrl: `${options.serverUrl}/rpc/`,
    wsUrl: options.serverUrl.replace("http", "ws") + "/ws",
    actorCount: options.actorCount,
    duration: options.duration,
    maxConcurrent: Math.min(options.actorCount, 5),
    spawnDelay: { min: 2000, max: 10000 },
  };

  logger.info("🚀 Starting Live Simulator");
  logger.info(`   Actors: ${config.actorCount}`);
  logger.info(`   Duration: ${(config.duration / 1000).toFixed(0)}s`);
  logger.info(`   Server: ${config.serverUrl}`);
  logger.info(`   Max Concurrent: ${config.maxConcurrent}`);
  logger.info("");

  const limiter = new ConcurrencyLimiter(config.maxConcurrent);
  const actors: BotActor[] = [];
  const results: ActorResult[] = [];
  const errors: { actorId: string; error: string }[] = [];

  let running = true;

  // Graceful shutdown
  const shutdown = () => {
    logger.info("\n🛑 Shutting down...");
    running = false;
    for (const actor of actors) {
      actor.stop();
    }
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  const startTime = Date.now();

  // Spawn actors on staggered schedule
  for (let i = 0; i < config.actorCount && running; i++) {
    // Stagger spawn
    const delay =
      config.spawnDelay.min + Math.random() * (config.spawnDelay.max - config.spawnDelay.min);
    if (i > 0) {
      await new Promise((resolve) => setTimeout(resolve, delay));
    }

    // Check duration limit
    if (Date.now() - startTime > config.duration) {
      logger.info("⏰ Duration limit reached, stopping spawns");
      break;
    }

    const actor = new BotActor(
      config.serverUrl,
      config.rpcUrl,
      config.wsUrl,
      "", // operatorId - will be fetched
      limiter,
    );

    actors.push(actor);

    // Run actor (non-blocking)
    actor
      .run()
      .then((result) => {
        results.push(result);
        if (result.errors > 0) {
          errors.push({
            actorId: result.actorId,
            error: `${result.errors} errors during run`,
          });
        }
        process.stdout.write(
          `\r🎭 Actors: ${results.length}/${actors.length} completed | Status: ${result.status} | Spins: ${result.totalSpins}`,
        );
      })
      .catch((e: any) => {
        errors.push({ actorId: actor.id, error: e.message });
      });
  }

  // Wait for all actors to finish or timeout
  logger.info("\n⏳ Waiting for actors to complete...");

  const maxWait = config.duration + 30000; // Extra 30s grace period
  const waitStart = Date.now();

  while (running && Date.now() - waitStart < maxWait) {
    const activeCount = actors.filter(
      (a) => a.status !== "completed" && a.status !== "error" && a.status !== "idle",
    ).length;

    if (activeCount === 0 && results.length + errors.length >= actors.length) {
      break;
    }

    process.stdout.write(
      `\r🎭 Active: ${activeCount} | Completed: ${results.length} | Errors: ${errors.length}`,
    );
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  // Generate report
  const completedActors = results.filter((r) => r.status === "completed").length;
  const totalSpins = results.reduce((s, r) => s + r.totalSpins, 0);
  const totalBet = results.reduce((s, r) => s + r.totalBet, 0);
  const totalWon = results.reduce((s, r) => s + r.totalWon, 0);
  const avgDuration =
    results.length > 0 ? results.reduce((s, r) => s + r.durationMs, 0) / results.length : 0;

  printLiveReport({
    totalActors: actors.length,
    completedActors,
    errorRate: actors.length > 0 ? errors.length / actors.length : 0,
    totalSpins,
    totalBet,
    totalWon,
    avgSessionDurationMs: avgDuration,
    errors,
  });

  process.off("SIGINT", shutdown);
  process.off("SIGTERM", shutdown);

  logger.info("\n✅ Live simulation complete!");
}

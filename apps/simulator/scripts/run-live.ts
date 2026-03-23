import { type ChildProcess, spawn } from "node:child_process";
import { resolve } from "node:path";

const SERVER_URL = "http://localhost:3000";
const HEALTH_CHECK_URL = `${SERVER_URL}/health`;
const MAX_WAIT_MS = 30000;
const CHECK_INTERVAL_MS = 500;

async function waitForServer(url: string, maxWait: number): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < maxWait) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      await new Promise((r) => setTimeout(r, CHECK_INTERVAL_MS));
    }
  }
  return false;
}

async function main() {
  let server: ChildProcess | null = null;

  console.log(`⏳ Checking for existing server at ${HEALTH_CHECK_URL}...`);
  const alreadyRunning = await waitForServer(HEALTH_CHECK_URL, 5000);

  if (!alreadyRunning) {
    console.log("🚀 Starting server...");
    server = spawn("bun", ["run", "dev"], {
      cwd: resolve(import.meta.dirname, "../../server"),
      stdio: "pipe",
      env: { ...process.env, PORT: "3000", NODE_ENV: "development" },
    });

    server.stdout?.on("data", (data) => {
      process.stdout.write(`[server] ${data}`);
    });
    server.stderr?.on("data", (data) => {
      process.stderr.write(`[server] ${data}`);
    });

    console.log(`⏳ Waiting for server at ${HEALTH_CHECK_URL}...`);
    const ready = await waitForServer(HEALTH_CHECK_URL, MAX_WAIT_MS);

    if (!ready) {
      console.error("❌ Server failed to start within 30s");
      server.kill();
      process.exit(1);
    }
  } else {
    console.log("✅ Server already running\n");
  }

  console.log("🎭 Starting live simulator...");
  const simulator: ChildProcess = spawn("bun", ["run", "src/index.ts", "live"], {
    cwd: resolve(import.meta.dirname, ".."),
    stdio: "inherit",
    env: {
      ...process.env,
      SIMULATION_SAFETY_LATCH: "I_KNOW_WHAT_I_AM_DOING",
    },
  });

  const cleanup = () => {
    console.log("\n🛑 Shutting down...");
    simulator.kill();
    server?.kill();
  };

  process.on("SIGINT", cleanup);
  process.on("SIGTERM", cleanup);

  simulator.on("exit", (code) => {
    server?.kill();
    process.exit(code ?? 0);
  });
}

main().catch((e) => {
  console.error("Fatal:", e);
  process.exit(1);
});

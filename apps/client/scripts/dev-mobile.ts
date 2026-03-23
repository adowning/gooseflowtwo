import { execSync, spawn } from "child_process";
import os from "os";
import { parseArgs } from "util";

// Parse arguments to get potential --tunnel argument
const { values } = parseArgs({
  args: Bun.argv.slice(2),
  options: {
    tunnel: {
      type: "string",
    },
  },
  strict: true,
  allowPositionals: true,
});

function getLocalIp(): string | null {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]!) {
      // Find a non-internal IPv4 address
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }
  return null;
}

async function run() {
  const tunnelUrl = values.tunnel;
  let devServerUrl = "";

  if (tunnelUrl) {
    console.log(`[mobile] Using Cloudflare tunnel URL: ${tunnelUrl}`);
    devServerUrl = tunnelUrl;
  } else {
    const localIp = getLocalIp();
    if (!localIp) {
      console.error(
        "[mobile] Could not determine local IP address. Are you connected to a network?",
      );
      process.exit(1);
    }
    const port = 5173; // Vite default or configured port
    devServerUrl = `http://${localIp}:${port}`;
    console.log(`[mobile] Using local IP address: ${devServerUrl}`);
  }

  // Set the environment variable for capacitor.config.ts
  Bun.env.CAP_DEV_SERVER_URL = devServerUrl;

  console.log("[mobile] Starting Vite dev server...");

  // 1. Spawn Vite dev server
  const viteProcess = spawn("bun", ["run", "vite", "--host"], {
    stdio: "inherit",
    env: Bun.env,
  });

  // 2. Wait a moment to ensure Vite writes config (if needed) and starts.
  // We need to wait a tiny bit to make sure to not sync before Vite is ready if there's any file writing,
  // but capacitor just needs the config, which we are injecting.
  await new Promise((resolve) => setTimeout(resolve, 2000));

  console.log("[mobile] Syncing Capacitor changes...");

  // 3. Run cap copy android to push the new capacitor.config.ts to the android project
  const capCopy = spawn("bunx", ["cap", "copy", "android"], {
    stdio: "inherit",
    env: Bun.env,
  });

  await new Promise<void>((resolve, reject) => {
    capCopy.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`cap copy failed with code ${code}`));
    });
  });

  console.log("[mobile] Running Android app. Make sure your device/emulator is connected...");

  // 4. Run cap run android
  const capRunArgs = ["cap", "run", "android"];

  let isWaydroid = false;
  try {
    const devicesOutput = execSync("adb devices -l", { encoding: "utf-8" });

    // Priority 1: Check if Waydroid is already running and visible to ADB
    const waydroidMatch = devicesOutput
      .split("\n")
      .find((line) => line.toLowerCase().includes("waydroid") && line.includes("device"));
    if (waydroidMatch) {
      const targetId = waydroidMatch.trim().split(/\s+/)[0];
      if (targetId) {
        console.log(`\n[mobile] 📱 Waydroid detected! Auto-targeting (ID: ${targetId})\n`);
        isWaydroid = true;
        capRunArgs.push("--target", targetId);
      }
    } else {
      // Priority 2: Fallback to Samsung if available
      const match = devicesOutput
        .split("\n")
        .find((line) => line.includes("SM_G991U") && line.includes("device"));
      if (match) {
        const targetId = match.trim().split(/\s+/)[0];
        if (targetId) {
          console.log(`\n[mobile] 🎯 Auto-targeting Samsung SM-G991U (ID: ${targetId})\n`);
          capRunArgs.push("--target", targetId);
        }
      }
    }
  } catch {
    // If ADB fails, we'll fallback to normal behavior
  }

  // Optimization: If using Waydroid, override the Dev Server URL to point to the host gateway
  if (isWaydroid) {
    const waydroidHostIp = "192.168.240.1";
    const port = 5173;
    devServerUrl = `http://${waydroidHostIp}:${port}`;
    Bun.env.CAP_DEV_SERVER_URL = devServerUrl;
    console.log(
      `[mobile] 🚀 Waydroid detected: Redirecting Dev Server to host gateway (${devServerUrl})`,
    );

    // Ensure Waydroid is in multi-window mode for standalone app windows
    try {
      execSync("waydroid prop set ro.waydroid.multi_windows true", {
        stdio: "ignore",
      });
    } catch {
      console.warn("[mobile] ⚠️ Failed to set Waydroid multi-window mode.");
    }
  }

  const capRun = spawn("bunx", capRunArgs, {
    stdio: "inherit",
    env: Bun.env,
  });

  let _targetIdPass: string | undefined;
  if (capRunArgs.length > 3) {
    _targetIdPass = capRunArgs[4];
  }

  capRun.on("close", (code) => {
    console.log(`[mobile] cap run android exited with code ${code}`);
    // Now that the app is installed and launched by cap run, let's open DevTools
    if (code === 0) {
      autoOpenDevTools().catch((e) => console.error("[mobile] Initializing DevTools failed:", e));
    }
  });

  viteProcess.on("close", (code) => {
    console.log(`[mobile] Vite process exited with code ${code}`);
    process.exit(code ?? 0);
  });
}
async function autoOpenDevTools() {
  const inspectUrl = "chrome://inspect/#devices";
  console.log(`\n[mobile] 🚀 Please inspect the app via Chrome DevTools.`);
  console.log(`[mobile] Link: ${inspectUrl}  <-- (Copy & Paste this into Chrome!)\n`);

  // Give it a tiny bit of time to make sure the ADB daemon is fully aware of the new WebView
  await new Promise((r) => setTimeout(r, 2000));

  const platform = os.platform();
  try {
    // Using spawn with detached: true so it doesn't block the script
    if (platform === "linux") {
      try {
        execSync("which google-chrome", { stdio: "ignore" });
        spawn("google-chrome", [inspectUrl], {
          detached: true,
          stdio: "ignore",
        });
      } catch {
        try {
          execSync("which chromium-browser", { stdio: "ignore" });
          spawn("chromium-browser", [inspectUrl], {
            detached: true,
            stdio: "ignore",
          });
        } catch {
          spawn("xdg-open", [inspectUrl], { detached: true, stdio: "ignore" });
        }
      }
    } else if (platform === "darwin") {
      spawn("open", ["-a", "Google Chrome", inspectUrl], {
        detached: true,
        stdio: "ignore",
      });
    } else if (platform === "win32") {
      spawn("cmd", ["/c", "start", "chrome", inspectUrl], {
        detached: true,
        stdio: "ignore",
      });
    } else {
      spawn("xdg-open", [inspectUrl], { detached: true, stdio: "ignore" });
    }
  } catch {
    console.log(
      `[mobile] ⚠️ Could not automatically launch browser. Please open the link above manually.`,
    );
  }
}

run().catch((err) => {
  console.error("[mobile] Error:", err);
  process.exit(1);
});

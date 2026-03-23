import { execSync, spawn } from "child_process";
import readline from "readline";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const question = (query: string): Promise<string> => {
  return new Promise((resolve) => {
    rl.question(query, resolve);
  });
};

async function runCommand(command: string, args: string[]) {
  return new Promise<void>((resolve, reject) => {
    const proc = spawn(command, args, { stdio: "inherit" });
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Command ${command} ${args.join(" ")} failed with code ${code}`));
    });
  });
}

// Parses `adb mdns services`
function getMdnsServices(
  type: "_adb-tls-pairing" | "_adb-tls-connect",
): { name: string; ipPort: string }[] {
  try {
    const output = execSync("adb mdns services", { encoding: "utf-8" });
    const lines = output.split("\n");
    const services: { name: string; ipPort: string }[] = [];

    for (const line of lines) {
      if (line.includes(type)) {
        const parts = line.trim().split(/\s+/);
        if (parts.length >= 2) {
          const name = parts[0].replace(type + "._tcp.", "");
          const ipPort = parts[parts.length - 1]; // Assume last part is IP:Port
          services.push({ name, ipPort });
        }
      }
    }
    return services;
  } catch {
    return [];
  }
}

async function run() {
  console.log("\n📱 --- ADB Wi-Fi Connect & Pair --- 📱\n");
  console.log("Ensure your Android phone and PC are on the same Wi-Fi network.");

  const action = await question(
    "Do you need to [p]air a new device or [c]onnect an already paired device? (p/c): ",
  );

  if (action.toLowerCase().startsWith("p")) {
    console.log("\n--- Pairing Mode (Android 11+) ---");
    console.log("1. On your phone, go to Developer Options -> Wireless Debugging.");
    console.log('2. Tap "Pair device with pairing code".');
    console.log("\nScanning for devices broadcasting pairing service...");

    // Give ADB a second to discover services if just turned on
    await new Promise((r) => setTimeout(r, 2000));

    const services = getMdnsServices("_adb-tls-pairing");
    let targetIpPort = "";

    if (services.length > 0) {
      console.log("Found devices:");
      services.forEach((s, idx) => {
        console.log(`  [${idx + 1}] ${s.name} at ${s.ipPort}`);
      });
      const selection = await question(
        `Select a device [1-${services.length}] or press Enter for manual: `,
      );
      const parsedSelection = parseInt(selection);
      if (!isNaN(parsedSelection) && parsedSelection > 0 && parsedSelection <= services.length) {
        targetIpPort = services[parsedSelection - 1]!.ipPort;
      }
    }

    if (!targetIpPort) {
      targetIpPort = await question(
        "\nEnter the IP address and Port manually (e.g., 192.168.1.100:43210): ",
      );
    }

    if (!targetIpPort) {
      console.log("IP and Port required.");
      process.exit(1);
    }

    const code = await question("Enter the 6-digit Wi-Fi pairing code: ");

    if (!code) {
      console.log("Pairing code required.");
      process.exit(1);
    }

    console.log(`\nPairing to ${targetIpPort} with code ${code}...`);
    try {
      await runCommand("adb", ["pair", targetIpPort.trim(), code.trim()]);
      console.log("\n✅ Pairing successful! Now let's connect.");

      // Auto-fallback to connect logic after pairing
      console.log("\nScanning for devices broadcasting connect service...");
      await new Promise((r) => setTimeout(r, 2000));
      const connectServices = getMdnsServices("_adb-tls-connect");
      let connectTarget = "";

      if (connectServices.length > 0) {
        if (connectServices.length === 1) {
          connectTarget = connectServices[0]!.ipPort;
        } else {
          console.log("Found devices:");
          connectServices.forEach((s, idx) => {
            console.log(`  [${idx + 1}] ${s.name} at ${s.ipPort}`);
          });
          const sel = await question(`Select a device to connect [1-${connectServices.length}]: `);
          const ans = parseInt(sel);
          if (!isNaN(ans) && ans > 0 && ans <= connectServices.length) {
            connectTarget = connectServices[ans - 1]!.ipPort;
          }
        }
      }

      if (connectTarget) {
        console.log(`\nConnecting to ${connectTarget}...`);
        await runCommand("adb", ["connect", connectTarget.trim()]);
        console.log("\n✅ Success! Your device is now connected over Wi-Fi.");
        console.log("You can now run `bun run dev:mobile`.");
        rl.close();
        return;
      }
    } catch {
      console.error(
        "\n❌ Pairing failed. Ensure the code and IP:Port are correct and the dialog is still open on your phone.",
        e,
      );
      process.exit(1);
    }
  }

  // Pure connect step (if they chose 'c' or auto-connect failed)
  console.log("\n--- Connect Mode ---");
  console.log("1. On your phone, go to Developer Options -> Wireless Debugging (Main Screen).");
  console.log("\nScanning for devices broadcasting connect service...");

  await new Promise((r) => setTimeout(r, 2000));
  const connectServices = getMdnsServices("_adb-tls-connect");
  let connectTargetIpPort = "";

  if (connectServices.length > 0) {
    console.log("Found devices:");
    connectServices.forEach((s, idx) => {
      console.log(`  [${idx + 1}] ${s.name} at ${s.ipPort}`);
    });
    const selection = await question(
      `Select a device to connect [1-${connectServices.length}] or press Enter for manual: `,
    );
    const parsedSelection = parseInt(selection);
    if (
      !isNaN(parsedSelection) &&
      parsedSelection > 0 &&
      parsedSelection <= connectServices.length
    ) {
      connectTargetIpPort = connectServices[parsedSelection - 1]!.ipPort;
    }
  }

  if (!connectTargetIpPort) {
    connectTargetIpPort = await question(
      "\nEnter the Connect IP address and Port manually (e.g. 192.168.1.100:33333)\nNote: This port is usually DIFFERENT from the pairing port!: ",
    );
  }

  if (!connectTargetIpPort) {
    console.log("IP and Port required.");
    process.exit(1);
  }

  console.log(`\nConnecting to ${connectTargetIpPort}...`);
  try {
    await runCommand("adb", ["connect", connectTargetIpPort.trim()]);
    console.log("\n✅ Success! Your device is now connected over Wi-Fi.");
    console.log("You can now run `bun run dev:mobile`.");
  } catch (e) {
    console.error("\n❌ Connection failed:", e);
  }

  rl.close();
}

run().catch((err) => {
  console.error("[adb-wifi] Error:", err);
  process.exit(1);
});

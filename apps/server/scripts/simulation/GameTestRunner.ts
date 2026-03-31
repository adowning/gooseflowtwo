import { $, type Subprocess, spawn } from "bun";
import fs from "fs";
import path from "path";
import { logger } from "@cashflow/api";
import type { BaseProvider, ProviderConfig } from "./providers/BaseProvider";
import { HacksawProvider } from "./providers/HacksawProvider";
import { KickAssProvider } from "./providers/KickAssProvider";
import { NolimitProvider } from "./providers/NolimitProvider";
import { RedTigerProvider } from "./providers/RedTigerProvider";
import { RelaxProvider } from "./providers/RelaxProvider";

const TOKEN_FILE = path.join(import.meta.dir, "../.auth-token");
const API_BASE = "http://localhost:3000";

export interface GameInfo {
  name: string;
  title: string;
  developer: string | null;
}

export interface TestResult {
  gameName: string;
  developer: string;
  success: boolean;
  error?: string;
  spinsCompleted: number;
  duration: number;
}

export class GameTestRunner {
  private serverProcess: Subprocess | null = null;
  private baseUrl: string;
  private logsDir: string;
  private results: TestResult[] = [];
  private testLogStream: fs.WriteStream | null = null;
  private authToken: string | null = null;

  constructor(baseUrl: string = "http://localhost:5173") {
    this.baseUrl = baseUrl;
    this.logsDir = path.join(import.meta.dir, "../logs");
    if (!fs.existsSync(this.logsDir)) {
      fs.mkdirSync(this.logsDir, { recursive: true });
    }
  }

  log(message: string) {
    const logLine = `[${new Date().toISOString()}] ${message}`;
    logger.info(logLine);
    this.testLogStream?.write(logLine + "\n");
  }

  private loadToken(): string | null {
    if (fs.existsSync(TOKEN_FILE)) {
      const token = fs.readFileSync(TOKEN_FILE, "utf-8").trim();
      if (token && token.length > 10) {
        this.log(`🔑 Loaded cached token from ${TOKEN_FILE}`);
        return token;
      }
    }
    return null;
  }

  private saveToken(token: string): void {
    fs.writeFileSync(TOKEN_FILE, token);
    this.log(`🔑 Saved token to ${TOKEN_FILE}`);
  }

  private clearToken(): void {
    if (fs.existsSync(TOKEN_FILE)) {
      fs.unlinkSync(TOKEN_FILE);
      this.log(`🔑 Cleared cached token`);
    }
  }

  async ensureAuthToken(): Promise<string> {
    const cached = this.loadToken();
    if (cached) {
      this.authToken = cached;
      return cached;
    }

    this.log("🔐 No cached token, logging in as test user...");

    const loginResponse = await fetch(`${API_BASE}/auth/sign-in/username`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "asdf",
        password: "asdfasdf",
      }),
    });

    if (loginResponse.ok) {
      const setCookie = loginResponse.headers.get("set-cookie");
      let token = null;

      if (setCookie) {
        const match = setCookie.match(/better-auth\.session_token=([^;]+)/);
        if (match) {
          token = match[1];
        }
      }

      const body = (await loginResponse.json()) as {
        token?: string;
        session?: { token?: string };
      };
      token = token || body.token || body.session?.token;

      if (token) {
        this.saveToken(token);
        this.authToken = token;
        this.log('✅ Logged in as test user "asdf"');
        return token;
      }
    }

    this.log(`⚠️ Login as 'asdf' failed (${loginResponse.status}), attempting registration...`);

    const registerPayload = {
      name: "tester",
      password: "testing123",
      email: "test@test.com",
      image: "test",
      username: "tester",
    };

    try {
      const regResponse = await fetch(`${API_BASE}/auth/sign-up/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(registerPayload),
      });

      if (regResponse.ok) {
        this.log('✅ Test user "tester" registered');
      } else {
        const body = await regResponse.text();
        this.log(`⚠️ Registration returned ${regResponse.status}: ${body.slice(0, 100)}`);
      }
    } catch (e) {
      this.log(`⚠️ Registration error: ${e}`);
    }

    this.log('🔐 Logging in as "tester"...');
    const testerLogin = await fetch(`${API_BASE}/auth/sign-in/username`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "tester",
        password: "testing123",
      }),
    });

    if (!testerLogin.ok) {
      const body = await testerLogin.text();
      throw new Error(`Login failed: ${testerLogin.status} - ${body}`);
    }

    const setCookie = testerLogin.headers.get("set-cookie");
    let token = null;

    if (setCookie) {
      const match = setCookie.match(/better-auth\.session_token=([^;]+)/);
      if (match) {
        token = match[1];
      }
    }

    const body = (await testerLogin.json()) as {
      token?: string;
      session?: { token?: string };
    };
    token = token || body.token || body.session?.token;

    if (!token) {
      throw new Error("No token received from login");
    }

    this.saveToken(token);
    this.authToken = token;
    return token;
  }

  async killPorts() {
    this.log("🔪 Killing processes on ports 5173 and 3000...");
    try {
      await $`fuser -k 5173/tcp 2>/dev/null || true`.quiet();
      await $`fuser -k 3000/tcp 2>/dev/null || true`.quiet();
      this.log("✅ Ports cleared");
    } catch {
      this.log("⚠️ Could not kill ports (may be unused)");
    }
  }

  private serverStdoutReader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private serverStderrReader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private logStreamActive = false;

  async startDevServer(): Promise<void> {
    await this.killPorts();

    this.log("🚀 Starting dev server with `bun dev`...");
    this.serverProcess = spawn({
      cmd: ["bun", "dev"],
      cwd: path.join(import.meta.dir, "../../.."),
      stdout: "pipe",
      stderr: "pipe",
    });

    const stdout = this.serverProcess.stdout;
    const stderr = this.serverProcess.stderr;

    if (typeof stdout === "number" || !stdout) {
      throw new Error("Failed to get stdout stream from server process");
    }
    if (typeof stderr === "number" || !stderr) {
      throw new Error("Failed to get stderr stream from server process");
    }

    this.serverStdoutReader = stdout.getReader();
    this.serverStderrReader = stderr.getReader();
    this.logStreamActive = true;

    const logLine = (prefix: string, data: string) => {
      const lines = data.split("\n").filter((l) => l.trim());
      for (const line of lines) {
        const formatted = `[${prefix}] ${line}`;
        logger.info(formatted);
        this.testLogStream?.write(formatted + "\n");
      }
    };

    const readStderr = async () => {
      while (this.logStreamActive) {
        try {
          const { done, value } = await this.serverStderrReader!.read();
          if (done) break;
          const chunk = new TextDecoder().decode(value);
          logLine("server", chunk);
        } catch {
          break;
        }
      }
    };
    readStderr();

    let output = "";
    const timeout = setTimeout(() => {
      this.log("⚠️ Dev server startup timeout, assuming ready");
    }, 90000);

    try {
      while (this.logStreamActive) {
        const { done, value } = await this.serverStdoutReader!.read();
        if (done) break;
        const chunk = new TextDecoder().decode(value);
        output += chunk;
        logLine("dev", chunk);

        if (output.includes("localhost:5173") || output.includes("ready in")) {
          clearTimeout(timeout);
          this.log("✅ Dev server ready");
          break;
        }
      }
    } catch {
      this.log("⚠️ Stdout reader stopped");
    }

    const continueReading = async () => {
      while (this.logStreamActive) {
        try {
          const { done, value } = await this.serverStdoutReader!.read();
          if (done) break;
          const chunk = new TextDecoder().decode(value);
          logLine("dev", chunk);
        } catch {
          break;
        }
      }
    };
    continueReading();

    await new Promise((resolve) => setTimeout(resolve, 5000));
  }

  async stopDevServer(): Promise<void> {
    if (this.serverProcess) {
      this.log("🛑 Stopping dev server...");
      this.serverProcess.kill();
      this.serverProcess = null;
      await this.killPorts();
    }
  }

  async getGames(): Promise<GameInfo[]> {
    this.log("📋 Fetching games from API...");
    try {
      if (!this.authToken) {
        await this.ensureAuthToken();
      }

      const response = await fetch(`${API_BASE}/rpc/games/list`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.authToken}`,
          Cookie: `better-auth.session_token=${this.authToken}`,
        },
        body: JSON.stringify({ page: 1, perPage: 100 }),
      });
      if (!response.ok) {
        const body = await response.text();
        this.log(`⚠️ API returned ${response.status}: ${body.slice(0, 200)}`);
        throw new Error(`API returned ${response.status}`);
      }
      const data = (await response.json()) as {
        items: Array<{ name: string; title: string; developer: string }>;
      };
      const filtered = data.items.filter((g) => g.developer && g.developer !== "house");
      this.log(`📊 Found ${filtered.length} games`);
      return filtered;
    } catch (error) {
      this.log(`⚠️ Failed to fetch games from API: ${error}`);
      this.log("📌 Using fallback game list...");
      return [{ name: "RipCityHS", title: "Rip City", developer: "hacksaw" }];
    }
  }

  async getOneGamePerDeveloper(): Promise<GameInfo[]> {
    const targetDevelopers = ["hacksaw", "nolimit", "relaxg", "redtiger"];
    const games = await this.getGames();
    const selected: GameInfo[] = [];

    for (const dev of targetDevelopers) {
      const devGames = games.filter((g) => g.developer?.toLowerCase() === dev);
      if (devGames.length > 0) {
        const randomGame = devGames[Math.floor(Math.random() * devGames.length)]!;
        selected.push(randomGame);
        this.log(`🎲 Selected ${randomGame.name} for ${dev}`);
      } else {
        this.log(`⚠️ No games found for developer: ${dev}`);
      }
    }

    return selected;
  }

  getProvider(developer: string, config: ProviderConfig): BaseProvider | null {
    switch (developer.toLowerCase()) {
      case "hacksaw":
        return new HacksawProvider(config);
      case "nolimit":
        return new NolimitProvider(config);
      case "relaxg":
      case "relax":
        return new RelaxProvider(config);
      case "redtiger":
      case "red_tiger":
        return new RedTigerProvider(config);
      case "kickass":
      case "kick_ass":
        return new KickAssProvider(config);
      default:
        this.log(`⚠️ Unknown provider: ${developer}`);
        return null;
    }
  }

  async testGame(game: GameInfo, spinsPerGame: number = 3): Promise<TestResult> {
    const startTime = Date.now();
    const result: TestResult = {
      gameName: game.name,
      developer: game.developer || "unknown",
      success: false,
      spinsCompleted: 0,
      duration: 0,
    };

    const config: ProviderConfig = {
      baseUrl: this.baseUrl,
      gameId: game.name,
      gameTitle: game.title,
      credentials: {
        username: "tester",
        password: "testing123",
      },
    };

    const provider = this.getProvider(game.developer || "", config);
    if (!provider) {
      result.error = `No provider for developer: ${game.developer}`;
      result.duration = Date.now() - startTime;
      return result;
    }

    try {
      this.log(`🎮 Testing ${game.name} (${game.developer})...`);

      await provider.setup();

      await provider.login();

      if (provider.hasErrors()) {
        const loginErrors = provider.getErrors();
        this.log(`⚠️ Errors after login: ${loginErrors.length}`);
      }

      await provider.launchGame();

      const isLoaded = await provider.verifyGameLoaded();
      if (!isLoaded) {
        const errors = provider.getErrors();
        const errorMsg =
          errors.length > 0
            ? `Game failed to load. Errors: ${errors.slice(0, 3).join("; ")}`
            : "Game failed to load";
        throw new Error(errorMsg);
      }

      if (provider.hasErrors()) {
        const criticalErrors = provider
          .getErrors()
          .filter(
            (e) =>
              e.includes("CORS") ||
              e.includes("401") ||
              e.includes("authenticate") ||
              e.includes("network"),
          );
        if (criticalErrors.length > 0) {
          throw new Error(`Critical errors after load: ${criticalErrors.join("; ")}`);
        }
      }

      this.log(`✅ Game loaded, performing ${spinsPerGame} spins...`);
      provider.clearErrors();

      for (let i = 0; i < spinsPerGame; i++) {
        const spinSuccess = await provider.spin();

        if (!spinSuccess) {
          const errors = provider.getErrors();
          this.log(
            `❌ Spin ${i + 1} failed. Errors: ${errors.length > 0 ? errors.slice(0, 2).join("; ") : "Unknown error"}`,
          );
          result.error = `Spin ${i + 1} failed: ${errors.length > 0 ? errors[0] : "Unknown error"}`;
          break;
        }

        this.log(`🎰 Spin ${i + 1}/${spinsPerGame} completed`);
        result.spinsCompleted++;
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }

      if (result.spinsCompleted === spinsPerGame) {
        await provider.takeScreenshot(`${game.name}_complete`);
        result.success = true;
        this.log(`✅ ${game.name} test passed (${result.spinsCompleted} spins)`);
      } else {
        this.log(`⚠️ ${game.name} test incomplete: ${result.spinsCompleted}/${spinsPerGame} spins`);
      }

      await provider.teardown();
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      result.error = errorMsg;
      this.log(`❌ ${game.name} test failed: ${errorMsg}`);
      await provider.takeScreenshot(`${game.name}_error`).catch(() => {});

      const allErrors = provider.getErrors();
      if (allErrors.length > 0) {
        this.log(`📋 Captured errors during test:`);
        allErrors.slice(0, 5).forEach((e) => this.log(`   - ${e}`));
      }

      this.log(`🛑 Halting on error - browser left open for debugging`);
      this.log(`📸 Check screenshots at: /home/ash/Documents/screenshots/`);
      this.log(`📋 Check logs at: ${this.logsDir}/`);
      throw error;
    }

    result.duration = Date.now() - startTime;
    return result;
  }

  async runAll(
    gamesList?: GameInfo[],
    spinsPerGame: number = 3,
    mode?: "alldevs",
  ): Promise<TestResult[]> {
    const logFile = path.join(this.logsDir, `test_run_${Date.now()}.log`);
    this.testLogStream = fs.createWriteStream(logFile, { flags: "a" });

    this.log("🚀 Starting E2E Game Test Runner...");
    this.log(`📝 Log file: ${logFile}`);

    try {
      await this.startDevServer();

      await this.ensureAuthToken();

      let gamesToTest: GameInfo[];
      if (gamesList) {
        gamesToTest = gamesList;
      } else if (mode === "alldevs") {
        gamesToTest = await this.getOneGamePerDeveloper();
      } else {
        gamesToTest = await this.getGames();
      }

      this.log(`🎮 Testing ${gamesToTest.length} games, ${spinsPerGame} spins each`);

      for (const game of gamesToTest) {
        const result = await this.testGame(game, spinsPerGame);
        this.results.push(result);

        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    } finally {
      await this.stopDevServer();
      this.testLogStream?.end();
    }

    this.printSummary();
    return this.results;
  }

  printSummary(): void {
    const passed = this.results.filter((r) => r.success).length;
    const failed = this.results.filter((r) => !r.success).length;
    const totalDuration = this.results.reduce((sum, r) => sum + r.duration, 0);

    this.log("\n" + "=".repeat(60));
    this.log("📊 TEST SUMMARY");
    this.log("=".repeat(60));
    this.log(`✅ Passed: ${passed}`);
    this.log(`❌ Failed: ${failed}`);
    this.log(`📈 Total: ${this.results.length}`);
    this.log(`⏱️  Total Duration: ${(totalDuration / 1000).toFixed(1)}s`);

    if (failed > 0) {
      this.log("\n❌ Failed Games:");
      for (const result of this.results.filter((r) => !r.success)) {
        this.log(`   - ${result.gameName} (${result.developer}): ${result.error}`);
      }
    }

    this.log("=".repeat(60));
  }
}

import fs from "fs";
import path from "path";

export interface ProviderConfig {
  baseUrl: string;
  gameId: string;
  gameTitle: string;
  credentials?: {
    username: string;
    password?: string;
  };
}

export interface GameEvent {
  type: string;
  data?: unknown;
  timestamp: number;
}

export interface SpinResult {
  success: boolean;
  error?: string;
  winAmount?: number;
}

export abstract class BaseProvider {
  protected consoleLogs: string[] = [];
  protected logFileStream: fs.WriteStream | null = null;
  protected screenshotDir = "/home/ash/Documents/screenshots";
  protected logsDir = "/home/ash/Documents/cashflow/packages/taiko/logs";
  protected gameEvents: GameEvent[] = [];
  protected errors: string[] = [];
  protected lastSpinResult: SpinResult | null = null;
  protected bridgeState: {
    isReady: boolean;
    isGameLoaded: boolean;
    isOngoingRound: boolean;
    currentBetAmount: number;
    currentBalance: number;
  } = {
    isReady: false,
    isGameLoaded: false,
    isOngoingRound: false,
    currentBetAmount: 0,
    currentBalance: 0,
  };

  constructor(protected config: ProviderConfig) {}

  async setup() {
    if (!fs.existsSync(this.screenshotDir)) {
      fs.mkdirSync(this.screenshotDir, { recursive: true });
    }
    if (!fs.existsSync(this.logsDir)) {
      fs.mkdirSync(this.logsDir, { recursive: true });
    }

    const logFile = path.join(this.logsDir, `test_${Date.now()}.log`);
    this.logFileStream = fs.createWriteStream(logFile, { flags: "a" });
  }

  getErrors(): string[] {
    return this.errors;
  }

  hasErrors(): boolean {
    return this.errors.length > 0;
  }

  clearErrors() {
    this.errors = [];
  }

  async teardown() {
    this.logFileStream?.end();
  }

  async takeScreenshot(_name: string) {
    const _filePath = path.join(this.screenshotDir, `${_name}_${Date.now()}.png`);
  }

  async login() {}

  protected async clickGameCard(): Promise<void> {
    const _gameTitle = this.config.gameTitle;
    const _gameId = this.config.gameId;
  }

  abstract launchGame(): Promise<void>;
  abstract verifyGameLoaded(): Promise<boolean>;
  abstract spin(): Promise<boolean>;
}

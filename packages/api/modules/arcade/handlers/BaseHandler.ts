import type { EventEmitter } from "events";
import type { SystemAdapter } from "../services/SystemAdapter";
import { WalletCache } from "../services/WalletCache";

export interface FishData {
  curFishUID: number;
  fishId: number;
  fishHealth: number;
  fishPay: number;
  fishTime: number;
}

export interface ArcadeMessage {
  json?: Record<string, unknown>;
  fullRequest?: Uint8Array;
  action?: string;
  _startTime?: number;
  [key: string]: unknown;
}

export interface GameData {
  Bet: number;
  BetCnt: number;
  BetArr: number[];
  BetLevel: number;
  GamePause: number;
  WaveTime: number;
  WaveTimeLimit: number;
  CurScene: number;
  IsGroupFish: number;
  Fishes: Record<string, unknown> | unknown[];
  Bullets: unknown[] | Record<string, unknown>;
  freeInfo?: { count: number; index: number };
  slotState?: string;
  [key: string]: unknown;
}

export abstract class BaseHandler {
  protected emitter: EventEmitter;
  protected system: SystemAdapter;
  protected gameData: GameData;
  protected msgHandler: number = 1; // 1 = Ready, 0 = Busy
  protected msgHandlerStack: ArcadeMessage[] = [];
  protected fishesUpdateInterval: ReturnType<typeof setInterval> | number = 0;
  protected gameBalanceInCents: number = 0;
  protected walletCache: WalletCache;
  // --- PERFORMANCE METRICS ---
  private responseTimes: number[] = [];

  constructor(emitter: EventEmitter, system: SystemAdapter) {
    this.emitter = emitter;
    this.system = system;
    this.gameData = this.getInitialGameData();
    this.walletCache = WalletCache.getInstance();
  }

  protected abstract getInitialGameData(): GameData;
  protected abstract handleMessage(data: ArcadeMessage): Promise<void>;
  protected abstract fishesUpdate(): void;

  protected startFishesUpdate(intervalMs: number = 1000) {
    this.stopFishesUpdate();
    // Keep this interval for game state updates (fishes moving),
    // but ensure it doesn't block message processing.
    this.fishesUpdateInterval = setInterval(() => this.fishesUpdate(), intervalMs);
  }

  protected stopFishesUpdate() {
    if (this.fishesUpdateInterval) {
      clearInterval(this.fishesUpdateInterval as number);
      this.fishesUpdateInterval = 0;
    }
  }

  public clearGameData() {
    this.stopFishesUpdate();
    this.msgHandlerStack = [];
  }

  public ClearGameData() {
    this.clearGameData();
  }

  public async IncomingDataHandler(data: ArcadeMessage) {
    // Push to stack and immediately try to process
    this.msgHandlerStack.push(data);
    this.processQueue();
  }
  private trackPerformance(duration: number) {
    this.responseTimes.push(duration);

    if (this.responseTimes.length >= 10) {
      const avg = this.responseTimes.reduce((a, b) => a + b, 0) / this.responseTimes.length;
      const min = Math.min(...this.responseTimes);
      const max = Math.max(...this.responseTimes);

      console.log(
        `[Performance] Last 10 Msgs | Avg: ${avg.toFixed(2)}ms | Fastest: ${min.toFixed(2)}ms | Slowest: ${max.toFixed(2)}ms`,
      );

      this.responseTimes = []; // Reset
    }
  }
  /**
   * High-performance queue processor.
   * Drains the queue sequentially without polling.
   */
  protected async processQueue() {
    // If locked (0) or empty, return immediately
    if (this.msgHandler === 0 || this.msgHandlerStack.length === 0) {
      return;
    }

    // Lock
    this.msgHandler = 0;

    // Drain the queue
    try {
      while (this.msgHandlerStack.length > 0) {
        const dt = this.msgHandlerStack.shift();
        if (!dt) continue;

        try {
          await this.handleMessage(dt);
        } catch (e: unknown) {
          console.error("[BaseHandler] Error processing message:", e);
        } finally {
          // END TIMER & LOG
          if (dt._startTime) {
            const duration = performance.now() - dt._startTime;
            this.trackPerformance(duration);
          }
        }
      }
    } finally {
      // Unlock
      this.msgHandler = 1;

      // Edge case: If messages arrived while we were awaiting handleMessage,
      // run again immediately to drain them.
      if (this.msgHandlerStack.length > 0) {
        this.processQueue();
      }
    }
  }

  protected sendMessage(data: Uint8Array | string | unknown) {
    this.emitter.emit("outcomingMessage", data);
  }

  protected async updateBalance(amount: number) {
    if (this.system.userId) {
      if (amount > 0) {
        this.walletCache.payout(this.system.userId, amount);
      } else if (amount < 0) {
        this.walletCache.wager(this.system.userId, Math.abs(amount));
      }
    }
  }

  protected async getBalance(): Promise<number> {
    if (this.system.userId) {
      return this.walletCache.getBalance(this.system.userId);
    }
    return 0;
  }

  protected async getBank(): Promise<number> {
    const operatorId = this.system.user?.activeOperatorId || "00000000-0000-0000-0000-000000000000";
    return this.walletCache.getBank(operatorId);
  }

  protected async updateBank(amount: number, _type?: string) {
    const operatorId = this.system.user?.activeOperatorId || "00000000-0000-0000-0000-000000000000";
    this.walletCache.topUpBank(operatorId, amount);
  }
}

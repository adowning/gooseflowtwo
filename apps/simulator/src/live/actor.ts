/**
 * Bot actor — single simulated user with state machine behavior.
 *
 * State machine:
 * IDLE → CONNECTING → AUTHENTICATED → DEPOSITING → PLAYING → WITHDRAWING → IDLE
 *                  ↘ ERROR → RETRY (with backoff) → IDLE
 */
import { faker } from "@faker-js/faker";
import { logger } from "@cashflow/api";
import { createId } from "@paralleldrive/cuid2";
import { randInt } from "../shared/utils";
import { Connector } from "./connector";
import { ConcurrencyLimiter } from "./limiter";
import { type ActorProfile, pickProfile } from "./profiles";

export type ActorStatus =
  | "idle"
  | "connecting"
  | "authenticated"
  | "depositing"
  | "playing"
  | "withdrawing"
  | "error"
  | "completed";

export interface ActorError {
  timestamp: number;
  state: ActorStatus;
  message: string;
}

export interface ActorState {
  id: string;
  profile: ActorProfile;
  status: ActorStatus;
  userId: string | null;
  balance: number;
  totalSpins: number;
  totalBet: number;
  totalWon: number;
  errors: ActorError[];
  startedAt: number;
  completedAt: number | null;
}

export interface ActorResult {
  actorId: string;
  profile: string;
  status: ActorStatus;
  totalSpins: number;
  totalBet: number;
  totalWon: number;
  errors: number;
  durationMs: number;
}

export class BotActor {
  state: ActorState;
  private connector: Connector;
  private limiter: ConcurrencyLimiter;
  private email: string;
  private password: string;
  private username: string;
  private running = false;

  constructor(
    private serverUrl: string,
    private rpcUrl: string,
    private wsUrl: string,
    private operatorId: string,
    limiter: ConcurrencyLimiter,
  ) {
    this.profile = pickProfile();
    this.username =
      faker.internet
        .username()
        .replace(/[^a-zA-Z0-9_]/g, "")
        .slice(0, 15) || `bot_${createId().slice(0, 8)}`;
    this.email = `${this.username.toLowerCase()}@example.com`;
    this.password = "password123";

    this.connector = new Connector({ wsUrl: this.wsUrl });
    this.limiter = limiter;

    this.state = {
      id: createId(),
      profile: this.profile,
      status: "idle",
      userId: null,
      balance: 0,
      totalSpins: 0,
      totalBet: 0,
      totalWon: 0,
      errors: [],
      startedAt: Date.now(),
      completedAt: null,
    };
  }

  private profile: ActorProfile;

  get id(): string {
    return this.state.id;
  }

  get status(): ActorStatus {
    return this.state.status;
  }

  private setError(message: string): void {
    this.state.errors.push({
      timestamp: Date.now(),
      state: this.state.status,
      message,
    });
  }

  /**
   * Run the full actor lifecycle.
   */
  async run(): Promise<ActorResult> {
    this.running = true;
    this.state.startedAt = Date.now();

    try {
      // Step 1: Connect + Authenticate
      await this.limiter.run(async () => {
        this.state.status = "connecting";
        const result = await this.connector.register(this.username, this.email, this.password);
        this.state.userId = result.userId;
        this.state.status = "authenticated";
      });

      // Step 2: Deposit
      await this.limiter.run(async () => {
        this.state.status = "depositing";
        const balance = await this.connector.getBalance();
        this.state.balance = balance.creditBalance;
      });

      // Step 3: Play sessions
      this.state.status = "playing";
      const sessionCount = Math.max(1, Math.floor(60 / this.profile.sessionsPerHour));
      const sessionEnd =
        Date.now() +
        this.profile.sessionDuration.min +
        Math.random() * (this.profile.sessionDuration.max - this.profile.sessionDuration.min);

      for (let s = 0; s < sessionCount && this.running && Date.now() < sessionEnd; s++) {
        await this.playSession();

        // Check churn
        if (Math.random() < this.profile.churnProbability) {
          break;
        }

        // Inter-session delay
        await ConcurrencyLimiter.jitter(5000, 15000);
      }

      this.state.status = "completed";
    } catch (e: any) {
      this.state.status = "error";
      this.setError(e.message || "Unknown error");
      logger.error(`[Actor ${this.id}] Error: ${e.message}`);
    } finally {
      this.state.completedAt = Date.now();
      await this.connector.disconnect().catch(() => {});
    }

    return {
      actorId: this.state.id,
      profile: this.profile.name,
      status: this.state.status,
      totalSpins: this.state.totalSpins,
      totalBet: this.state.totalBet,
      totalWon: this.state.totalWon,
      errors: this.state.errors.length,
      durationMs: (this.state.completedAt ?? Date.now()) - this.state.startedAt,
    };
  }

  private async playSession(): Promise<void> {
    // Get games list
    const games = await this.connector.listGames();
    if (games.length === 0) return;

    // Pick a game
    const _game = games[Math.floor(Math.random() * games.length)]!;

    const spins = randInt(this.profile.spinsPerSession.min, this.profile.spinsPerSession.max);

    for (let i = 0; i < spins && this.running; i++) {
      // Simulate a spin (in live mode, this would call the game provider)
      // For now we just simulate the timing + API calls
      this.state.totalSpins++;
      this.state.totalBet += randInt(10, 200);

      // Human-like delay between spins
      await ConcurrencyLimiter.jitter(this.profile.spinInterval.min, this.profile.spinInterval.max);
    }
  }

  stop(): void {
    this.running = false;
  }
}

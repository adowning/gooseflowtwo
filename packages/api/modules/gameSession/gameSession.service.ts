import { eventBus, type GameSessionStatus, type User } from "@cashflow/core";
import { repositories } from "@cashflow/core/db";
import type { Server, ServerWebSocket } from "bun";
import type { Logger } from "../../utils/logger";
import { logger } from "../../utils/logger";
import type { WebSocketData } from "../../types/websocket";
import type { AbstractPlayer } from "../arcade/services/players/AbstractPlayer";
import type { RedTigerSettingsRequest } from "../providers/redtiger/schema";
import { vipService } from "../vip/vip.service";
import type { UnifiedAuthRequest } from "./schema";
import {
  type ActiveSession,
  type CreateSessionOptions,
  DEFAULT_TIMEOUT_CONFIG,
  PRESENCE_TOPIC,
  type PresenceEntry,
  type TimeoutConfig,
} from "./session-types";

/**
 * GameSessionService — Unified service for session management.
 *
 * Manages the full lifecycle of game sessions:
 * - Session CRUD (create, close, restart)
 * - WebSocket attachment/detachment
 * - Background sweep of stale sessions
 * - Presence broadcasting
 * - Provider initialization
 *
 * DB operations use GameSessionRepository (Redis-cached, write-back).
 * User/Wallet lookups use UserRepository and WalletRepository.
 * Runtime state (WebSocket refs, player instances) stays in a local Map.
 */
export class GameSessionService {
  private static instance: GameSessionService | null = null;

  // In-process runtime state (WebSocket refs, players — non-serializable)
  private sessions = new Map<string, ActiveSession>();

  // Sweep timer
  private sweepTimer: ReturnType<typeof setInterval> | null = null;
  private timeoutConfig: TimeoutConfig;

  // Presence server ref
  private server: Server<WebSocketData> | null = null;

  // Logger
  private readonly _logger: Logger;

  private constructor(deps: { logger: Logger }) {
    this._logger = deps.logger;
    this.timeoutConfig = DEFAULT_TIMEOUT_CONFIG;
  }

  // ---- Singleton -----------------------------------------------------------

  static getInstance(deps?: { logger: Logger }): GameSessionService {
    if (!GameSessionService.instance) {
      if (!deps) {
        throw new Error(
          "GameSessionService must be initialized with deps first",
        );
      }
      GameSessionService.instance = new GameSessionService(deps);
    }
    return GameSessionService.instance;
  }

  /** Reset for testing only */
  static resetInstance(): void {
    if (GameSessionService.instance) {
      GameSessionService.instance.stop();
      GameSessionService.instance = null;
    }
  }

  // ---- Lifecycle -----------------------------------------------------------

  start(server?: Server<WebSocketData>): void {
    if (server) {
      this.server = server;
    }
    this.startSweep();
    this._logger.info("[GameSessionService] started");
  }

  stop(): void {
    this.stopSweep();
    this.sessions.clear();
    this._logger.info("[GameSessionService] stopped");
  }

  setServer(server: Server<WebSocketData>): void {
    this.server = server;
  }

  // ---- Session CRUD --------------------------------------------------------

  async createGameSession(opts: CreateSessionOptions): Promise<ActiveSession> {
    const repo = repositories.gameSession;
    const userRepo = repositories.user;
    const walletRepo = repositories.wallet;

    // Validate prerequisites in parallel
    const [user, game, wallet] = await Promise.all([
      userRepo.findById(opts.userId),
      repo.findGameByName(opts.gameName),
      walletRepo.findByUserId(opts.userId).catch(() => null),
    ]);

    if (!user) {
      throw new Error(`User not found: ${opts.userId}`);
    }
    if (!game) {
      throw new Error(`Game not found: ${opts.gameName}`);
    }
    if (!wallet) {
      throw new Error("Wallet not found or does not belong to user");
    }

    // Check for already-active session for same game
    // const existingSession = this.sessions.get(opts.userId);
    const existingSession = await repo.findActiveByUserId(opts.userId);
    if (existingSession) {
      if (opts.gameName === existingSession.gameName) {
        const vipInfo = await vipService.getVipInfo(opts.userId);
        this._logger.info(
          `[GameSessionService] existing session found for ${opts.userId} for game ${game.name}`,
        );

        const activeSession: ActiveSession = {
          gameSessionId: opts.userId,
          gameId: game.id,
          userId: opts.userId,
          developer: game.developer ?? "unknown",
          gameName: game.name,
          gameVersion: game.version || "1",
          operatorId: opts.operatorId,
          betLevels: [],
          authSessionId: opts.authSessionId,
          token: opts.token,
          activeWallet: wallet,
          user,
          vipInfo,
          player: opts.player ?? null,
          ws: null,
          gameSession: { ...existingSession, game },
          lastActivityAt: Date.now(),
          disconnectedAt: null,
        };
        this.sessions.set(opts.userId, activeSession);
        return activeSession;
      }
    }

    // Upsert database record via repository (ID = userId for 1:1 enforcement)
    const row = await repo.upsertFromCreate({
      id: opts.userId,
      userId: opts.userId,
      gameId: game.id,
      authSessionId: opts.authSessionId,
      walletId: opts.walletId,
      operatorId: opts.operatorId,
      gameName: game.name,
      developer: game.developer ?? "unknown",
      playerStartingBalance: wallet.creditBalance,
    });

    // Fetch VIP info
    const vipInfo = await vipService.getVipInfo(opts.userId);
    this._logger.info(
      `[GameSessionService] creating session ${opts.userId} for game ${game.name}`,
    );
    // Build the ActiveSession (in-process runtime object)
    const activeSession: ActiveSession = {
      gameSessionId: opts.userId,
      gameId: game.id,
      userId: opts.userId,
      developer: game.developer ?? "unknown",
      gameName: game.name,
      gameVersion: game.version || "1",
      operatorId: opts.operatorId,
      betLevels: [],
      authSessionId: opts.authSessionId,
      token: opts.token,
      activeWallet: wallet,
      user,
      vipInfo,
      player: opts.player ?? null,
      ws: null,
      gameSession: { ...row, game },
      lastActivityAt: Date.now(),
      disconnectedAt: null,
    };

    this.sessions.set(opts.userId, activeSession);
    this.broadcastPresence(user, activeSession);
    this._logger.info(
      `[GameSessionService] created session ${opts.userId} for game ${game.name}`,
    );
    return activeSession;
  }

  async close(
    gameSessionId: string,
    status: GameSessionStatus = "completed",
  ): Promise<void> {
    const session = this.sessions.get(gameSessionId);
    if (!session) {
      throw new Error("Session not found");
    }

    if (!session.gameSession) {
      throw new Error("Session gameSession is null");
    }

    const durationSeconds = Math.floor(
      (Date.now() - session.gameSession.createdAt.getTime()) / 1000,
    );

    this.sessions.delete(gameSessionId);

    session.gameSession.status = status;
    session.gameSession.durationSeconds = durationSeconds;
    session.gameSession.updatedAt = new Date();

    try {
      const repo = repositories.gameSession;
      await repo.save(session.gameSession);
    } catch (err) {
      this._logger.error(
        `[GameSessionService] failed to update session ${gameSessionId} in DB: ${err}`,
      );
    }

    this._logger.info(
      `[GameSessionService] closed session ${gameSessionId} (${status}) after ${durationSeconds}s`,
    );
  }

  async restartGameSession(
    userId: string,
    authSessionId: string,
    token: string,
    gameName?: string,
  ): Promise<ActiveSession> {
    // Close existing session if any
    const existing = this.findFirstByUserId(userId);
    if (existing) {
      await this.close(existing.gameSessionId, "completed");
    }

    // Determine target game name
    const targetGameName = await this.resolveGameName(userId, gameName);

    // Fetch user for wallet info
    const userRepo = repositories.user;
    const user = await userRepo.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Create new session
    return this.createGameSession({
      userId,
      gameName: targetGameName,
      authSessionId,
      token,
      walletId: user.activeWalletId,
      operatorId: user.activeOperatorId,
    });
  }

  getActiveSessionByUserId(userId: string): ActiveSession | undefined {
    // const session = repo.findActiveByUserId(userId)
    return this.sessions.get(userId);
  }

  // ---- Wallet Updates ------------------------------------------------------

  updateSessionWallet(
    userId: string,
    wallet: ActiveSession["activeWallet"],
  ): void {
    let count = 0;
    for (const session of this.sessions.values()) {
      if (session.userId === userId) {
        session.activeWallet = wallet;
        count++;
      }
    }
    if (count > 0) {
      this._logger.info(
        `[GameSessionService] Updated wallet for ${count} session(s) of user ${userId}`,
      );
    }
  }

  // ---- WebSocket Management ------------------------------------------------

  attachWs(
    gameSessionId: string,
    ws: ServerWebSocket<WebSocketData>,
    player?: AbstractPlayer,
  ): boolean {
    const session = this.sessions.get(gameSessionId);
    if (!session) {
      return false;
    }

    if (session.ws && session.ws !== ws) {
      try {
        session.ws.close(1008, "New connection established");
      } catch {
        // Ignore errors when closing
      }
    }

    session.ws = ws;
    session.disconnectedAt = null;
    session.lastActivityAt = Date.now();

    if (player) {
      session.player = player;
    }

    // Only subscribe non-game connections to presence topic
    if (
      !player &&
      !ws.data.gameName.endsWith("NLC") &&
      !ws.data.gameName.endsWith("NG") &&
      !ws.data.gameName.endsWith("KA")
    ) {
      ws.subscribe(PRESENCE_TOPIC);
    }

    this._logger.info(
      `[GameSessionService] WS attached to session ${gameSessionId}`,
    );
    // this.broadcastPresence();
    return true;
  }

  detachWs(gameSessionId: string): void {
    const session = this.sessions.get(gameSessionId);
    if (!session) {
      return;
    }

    if (session.ws) {
      session.ws.unsubscribe(PRESENCE_TOPIC);
      session.ws = null;
    }

    session.disconnectedAt = Date.now();

    this._logger.info(
      `[GameSessionService] WS detached from session ${gameSessionId}, reconnect window open`,
    );
    // this.broadcastPresence();
  }

  touch(gameSessionId: string): void {
    const session = this.sessions.get(gameSessionId);
    if (session) {
      session.lastActivityAt = Date.now();
    }
  }

  // ---- Provider Initialization ---------------------------------------------

  async initialize(
    input:
      | UnifiedAuthRequest
      | RedTigerSettingsRequest
      | Record<string, unknown>,
    userId: string,
    endpoint: string,
    provider: string,
  ): Promise<unknown> {
    this._logger.info(
      `[GameSessionService] Initializing ${provider} session for ${userId}`,
    );

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Provider init failed: ${response.status} ${text}`);
    }

    return response.json();
  }

  // ---- Bet Levels ----------------------------------------------------------

  updateBetLevels(userId: string, betLevels: string[]): void {
    for (const session of this.sessions.values()) {
      if (session.userId === userId) {
        session.betLevels = betLevels;
      }
    }
  }

  // ---- Presence ------------------------------------------------------------

  getPresence(): PresenceEntry[] {
    return this.toPresenceEntries(this.sessions.values());
  }

  broadcastPresence(user: User, session: ActiveSession): void {
    eventBus.emit("session.update", {
      userId: session.userId,
      operatorId: user?.activeOperatorId || "",
      avatar: user?.avatar || "",
      username: user?.username || "",
      activeGameSessionId: user?.activeGameSessionId || "",
      gameName: session.gameName,
      gameId: session.gameId,
    });
    if (!this.server) {
      return;
    }

    const payload = JSON.stringify({
      type: "presence",
      data: this.toPresenceEntries(this.sessions.values()),
      timestamp: Date.now(),
    });

    this.server.publish(PRESENCE_TOPIC, payload);
  }

  // ---- Internals (exposed for testing) -------------------------------------

  /** Visible for testing */
  get _sessions(): Map<string, ActiveSession> {
    return this.sessions;
  }

  /** Visible for testing */
  async _sweep(): Promise<void> {
    return this.sweep();
  }

  // ---- Private helpers -----------------------------------------------------

  private findFirstByUserId(userId: string): ActiveSession | undefined {
    // const repo = repositories.gameSession;

    for (const session of this.sessions.values()) {
      if (session.userId === userId) {
        return session;
      }
    }
    // const session = repo.findActiveByUserId(userId)
    return undefined;
  }

  private toPresenceEntries(
    sessions: Iterable<ActiveSession>,
  ): PresenceEntry[] {
    const entries: PresenceEntry[] = [];
    for (const session of sessions) {
      entries.push({
        gameSessionId: session.gameSessionId,
        userId: session.userId,
        gameName: session.gameName,
        gameId: session.gameId,
        connectedVia: session.ws ? "ws" : "http",
        lastActivityAt: session.lastActivityAt,
      });
    }
    return entries;
  }

  private async resolveGameName(
    userId: string,
    providedGameName?: string,
  ): Promise<string> {
    if (providedGameName) {
      return providedGameName;
    }

    const repo = repositories.gameSession;
    const lastSession = await repo.findLastByUserId(userId);
    return lastSession?.gameName ?? "Lobby";
  }

  // ---- Sweep ---------------------------------------------------------------

  private startSweep(): void {
    if (this.sweepTimer) {
      return;
    }

    this.sweepTimer = setInterval(() => {
      this.sweep().catch((err) => {
        this._logger.error(`[GameSessionService] Sweep failed: ${err}`);
      });
    }, this.timeoutConfig.sweepIntervalMs);
  }

  private stopSweep(): void {
    if (this.sweepTimer) {
      clearInterval(this.sweepTimer);
      this.sweepTimer = null;
    }
  }

  private async sweep(): Promise<void> {
    const now = Date.now();
    const expiredSessions: Array<{ id: string; reason: GameSessionStatus }> =
      [];

    for (const session of this.sessions.values()) {
      // Check inactivity timeout
      if (now - session.lastActivityAt > this.timeoutConfig.inactivityMs) {
        expiredSessions.push({
          id: session.gameSessionId,
          reason: "timeout",
        });
        continue;
      }

      // Check reconnect grace period
      if (
        session.disconnectedAt &&
        now - session.disconnectedAt > this.timeoutConfig.reconnectGraceMs
      ) {
        expiredSessions.push({
          id: session.gameSessionId,
          reason: "abandoned",
        });
      }
    }

    // Close expired sessions
    for (const { id, reason } of expiredSessions) {
      this.close(id, reason).catch((err) => {
        this._logger.error(
          `[GameSessionService] Failed to close expired session: ${err}`,
        );
      });
    }
  }
}

// Factory function for creating the service
export const gameSessionService = GameSessionService.getInstance({ logger });

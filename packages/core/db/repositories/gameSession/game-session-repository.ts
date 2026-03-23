/**
 * @file repositories/gameSession/game-session-repository.ts
 * @description GameSession repository using CacheClient with write-back caching and Pointer Pattern.
 */

import type { RedisClient } from "bun";
import { ilike, sql } from "drizzle-orm";
import { CacheClient } from "../../_archive/caching/cache";

import { type Database, useDatabase } from "../../connection";
import { gameSessions, games } from "../../schema";
import type { GameSession, GameSessionStatus } from "../../tables";
import { shutdownManager } from "../shutdown";
import { GameSessionPersistenceAdapter } from "./game-session-persistence";

/**
 * Configuration for GameSessionRepository
 */
export interface GameSessionRepositoryConfig {
  /** Redis client instance */
  redis: RedisClient;
  /** Database instance (optional, uses default if not provided) */
  db?: Database;
  /** Cache TTL in seconds (default: 300 = 5 minutes) */
  ttl?: number;
  /** Enable debug logging */
  debug?: boolean;
}

export class GameSessionRepository {
  private cache: CacheClient;
  private db: Database;

  constructor(config: GameSessionRepositoryConfig) {
    this.db = config.db || useDatabase();

    this.cache = new CacheClient({
      enabled: true,
      redis: config.redis,
      strategy: "write-back",
      ttl: config.ttl || 300,
      prefix: "session:",
      writeBack: {
        flushIntervalMs: 2000,
        maxBatchSize: 50,
        persistence: new GameSessionPersistenceAdapter(this.db),
      },
    });

    shutdownManager.register(this as any);
  }

  stop(): void {
    this.cache.shutdown();
  }

  async flush(): Promise<void> {
    const writeQueue = (this.cache as any).writeQueue;
    if (writeQueue) {
      await writeQueue.flush();
    }
  }

  getCacheClient(): CacheClient {
    return this.cache;
  }

  getStats() {
    return this.cache.getStats();
  }

  // ---- Core CRUD ----------------------------------------------------------

  async findById(id: string): Promise<GameSession | null> {
    return await this.cache.fetch(id, async () => {
      const result = await this.db.query.gameSessions.findFirst({
        where: { id },
      });
      return (result as GameSession) || null;
    });
  }

  /**
   * Find session by userId using pointer pattern.
   * Key: `session:user:{userId}` → session ID → `findById`
   */
  async findByUserId(userId: string): Promise<GameSession | null> {
    const sessionId = await this.cache.get<string>(`user:${userId}`);

    if (sessionId) {
      const session = await this.cache.get<GameSession>(sessionId);
      if (session) return session;
    }

    // Fallback to DB
    const session = await this.db.query.gameSessions.findFirst({
      where: { userId },
      orderBy: (gameSessions, { desc }) => [desc(gameSessions.createdAt)],
    });

    if (!session) return null;

    // Populate cache
    await this.cache.set(session.id, session);
    await this.cache.set(`user:${userId}`, session.id, this.cache.config.ttl);

    return session as GameSession;
  }
  async findActiveByUserId(userId: string): Promise<GameSession | null> {
    const sessionId = await this.cache.get<string>(`user:${userId}`);

    if (sessionId) {
      const session = await this.cache.get<GameSession>(sessionId);
      if (session && session.status === "active") return session;
    }

    // Fallback to DB
    const session = await this.db.query.gameSessions.findFirst({
      where: { userId, status: "active" },
      orderBy: (gameSessions, { desc }) => [desc(gameSessions.createdAt)],
    });

    if (!session) return null;

    // Populate cache
    await this.cache.set(session.id, session);
    await this.cache.set(`user:${userId}`, session.id, this.cache.config.ttl);

    return session as GameSession;
  }

  /**
   * Save session to cache + enqueue write-back.
   * Also maintains the user→session pointer.
   */
  async save(session: GameSession): Promise<GameSession> {
    await this.cache.write(session.id, session);

    if (session.userId) {
      await this.cache.set(`user:${session.userId}`, session.id, this.cache.config.ttl);
    }

    return session;
  }

  /**
   * Upsert a session during creation.
   * Performs the upsert directly (not write-back) since we need the returned row,
   * then caches the result.
   */
  async upsertFromCreate(data: {
    id: string;
    userId: string;
    gameId: string;
    authSessionId: string | null;
    walletId: string;
    operatorId: string;
    gameName: string;
    developer: string;
    playerStartingBalance: number | null;
  }): Promise<GameSession> {
    const [row] = await this.db
      .insert(gameSessions)
      .values({
        id: data.id,
        userId: data.userId,
        gameId: data.gameId,
        authSessionId: data.authSessionId,
        walletId: data.walletId,
        operatorId: data.operatorId,
        gameName: data.gameName,
        developer: data.developer,
        playerStartingBalance: data.playerStartingBalance,
        status: "active",
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: gameSessions.id,
        set: {
          gameId: sql`excluded.game_id`,
          gameName: sql`excluded.game_name`,
          developer: sql`excluded.developer`,
          playerStartingBalance: sql`excluded.player_starting_balance`,
          status: sql`excluded.status`,
          authSessionId: sql`excluded.auth_session_id`,
          updatedAt: sql`excluded.updated_at`,
        },
      })
      .returning();

    if (!row) {
      throw new Error("Session not created");
    }

    // Cache the row and set pointer
    await this.cache.set(row.id, row);
    await this.cache.set(`user:${row.userId}`, row.id, this.cache.config.ttl);

    return row as GameSession;
  }

  /**
   * Update session status (e.g. on close).
   * Uses write-back so it's fast on the hot path.
   */
  async updateStatus(id: string, status: GameSessionStatus): Promise<void> {
    const session = await this.findById(id);
    if (!session) return;

    session.status = status;
    session.updatedAt = new Date();
    if (status !== "active") {
      await this.cache.invalidate([`user:${session.userId}`]);
      await this.cache.invalidate([id]);
    }
    await this.save(session);
  }

  /**
   * Find the most recent session for a user (for game name resolution on restart).
   */
  async findLastByUserId(userId: string): Promise<GameSession | null> {
    const result = await this.db.query.gameSessions.findFirst({
      where: { userId },
      orderBy: (gameSessions, { desc }) => [desc(gameSessions.createdAt)],
    });
    return (result as GameSession) || null;
  }

  /**
   * Look up a game by name (case-insensitive ILIKE match).
   */
  async findGameByName(gameName: string) {
    return this.db
      .select()
      .from(games)
      .where(ilike(games.name, `%${gameName}%`))
      .limit(1)
      .then((r) => r[0]);
  }

  async delete(id: string): Promise<void> {
    // Invalidate pointer if we can find the session first
    const session = await this.cache.get<GameSession>(id);
    if (session?.userId) {
      await this.cache.invalidate([`user:${session.userId}`]);
    }
    await this.cache.invalidate([id]);
  }

  async invalidatePattern(pattern: string): Promise<void> {
    await this.cache.invalidatePattern(pattern);
  }
}

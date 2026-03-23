/**
 * @file cache/repositories/game-session-repository.ts
 * @description GameSession repository using BaseCachedRepository with write-back caching.
 */

import type { RedisClient } from "bun";
import { ilike, sql } from "drizzle-orm";

import type { Database } from "../../connection";
import type { GameSession, GameSessionStatus } from "../../tables";
import { gameSessions, games } from "../../schema";
import { BaseCachedRepository, type RepositoryConfig } from "../base";
import { createPersistenceAdapter } from "../factory";

/**
 * Configuration for GameSessionRepository
 */
export interface GameSessionRepositoryConfig extends RepositoryConfig {
  /** Redis client instance */
  redis: RedisClient;
  /** Database instance (optional, uses default if not provided) */
  db?: Database;
  /** Cache TTL in seconds (default: 300 = 5 minutes) */
  ttl?: number;
  /** Enable debug logging */
  debug?: boolean;
}

export class GameSessionRepository extends BaseCachedRepository<GameSession> {
  constructor(config: GameSessionRepositoryConfig) {
    // Create persistence adapter using factory
    const persistenceAdapter = createPersistenceAdapter("gameSession", config.db);

    // Call base class constructor with options
    super(
      config,
      persistenceAdapter,
      {
        prefix: "session:",
        flushIntervalMs: 1000,
        maxBatchSize: 100,
      },
    );
  }

  /**
   * Find session by ID using read-through caching
   */
  async findById(id: string): Promise<GameSession | null> {
    return await this.cache.fetch(id, async () => {
      const result = await this.db.query.gameSessions.findFirst({
        where: { id },
      });
      return (result as GameSession) || null;
    });
  }

  /**
   * Save session using write-through caching
   * Also maintains the user→session pointer
   */
  async save(session: GameSession): Promise<GameSession> {
    // Use write-through caching via base class
    await this.cache.write(session.id, session);

    // Also maintain user session mapping
    if (session.userId) {
      await this.cache.set(`user:${session.userId}`, session.id, this.cache.config.ttl);
    }

    return session;
  }

  /**
   * Delete session using cache invalidation
   */
  async delete(id: string): Promise<void> {
    // Invalidate pointer if we can find the session first
    const session = await this.cache.get<GameSession>(id);
    if (session?.userId) {
      await this.cache.invalidate([`user:${session.userId}`]);
    }
    await this.cache.invalidate([id]);
  }

  /**
   * Invalidate cache by pattern
   */
  async invalidatePattern(pattern: string): Promise<void> {
    await this.cache.invalidatePattern(pattern);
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

  /**
   * Find active session by userId using pointer pattern.
   */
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

  /**
   * Find sessions by operator ID
   */
  async findByOperatorId(operatorId: string): Promise<GameSession[]> {
    const result = await this.db.query.gameSessions.findMany({
      where: { operatorId },
      orderBy: (gameSessions, { desc }) => [desc(gameSessions.createdAt)],
    });
    return result as GameSession[];
  }

  /**
   * Create a new session
   */
  async create(session: GameSession): Promise<GameSession> {
    const [row] = await this.db
      .insert(gameSessions)
      .values({
        id: session.id,
        userId: session.userId,
        gameId: session.gameId,
        authSessionId: session.authSessionId,
        walletId: session.walletId,
        operatorId: session.operatorId,
        gameName: session.gameName,
        developer: session.developer,
        isBot: session.isBot,
        status: session.status,
        totalWagered: session.totalWagered,
        totalWon: session.totalWon,
        totalBets: session.totalBets,
        gameSessionRtp: session.gameSessionRtp,
        playerStartingBalance: session.playerStartingBalance,
        playerEndingBalance: session.playerEndingBalance,
        durationSeconds: session.durationSeconds,
        sessionData: session.sessionData,
        metadata: session.metadata,
        createdAt: session.createdAt ? new Date(session.createdAt) : new Date(),
        updatedAt: session.updatedAt ? new Date(session.updatedAt) : new Date(),
      })
      .returning();

    if (!row) {
      throw new Error("Session not created");
    }

    await this.cache.set(row.id, row);
    await this.cache.set(`user:${row.userId}`, row.id, this.cache.config.ttl);

    return row as GameSession;
  }

  /**
   * End a session
   */
  async endSession(id: string, _endTime: Date): Promise<GameSession | undefined> {
    // Use the base class update method with a mutator function
    return await this.update(id, async (session) => {
      return {
        ...session,
        status: "completed" as GameSessionStatus,
        updatedAt: new Date(),
      };
    });
  }
}

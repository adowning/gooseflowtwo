/**
 * @file repositories/gameSession/game-session-persistence.ts
 * @description GameSession persistence adapter for DB operations backing the generic CacheClient.
 */

import { eq } from "drizzle-orm";
import type { PersistenceAdapter, WriteQueueEntry } from "../../_archive/caching/types";
import { type Database, useDatabase } from "../../connection";
import { gameSessions } from "../../schema";
import type { GameSession, GameSessionDraft } from "../../tables";

/**
 * GameSession persistence adapter
 * Handles bulk DB flush operations from the CacheClient queue
 */
export class GameSessionPersistenceAdapter implements PersistenceAdapter {
  private db: Database;

  constructor(db?: Database) {
    this.db = db || useDatabase();
  }

  /**
   * Flush queued entries into Postgres
   */
  async flush(entries: WriteQueueEntry[]): Promise<void> {
    for (const entry of entries) {
      if (entry.operation === "set") {
        await this.persistSet(entry.value as GameSession);
      } else if (entry.operation === "delete") {
        await this.persistDelete(entry.key);
      }
    }
  }

  /**
   * Upsert the game session row
   */
  private async persistSet(session: GameSession): Promise<boolean> {
    try {
      // Redis JSON serialization converts Dates to strings — convert back
      const sanitized = {
        ...session,
        createdAt: session.createdAt ? new Date(session.createdAt) : new Date(),
        updatedAt: new Date(),
      };

      const existing = await this.db.query.gameSessions.findFirst({
        where: { id: session.id },
      });

      if (existing) {
        await this.db.update(gameSessions).set(sanitized).where(eq(gameSessions.id, session.id));
      } else {
        const draft: GameSessionDraft = {
          ...sanitized,
          createdAt: sanitized.createdAt,
        };
        await this.db.insert(gameSessions).values(draft);
      }
      return true;
    } catch (error) {
      console.error(`[GameSessionPersistence] Failed to persist session ${session.id}:`, error);
      return false;
    }
  }

  /**
   * Delete a game session
   */
  private async persistDelete(key: string): Promise<void> {
    try {
      // Strip 'session:' prefix if it was part of the generic cache key
      const pureId = key.replace(/^session:/, "");
      await this.db.delete(gameSessions).where(eq(gameSessions.id, pureId));
    } catch (error) {
      console.error(`[GameSessionPersistence] Delete failed for ${key}:`, error);
    }
  }
}

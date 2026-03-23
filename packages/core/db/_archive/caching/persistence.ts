/**
 * @file persistence.ts
 * @description Persistence adapters for the write-back strategy.
 */

import type { PersistenceAdapter, WriteQueueEntry } from "./types";

/**
 * A generic adapter that delegates persistence to a user-provided callback.
 * Useful for custom databases or complex persistence logic.
 */
export class CallbackAdapter implements PersistenceAdapter {
  private callback: (entries: WriteQueueEntry[]) => Promise<void>;

  constructor(callback: (entries: WriteQueueEntry[]) => Promise<void>) {
    this.callback = callback;
  }

  async flush(entries: WriteQueueEntry[]): Promise<void> {
    await this.callback(entries);
  }
}

/**
 * An adapter for Drizzle ORM.
 * Note: 'drizzle-orm' is an optional peer dependency.
 */
export class DrizzleAdapter implements PersistenceAdapter {
  private db: any;
  private table: any;

  /**
   * @param db The Drizzle database instance
   * @param table The generic table/schema object to insert into (optional, if your callback logic handles table selection)
   */
  constructor(db: any, table?: any) {
    this.db = db;
    this.table = table;
  }

  async flush(entries: WriteQueueEntry[]): Promise<void> {
    // Drizzle implementation depends heavily on the schema structure.
    // This is a placeholder for the concept. In reality, the user
    // might need to provide a mapper function to convert CacheEntry -> TableRow.
    // For a generic "cache table", it might look like:

    if (this.table) {
      const values = entries.map((e) => ({
        key: e.key,
        value: JSON.stringify(e.value),
        updatedAt: new Date(e.timestamp),
      }));

      // Upsert logic (requires specific driver support e.g. Postgres vs MySQL)
      // This is simplified; specialized usage would likely require custom queries.
      await this.db
        .insert(this.table)
        .values(values)
        .onConflictDoUpdate({
          target: this.table.key,
          set: { value: 0 /* placeholder */, updatedAt: new Date() },
        });
    }
  }
}

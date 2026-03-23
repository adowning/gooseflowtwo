import { env } from "@cashflow/core/config/server.env";
import type { BunSQLDatabase } from "drizzle-orm/bun-sql/postgres";
import { relations } from "./relations";
import * as schema from "./schema";

// Use dynamic import for implementation to avoid Bun-specific issues in Vite
const drizzlePkg = "drizzle-orm/bun-sql";
const { drizzle } =
  typeof Bun !== "undefined"
    ? await import(/* @vite-ignore */ drizzlePkg)
    : { drizzle: () => ({}) as unknown };

// Explicitly typed: the dynamic import erases drizzle's generics,
// so we parameterize BunSQLDatabase directly with our schema + relations.
export type Database = BunSQLDatabase<typeof schema, typeof relations>;

let _db: Database | null = null;

/**
 * Create a database connection with the given connection string.
 * This sets the singleton instance that will be returned by useDatabase().
 */
export function createConnection(connectionString: string): Database {
  // Cast required: dynamic import erases the drizzle() generic type parameters.
  _db = drizzle(connectionString, {
    schema,
    relations,
  }) as Database;

  if (_db == null) throw new Error("db not created");
  return _db;
}

/**
 * Get the database singleton.
 * If not initialized, attempts to auto-connect using DATABASE_URL from validated env.
 */
export function useDatabase(): Database {
  if (!_db || _db == null) {
    const conn = env.DATABASE_URL;
    _db = createConnection(conn);
  }
  return _db;
}

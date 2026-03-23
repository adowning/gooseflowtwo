import type { BunSQLDatabase } from "drizzle-orm/bun-sql/postgres";
import * as schema from "./schema";
import { relations } from "./relations";

export type Database = BunSQLDatabase<typeof schema, typeof relations>;

/**
 * Create a database connection with the given connection string.
 * This sets the singleton instance that will be returned by useDatabase().
 */
export declare function createConnection(connectionString: string): Database;

/**
 * Get the database singleton.
 * If not initialized, attempts to auto-connect using DATABASE_URL from validated env.
 */
export declare function useDatabase(): Database;

/**
 * Check if database connection has been established.
 */
export declare function isDatabaseConnected(): boolean;

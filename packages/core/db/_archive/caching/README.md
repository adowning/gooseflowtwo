# Caching Library

A lightweight, Redis-backed caching library for Bun, leveraging Bun's native high-performance `bun:redis` client. It supports multiple caching strategies: **Cache-Aside**, **Write-Through**, and **Write-Back**.

## Features

- **Bun Native**: Built on top of Bun's fast, built-in Redis client.
- **Flexible Strategies**:
  - `cache-aside`: Standard read-through caching.
  - `write-through`: Updates cache and database synchronously.
  - `write-back`: Updates cache immediately and queues database writes for background execution.
- **Type-Safe**: Fully typed with TypeScript.

## Installation

Ensure you are running in a Bun environment.

```bash
bun install
```

## Usage

### 1. Initialize the Client

```typescript
import { CacheClient } from "./cache"; // Adjust import path as needed

const cache = new CacheClient({
  enabled: true,
  redisUrl: "redis://127.0.0.1:6379", // Use 127.0.0.1 for local Bun development
  strategy: "cache-aside",
  ttl: 300, // Default TTL in seconds (5 minutes)
  prefix: "app:v1:", // Optional key prefix
});
```

### 2. Fetching Data (Cache-Aside)

The `fetch` method implements the "Stale-While-Revalidate" or standard "Cache-Aside" pattern. It checks the cache first; if missing, it runs the fetcher, caches the result, and returns it.

```typescript
const userId = "123";

const user = await cache.fetch(
  `user:${userId}`,
  async () => {
    // This callback runs ONLY on cache miss
    console.log("Fetching from DB...");
    return await db.users.find(userId);
  },
  600, // Optional: Override TTL for this specific item (10 minutes)
);
```

### 3. Writing Data

The `write` method behaves differently depending on the chosen strategy.

#### Strategy: `cache-aside` (Default)

In this mode, `write` simply **invalidates** the cache key. It assumes you have already written to the database (or will do so).

```typescript
// 1. Update DB
await db.users.update(userId, { name: "New Name" });

// 2. Invalidate Cache (so next fetch re-populates it)
await cache.write(`user:${userId}`, null);
```

#### Strategy: `write-through`

Updates the cache and the database (via the provided persister) synchronously.

```typescript
const wtCache = new CacheClient({ ...config, strategy: "write-through" });

await wtCache.write(`user:${userId}`, { name: "New Name" }, async (data) => {
  // Persister callback
  await db.users.update(userId, data);
});
// Cache is now updated with { name: "New Name" }
```

#### Strategy: `write-back`

Updates the cache **immediately** and queues the database write for background processing. This provides the fastest response time but risks data loss if the process crashes before the queue is flushed.

You must provide a `persistence` adapter to handle the queued writes.

```typescript
import { CacheClient, type PersistenceAdapter, type WriteQueueEntry } from "./index";

// Define an adapter to handle batch writes
class MyDbAdapter implements PersistenceAdapter {
  async flush(entries: WriteQueueEntry[]) {
    console.log(`Persisting batch of ${entries.length} items...`);
    // Example: await db.batchUpsert(entries.map(e => ({ key: e.key, value: e.value })));
  }
}

const wbCache = new CacheClient({
  enabled: true,
  redisUrl: "redis://127.0.0.1:6379",
  strategy: "write-back",
  ttl: 300,
  writeBack: {
    flushIntervalMs: 1000, // Flush every second
    maxBatchSize: 100, // Or when 100 items are queued
    persistence: new MyDbAdapter(),
  },
});

// Returns immediately! Background worker handles the DB write.
await wbCache.write(`user:${userId}`, { name: "Fast Update" });

// Graceful shutdown ensures pending writes are flushed
await wbCache.shutdown();
```

### 4. Optimistic Transactions

The `transaction` method allows you to perform **optimistic cache updates** that are automatically rolled back (invalidated) if any step within the transaction block fails. This is critical for maintaining consistency between your cache and database (e.g., when using Drizzle transactions).

#### How it works:

1.  **Tracking**: Every key modified via `tx.set`, `tx.write`, or `tx.invalidate` is tracked.
2.  **Optimistic Write**: Updates are applied to Redis immediately for maximum performance.
3.  **Automatic Rollback**: If the callback (or your DB transaction inside it) throws an error, the library automatically **invalidates (deletes)** all tracked keys from Redis. This ensures that users don't see "optimistic" data that failed to persist in the database.

#### Example with Drizzle:

```typescript
await cache.transaction(async (tx) => {
  // 1. Optimistically update multiple cache keys
  await tx.set(`user:${userId}`, userData);
  await tx.set(`user:${userId}:stats`, userStats);

  try {
    // 2. Perform your Database transaction (e.g., Drizzle)
    await db.transaction(async (dbTx) => {
      await dbTx.insert(users).values(userData).onConflictUpdate(...);
      await dbTx.insert(stats).values(userStats).onConflictUpdate(...);
    });
  } catch (error) {
    // If db.transaction fails, the error bubbles up to cache.transaction.
    // At this point, `user:${userId}` and `user:${userId}:stats` are
    // automatically DELETED from Redis to prevent stale/incorrect data.
    throw error;
  }
});
```

## API Reference

### Configuration (`CacheConfig`)

| Property    | Type                                               | Description                                                                         |
| ----------- | -------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `enabled`   | `boolean`                                          | Enable or disable the cache client.                                                 |
| `redisUrl`  | `string`                                           | Redis connection URL (e.g. `redis://127.0.0.1:6379`).                               |
| `strategy`  | `"cache-aside" \| "write-through" \| "write-back"` | Caching strategy. Default: `cache-aside`.                                           |
| `ttl`       | `number`                                           | Default Time-To-Live in seconds.                                                    |
| `prefix`    | `string`                                           | Optional string to prefix all keys with.                                            |
| `writeBack` | `WriteBackConfig`                                  | Configuration object for write-back strategy (flush interval, batch size, adapter). |

### Methods

- **`fetch<T>(key: string, fetcher: () => Promise<T>, ttl?: number): Promise<T>`**
- **`write<T>(key: string, value: T, persister?: (val: T) => Promise<void>): Promise<void>`**
- **`get<T>(key: string): Promise<T | null>`**
- **`set<T>(key: string, value: T, ttl?: number): Promise<void>`**
- **`invalidate(keys: string[]): Promise<void>`**
- **`invalidatePattern(pattern: string): Promise<void>`**
- **`getStats(): Promise<CacheStats>`**
- **`shutdown(): Promise<void>`**
- **`transaction<T>(executor: (tx: TransactionalCacheClient) => Promise<T>): Promise<T>`**

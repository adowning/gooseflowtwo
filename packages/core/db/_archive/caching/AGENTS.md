# Caching Library - AI Agent Guide

**Path:** `packages/core/db/caching/`

## OVERVIEW

Lightweight Redis-backed caching library for Bun. Supports three strategies: Cache-Aside, Write-Through, and Write-Back. Built on Bun's native `Bun.redis` client.

## CONVENTIONS

- Default to `bun` over `node` for all commands
- Use `bun:test` for tests (not jest/vitest)
- Use `Bun.serve()` not express
- Use `Bun.redis` not ioredis
- Use `Bun.sql` not pg or postgres.js
- Use `Bun.file` over `node:fs`
- Bun auto-loads `.env` — don't use dotenv

## CACHE STRATEGIES

| Strategy        | Behavior                                  | Use Case                     |
| --------------- | ----------------------------------------- | ---------------------------- |
| `cache-aside`   | Cache on read, manual invalidate on write | Infrequently changed data    |
| `write-through` | Sync write to cache + DB via persister    | Strong consistency required  |
| `write-back`    | Async DB write via queue                  | High-frequency gameplay data |

## KEY PATTERNS

### Cache-Aside Fetch

```typescript
const user = await cache.fetch(
  `user:${id}`,
  async () => {
    return await db.users.find(id);
  },
  600,
); // Optional TTL override
```

### Write-Back (fast path)

```typescript
await cache.write(`user:${id}`, { name: "New" }); // Returns immediately, DB write queued
await cache.shutdown(); // Flush pending writes on exit
```

### Optimistic Transactions

```typescript
await cache.transaction(async (tx) => {
  await tx.set(`user:${id}`, userData);
  // If inner DB transaction throws → all tracked keys auto-invalidated
});
```

## API SURFACE

- `fetch(key, fetcher, ttl?)` — Cache-aside read
- `write(key, value, persister?)` — Strategy-dependent write
- `get(key)` / `set(key, value, ttl?)` — Direct access
- `invalidate(keys[])` / `invalidatePattern(pattern)` — Manual invalidation
- `transaction(executor)` — Optimistic transaction with auto-rollback
- `shutdown()` — Graceful flush

## ANTI-PATTERNS

- Don't use `node:` imports — use Bun equivalents
- Don't skip `shutdown()` on write-back caches — data loss risk
- Don't mix strategies in same CacheClient instance

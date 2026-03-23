# @cashflow/core — AGENTS.md

## OVERVIEW

Shared package for DB schema (Drizzle v2), auth (Better-auth), config, events, email, and errors. 87 TypeScript files. Client-safe exports split from server-only code.

## STRUCTURE

```
packages/core/
├── auth/              # Better-auth + Drizzle adapter
├── config/            # server.env, client.env loaders
├── db/
│   ├── caching/       # Redis cache strategies (bun:test)
│   ├── connection.ts  # Bun.sql singleton
│   ├── repositories/  # CachedRepository pattern
│   ├── relations.ts   # Drizzle v2 relations
│   ├── schema.ts      # Full schema export
│   └── tables/        # pgTable definitions by domain
├── email/             # Email templates
├── errors/            # AppError + ErrorCodes
└── events/            # Typed EventBus singleton
```

## WHERE TO LOOK

| Task           | Location                                               |
| -------------- | ------------------------------------------------------ |
| Add DB table   | `db/tables/{domain}/`                                  |
| Add relation   | `db/relations.ts`                                      |
| Add repository | `db/repositories/{entity}/`                            |
| Redis caching  | `db/caching/` (cache-aside, write-through, write-back) |
| Auth setup     | `auth/index.ts`                                        |
| Env config     | `config/server.env.ts` or `config/client.env.ts`       |
| Error codes    | `errors/codes.ts`                                      |
| Event types    | `events/types.ts`                                      |
| Shutdown flush | `db/repositories/shutdown.ts`                          |

## DB TABLE DOMAINS

- `users/` — users, accounts, authSessions, verifications, apiKeys, agentProfiles
- `financial/` — wallets, betLogs, depositLogs, withdrawalLogs
- `gameplay/` — games, gameSessions, providerSessions, spinLogs, arcade*, blackjack*
- `operators/` — operators, products, operatorDailyStats
- `bonus/` — dailyLoginRewards, dailyLoginStreaks, operatorDailyBonusConfigs
- `vip-affiliate/` — vipRanks, vipRewardLogs, affiliateWithdrawals, agentTree, luckyReels
- `chat/` — chatMessages, chatChannels, chatBans, chatBlocks, chatMotd

## CONVENTIONS

**DB Connection**

```typescript
// Use singleton
const db = useDatabase();
// Shutdown on write-back caches
await shutdownManager.shutdown();
```

**Repository Pattern**

```typescript
// Init once at startup
initRepositories({ redisUrl: "redis://...", ttl: 300 });
// Access via singleton
repositories.wallet.findByUserId(userId);
```

**Cache Strategies** (from `db/caching/CLAUDE.md`)
| Strategy | When to use |
|----------|-------------|
| cache-aside | Infrequently changed data |
| write-through | Strong consistency required |
| write-back | High-frequency gameplay data |

**Auth Hooks**

- User creation: wallet auto-created, referral tree populated
- Session creation/deletion: user status updated, events emitted

## ANTI-PATTERNS

- Don't import server-only in client code — check `index.ts` for client-safe exports
- Don't skip `shutdown()` on write-back caches — data loss risk
- Don't mix cache strategies in same CacheClient instance
- Don't use `node:` imports — Bun equivalents only
- Don't use dotenv — Bun auto-loads `.env`

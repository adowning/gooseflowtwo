# @cashflow/api — oRPC Routers & Services

**Runtime:** Bun 1.2+ • Hono + oRPC + Zod

## OVERVIEW

Type-safe API layer. Game provider integrations, wallet ops, user management, real-time WebSocket gameplay. All procedures use oRPC for end-to-end type safety.

## ENTRY POINTS

| File              | Purpose                                      |
| ----------------- | -------------------------------------------- |
| `orpc.router.ts`  | Main oRPC router — all REST/game procedures  |
| `ws.router.ts`    | WebSocket router — real-time arcade/gameplay |
| `index.ts`        | Package barrel — re-exports all public APIs  |
| `libs/context.ts` | oRPC middleware (errorLogger, requireAuth)   |

## PROCEDURE PATTERN

```typescript
// Middleware
publicProcedure  = o.use(errorLogger)
authed           = publicProcedure.use(requireAuth)

// Usage
const getUsers = authed
  .input(z.object({ page: z.number().default(1) }))
  .handler(async ({ context, input }) => { ... })

// Errors — always ORPCError
throw new ORPCError("UNAUTHORIZED", { message: "..." })
```

## MODULE MAP (modules/)

| Module         | Purpose                      | Key Files                              |
| -------------- | ---------------------------- | -------------------------------------- |
| `admin/`       | Dashboard queries + actions  | dashboard.routes.ts                    |
| `affiliates/`  | Commission tracking          | affiliates.ts, affiliate.service.ts    |
| `arcade/`      | Fish/arcade engine (LARGEST) | engine/, handlers/, services/players/  |
| `chat/`        | Real-time chat               | chat.routes.ts, rate-limiter.ts        |
| `gameplay/`    | Bet processing, game logic   | bet-processing.service.ts              |
| `games/`       | Game listing, tournaments    | games.ts, tournaments.ts               |
| `gameSession/` | Session lifecycle (Redis)    | gameSession.service.ts                 |
| `operators/`   | Operator + cashier           | operators.routes.ts, cashier.routes.ts |
| `pragmatic/`   | Pragmatic Play integration   | models/ (SlotGame, Spin, Jackpots)     |
| `providers/`   | Provider abstraction         | providers.router.ts, 11 provider dirs  |
| `users/`       | User CRUD + presence         | user.routes.ts, presence.service.ts    |
| `vip/`         | Loyalty + rewards            | vip.routes.ts, bonus/, rewards/        |
| `wallet/`      | Deposits + withdrawals       | wallet.routes.ts, wallet.service.ts    |

## WEBSOCKET FLOW

```
Client WS → upgrade() → auth check → getActiveSession()
  → open(): Create player → attachWs() → player.start()
  → message(): Route to player.handleMessage()
  → close(): detachWs() → flush cache → cleanup()
```

## ADDING A NEW MODULE

1. Create `modules/{domain}/{domain}.routes.ts` — oRPC router
2. Import in `orpc.router.ts`, add to `appRouter`
3. Always define `.input()` Zod schemas

## ANTI-PATTERNS

| Never             | Instead                        |
| ----------------- | ------------------------------ |
| express/fastify   | Hono (`Bun.serve()`)           |
| Raw `Error`       | `ORPCError(code, { message })` |
| Skip validation   | Always `.input()` schemas      |
| Circular deps     | Dynamic `import()` in hooks    |
| Direct DB imports | Use `repositories` from core   |

## WHERE LOOKUP

| Need         | Look                                        |
| ------------ | ------------------------------------------- |
| Add endpoint | `modules/{domain}/{domain}.routes.ts`       |
| Add WS game  | `ws.router.ts` + `modules/arcade/handlers/` |
| Add provider | `modules/providers/{provider}/`             |
| Fix auth     | `libs/context.ts` (requireAuth)             |

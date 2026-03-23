# apps/server — Hono API Server

**Entry:** `src/main.ts` (680 lines)

## OVERVIEW

Bun + Hono HTTP server. oRPC API, WebSocket, game provider proxies. Port 3000.

## STRUCTURE

```
apps/server/
├── src/
│   ├── main.ts          # Bun.serve + Hono routing
│   └── auto.run.ts      # Bot simulation (dev only)
├── scripts/
│   ├── seed/            # Database seeding
│   └── simulation/      # Game test runners
├── public/              # Static provider assets
└── tests/               # Integration tests
```

## REQUEST FLOW (src/main.ts)

1. CORS preflight
2. `/health` check
3. `/auth/*` → Better-auth
4. `/public/*` → Static files
5. `/ws/*` → WebSocket upgrade
6. `/v1/apps/updater/*` → Updater oRPC
7. Game paths (`/hacksaw`, `/redtiger`, etc.) → Provider oRPC
8. `/rpc/*` → Frontend RPC
9. `/api-reference` → Scalar docs

## GAME PREFIXES

```typescript
const GAME_PREFIXES = [
  "/hacksaw",
  "/api/rtg",
  "/redtiger",
  "/skywind",
  "/cq9",
  "/relax",
  "/kickass",
  "/netgame",
  "/nolimit",
];
```

## MIDDLEWARE

- **CORS** — All origins, credentials, 2hr max-age
- **Auth** — Better-auth session validation
- **Logging** — `[requestId] METHOD PATH STATUS (duration.ms)`
- **Error** — Global handler → 500 Response

## COMMANDS

```bash
bun run build     # Build to dist/ (minified + sourcemap)
bun run dev       # Watch mode, port 3000
bun run start     # Production (dist/main.js)
bun run test      # bun test tests/
```

## ANTI-PATTERNS

- Do NOT use express — use Hono
- Do NOT use node:http — use `Bun.serve()`
- Do NOT skip WebSocket drain handling
- Do NOT hardcode port — use `env.server.port`
- Do NOT use `console.log` — use `logger`

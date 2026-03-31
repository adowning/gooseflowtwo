# CASHFLOW — PROJECT KNOWLEDGE BASE

**Generated:** 2026-03-22
**Runtime:** Bun 1.2.10 • Monorepo (Turborepo v2)

---

## OVERVIEW

Online casino/gaming platform. Bun monorepo with Hono API server, Vue 3 mobile client (Capacitor), Drizzle ORM + PostgreSQL, Redis caching, and oRPC for type-safe API contracts.

## STRUCTURE

```
cashflow/
├── apps/
│   ├── client/          # Vue 3 + Capacitor mobile app
│   ├── server/          # Bun + Hono API server (main entry)
│   └── simulator/       # Historical/live data simulation
├── packages/
│   ├── core/            # DB schema, auth, config, events, email
│   ├── api/             # oRPC routers, services, WebSocket handlers
│   ├── indexer/         # Qdrant vector indexer + MCP server
│   └── payportal/       # Cloudflare Workers payment portal
├── infra/               # Docker, Fly.io, Drizzle migrations
├── turbo.json           # Build orchestration
└── tsconfig.json        # Root extends packages/core/config
```

## WHERE TO LOOK

| Task               | Location                               | Notes                            |
| ------------------ | -------------------------------------- | -------------------------------- |
| Add API endpoint   | `packages/api/modules/{domain}/`       | oRPC procedure pattern           |
| Add DB table       | `packages/core/db/tables/{domain}/`    | Drizzle pgTable                  |
| Add Vue page       | `apps/client/src/views/`               | Composition API `<script setup>` |
| Add Vue component  | `apps/client/src/components/{domain}/` | Auto-imported                    |
| Add Pinia store    | `apps/client/src/stores/`              | camelCase naming                 |
| Auth logic         | `packages/core/auth/`                  | Better-auth with Drizzle adapter |
| Game providers     | `packages/api/modules/providers/`      | Each provider has own router     |
| WebSocket handlers | `packages/api/ws.router.ts`            | Bun native WebSocket             |
| DB migrations      | `packages/core/db/migrations/`         | `bun db:generate`                |
| Infrastructure     | `infra/docker-compose.yml`             | Postgres + Dragonfly (Redis)     |

## CONVENTIONS

**Bun-First (CRITICAL):**

- `Bun.serve()` not express
- `Bun.redis` not ioredis
- `Bun.sql` not pg or postgres.js
- `Bun.file` over `node:fs`
- Bun auto-loads `.env` — no dotenv
- `bun:test` not jest/vitest

**TypeScript:**

- Target: ESNext, strict mode, `verbatimModuleSyntax: true`
- `noUncheckedIndexedAccess: true` — always check indexed access
- Path aliases: `@cashflow/*` → `packages/*`, `@apps/*` → `apps/*`
- Extend `packages/core/config/tsconfig.base.json`
- **(CRITICAL)** never use 'any' as a type 

**Naming:**

- Files: `kebab-case.ts` (`.vue` = PascalCase)
- DB tables/columns: `snake_case`
- Variables/functions: `camelCase`
- Classes/types: `PascalCase`
- Pinia stores: `camelCase` or `kebab-case`

**API Pattern (oRPC):**

```typescript
const getUsers = publicProcedure
  .input(z.object({ page: z.number().default(1) }))
  .output(z.array(UserSchema))
  .handler(async ({ input }) => { ... })
```

**DB Pattern (Drizzle v2):**

```typescript
// Tables in packages/core/db/tables/{domain}/
// Relations consolidated in packages/core/db/relations.ts
// Repositories in packages/core/db/repositories/
```

**Frontend (Vue 3):**

- Composition API with `<script setup lang="ts">`
- Pinia for state (persisted via `pinia-plugin-persistedstate`)
- Tailwind CSS 4 with custom theme variables
- Components auto-imported via `unplugin-vue-components`

## ANTI-PATTERNS (NEVER)

| Never Do This                         | Do This Instead                          |
| ------------------------------------- | ---------------------------------------- |
| Use `node:` imports                   | Use Bun equivalents                      |
| Use dotenv                            | Bun auto-loads `.env`                    |
| Use jest/vitest                       | Use `bun:test`                           |
| Delete code without grep              | Grep for usages first                    |
| Patch seed scripts                    | Fix root cause                           |
| Swallow errors                        | Fail fast, fail loud                     |
| Skip `shutdown()` on write-back cache | Always call on exit                      |
| Mix cache strategies in one client    | Separate CacheClient instances           |
| Use `as any` / `@ts-ignore`           | Fix the type error                       |
| Manual SQL schema changes             | Use `bun db:generate` / `bun db:migrate` |

## COMMANDS

```bash
# Development
bun run dev                  # All apps
bun run dev:server           # Server only (port 3000)
bun run dev:client           # Client only (Vite dev)

# Build & Quality
bun run build                # turbo build
bun run lint                 # biome check .
bun run lint:fix             # biome check --write .
bun run format               # biome format .
bun run typecheck            # turbo typecheck

# Database
bun run db:generate          # Generate Drizzle migrations
bun run db:migrate           # Apply migrations
bun run db:push              # Push schema to DB
bun run db:studio            # Drizzle Studio

# Docker (infra/)
cd infra && bun run up       # Start Postgres + Dragonfly

# Deploy
bun run deploy               # Fly.io deploy
```

## NOTES

- **Package Manager:** Bun (not npm/yarn/pnpm)
- **Build:** Turborepo v2 with dependency-aware task pipeline
- **Linting:** Biome (root) + ESLint (client)
- **Database:** PostgreSQL 17 + DragonflyDB (Redis-compatible)
- **Auth:** Better-auth with Drizzle adapter
- **API:** oRPC + Hono + Zod validation
- **Mobile:** Capacitor 8 (Android)
- **Deployment:** Fly.io via Dockerfile

---

## SECRETS MANAGEMENT

**NEVER commit secrets to git.**

### Required Environment Variables (Production)
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - JWT signing secret
- `REDIS_URL` - Dragonfly/Redis connection string
- `R2_ACCESS_KEY_ID` - Cloudflare R2 access key (for file uploads)
- `R2_SECRET_ACCESS_KEY` - Cloudflare R2 secret key
- `R2_BUCKET_NAME` - Cloudflare R2 bucket name

### Optional Environment Variables
- `LOG_LEVEL` - Logging level (default: info)
- `LOG_FORMAT` - Log output format (default: text)
- `PORT` - Server port (default: 3000)

### Local Development
1. Copy `.env.example` to `.env`
2. Fill in your local values
3. Never commit `.env` files

### Production Deployment
- Set secrets via Fly.io secrets: `fly secrets set KEY=value`
- Validation fails fast on startup if required secrets are missing
- All secrets are injected at runtime via Fly.io's secret management

---

## CHILD AGENTS

- [`packages/core/AGENTS.md`](packages/core/AGENTS.md) — DB schema, auth, config, repositories
- [`packages/api/AGENTS.md`](packages/api/AGENTS.md) — oRPC routers, services, WebSocket
- [`apps/client/AGENTS.md`](apps/client/AGENTS.md) — Vue 3 frontend, Capacitor mobile
- [`apps/server/AGENTS.md`](apps/server/AGENTS.md) — Hono server, middleware, entry point
- [`apps/simulator/AGENTS.md`](apps/simulator/AGENTS.md) — Simulation engine
- [`infra/AGENTS.md`](infra/AGENTS.md) — Docker, Fly.io, deployment

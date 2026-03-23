# INFRA — Infrastructure as Code

**Cashflow platform infrastructure.** Docker Compose local dev, Fly.io production deploys, PostgreSQL 17 with logical replication, DragonflyDB (Redis drop-in), Qdrant vector DB.

---

## SERVICES

| Service   | Port      | Notes                                      |
| --------- | --------- | ------------------------------------------ |
| postgres  | 5432      | Custom build, wal_level=logical, CDC-ready |
| dragonfly | 6379      | Redis-compatible, host mode for perf       |
| qdrant    | 6333/6334 | HTTP + gRPC APIs                           |
| adminer   | 8080      | DB management UI                           |

**Network mode:** All services use `network_mode: "host"` for performance. No Docker bridge.

---

## COMMANDS

```bash
# From infra/
bun run up       # docker compose up -d
bun run down     # docker compose down
bun run nuke     # docker compose down -v  # DESTRUCTIVE
bun run logs     # docker compose logs -f
bun run studio   # drizzle-kit studio
```

---

## DOCKERFILES

- `infra/Dockerfile` — Main production build (multi-stage, Bun + Dragonfly)
- `infra/postgres/Dockerfile` — PostgreSQL 17 custom image
- `infra/production/Dockerfile` — Full monorepo prune + build for Fly.io

---

## POSTGRES INIT SEQUENCE

Init scripts run alphabetically on first startup (only). Mounted via docker-compose.

| Script                    | Purpose                                |
| ------------------------- | -------------------------------------- |
| `00-prod-data.sql`        | Full pg_dump schema + seed data        |
| `01-seed-data.sh`         | JSON files in seed-data/ → tables      |
| `02-replication-setup.sh` | Grant REPLICATION privilege            |
| `03-cdc-publication.sh`   | Create `cashflow_api_pub` publication  |
| `04-reset-password.sh`    | Sync password to POSTGRES_PASSWORD env |

**CDC publication:** `cashflow_api_pub` for `users, wallets` tables.

---

## SEED DATA

JSON files in `postgres/seed-data/*.json`. Table name = filename. Loaded by `01-seed-data.sh` via `jq`. **Never edit in container** — edit files then restart.

---

## FLY.IO DEPLOYMENT

```bash
fly deploy -c infra/fly.toml --dockerfile infra/Dockerfile
```

- App: `cashflow-production-v1`
- Region: `dfw`
- Multi-stage Bun build, pruned for server only

---

## DRIZZLE

- Config: `infra/drizzle/drizzle.config.ts`
- Schema: `infra/drizzle/schema.ts`
- Studio: `bun run studio` (from infra/)

**Schema changes:** `bun db:generate` from root — never manual SQL.

---

## INDEXER SYSTEMD SERVICE

- Unit: `infra/cashflow-indexer.service`
- Installer: `infra/install-indexer-service.sh`
- Commands: `install | uninstall | status | logs | restart`

---

## ANTI-PATTERNS

- Never `nuke` without backup (pg_data volume)
- Never delete replication slots manually
- Never edit seed JSON inside running container
- Never manual SQL schema changes — use Drizzle
- Never Docker bridge for perf-critical services

# Cashflow Simulator — Data Seeding & Live Simulation

**Entry:** `src/index.ts` — CLI dispatcher.

## OVERVIEW

Historical data seeding (DB batch inserts) and live traffic simulation (oRPC + WebSocket). For development and testing.

## MODES

### Historical (`bun run historical`)

Direct DB inserts. Flags: `--fast` (5 users, 7d), `--full` (100 users, 90d), `--users=N`, `--days=N`

Pipeline: Safety check → Wipe BOT_OP → Create operator → Generate users (persona-based) → For each day: deposits → games → spins → withdrawals → Batch insert → Validate ledger → Update wallets

### Live (`bun run live`)

oRPC + WebSocket. Flags: `--actors=N` (default 10), `--duration=N` (default 5min), `--url=URL`

## SAFETY

All runs require: `SIMULATION_SAFETY_LATCH=I_KNOW_WHAT_I_AM_DOING`

Blocks: `NODE_ENV=production`, remote DB URLs (neon.tech, aws, prod)

## PERSONAS

| Persona      | Prob | Bet Size | Play Chance | Withdrawal  |
| ------------ | ---- | -------- | ----------- | ----------- |
| WHALE        | 10%  | 5x       | 70%         | 80% > $1000 |
| GRINDER      | 30%  | 2x       | 90%         | 50% > $200  |
| CASUAL       | 45%  | 1x       | 40%         | 90% > $100  |
| BONUS_HUNTER | 5%   | 1.5x     | 60%         | Never       |
| CHURNED      | 10%  | 1x       | 30%         | 90% > $50   |

## KEY FILES

| File                         | Role                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------------- |
| `historical/seeder.ts`       | Pipeline orchestrator (657 lines)                                                     |
| `historical/ledger.ts`       | Rolling balance tracker, throws on violation                                          |
| `historical/batch.ts`        | BatchBuffer, flushes at 500 rows                                                      |
| `historical/time-machine.ts` | Timestamp distribution (evening/weekend bias)                                         |
| `live/engine.ts`             | Spawns actors, reports aggregate stats                                                |
| `live/actor.ts`              | State machine: IDLE → CONNECTING → AUTHENTICATED → DEPOSITING → PLAYING → WITHDRAWING |
| `shared/utils.ts`            | Win multiplier (weighted RTP), persona-aware bet sizing                               |

## ANTI-PATTERNS

- **Don't swallow errors** — Simulation errors crash loud
- **Don't skip cleanup** — Historical wipes BOT_OP data first
- **Don't create unrealistic patterns** — Respect game limits, weighted distributions
- **Don't use try/catch as flow control** — Errors set `status: "error"` for reporting

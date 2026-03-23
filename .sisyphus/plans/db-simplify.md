# Simplify packages/core/db/ (REVISED)

## TL;DR

> **Quick Summary**: Remove dead code (~500 lines), archive 3 unused table definition files, fix duplicate barrel exports, remove `providerSessions` from relations, and flatten 5+ import paths down to 1 canonical entry point (`@cashflow/core/db`).
>
> **Deliverables**:
> - Dead code removed: caching/ (10 files), gameplay/logging.service.ts, dead function exports in index.ts/connection.ts
> - 3 table files archived to `_archive/tables/` with schema.ts paths updated: `leaderboards`, `blackjackMessage`, `providerSessions`
> - `providerSessions` removed from relations.ts (4 references)
> - Barrel exports cleaned: duplicates fixed, dead exports removed, entityTables removed
> - 28 consumer files updated to use single `@cashflow/core/db` import path
> - `@cashflow/core/index.ts` barrel cleaned (removed redundant re-exports)
>
> **Estimated Effort**: Medium
> **Parallel Execution**: YES - 3 waves
> **Critical Path**: Wave 1 cleanup → Wave 2 consumer updates → Wave 3 verification

---

## Context

### Original Request
Analyze `packages/core/db/` and create a plan to simplify the code.

### Interview Summary
**Key Discussions**:
- Caching layer (`caching/`, 10 files, ~350 lines): Zero external consumers, repositories use raw `Bun.redis` → Archive to `_archive/`
- Initial plan had 15 tables to archive, but **verification showed only 3 are actually unused**: `leaderboards`, `blackjackMessage`, `providerSessions`
- All other tables have active business logic usage in services, handlers, or repositories
- `providerSessions` only appears in relations.ts (no actual queries) - remove from relations when archiving
- 5+ different import paths to same data → User wants FULL FLATTEN to single `@cashflow/core/db`
- Duplicate exports in `tables/index.ts` (chat tables exported twice each) → Fix
- `gameplay/logging.service.ts` has zero imports (utils/logging.ts is the real one) → Delete
- `index.ts` dead exports: `useDatabase()`, `getDb()`, `isDatabaseConnected()` → Remove

**Research Findings**:
- Drizzle v2 best practice: co-locate tables + relations, use `$inferSelect`/`$inferInsert`
- Repository pattern is correct for this codebase — keep as-is
- `@cashflow/core/db` already exports everything; other paths are just aliases
- All 12 client-side imports are type-only — no server code leaks into client bundle

**CRITICAL CORRECTION**: After camelCase usage verification, only 3 tables are safe to archive:
- `leaderboards` - zero business logic imports
- `blackjackMessage` - zero business logic imports  
- `providerSessions` - only in relations.ts, no actual queries

All other tables (chat tables, spinLogs, depositLogs, withdrawalLogs, agentProfiles, daily login tables, vip tables, affiliate tables, agentTree) have active usage and MUST NOT be archived.

---

## Work Objectives

### Core Objective
Reduce complexity and indirection in `packages/core/db/` by removing dead code, archiving 3 unused table definitions, removing orphaned relations, and consolidating multiple import paths into a single canonical entry point.

### Concrete Deliverables
- `_archive/` directory with caching/ and 3 archived table files
- Clean `tables/index.ts` with no duplicates, no archived exports, no dead exports
- Clean `index.ts` with no dead function exports
- Clean `connection.ts` with no dead code
- `relations.ts` with `providerSessions` references removed
- Flat barrel structure: `@cashflow/core/db` as single public API
- 28 consumer files with updated import paths

### Definition of Done
- [ ] `bun run typecheck` passes
- [ ] `bun run lint` passes
- [ ] No imports from `@cashflow/core/db/tables` (except schema.ts internal)
- [ ] No imports from `@cashflow/core/db/tables/types` (except schema.ts internal)
- [ ] No imports from `@cashflow/core/db/types/providers` (except internal)
- [ ] No imports from `@cashflow/core/db/repositories` (except internal)
- [ ] `caching/` directory removed from active code
- [ ] 3 table files archived to `_archive/tables/`: `leaderboards`, `blackjackMessage`, `providerSessions`
- [ ] `providerSessions` removed from relations.ts

### Must Have
- `schema.ts` must keep importing archived table files from `_archive/` (drizzle-kit needs them)
- `connection.ts` must still work with schema + relations for Drizzle initialization
- All consumer import paths updated atomically (no broken imports)
- Client type-only imports preserved (no runtime server code in client)

### Must NOT Have (Guardrails)
- NO changes to database schema or migrations (tables still exist in DB)
- NO changes to repository implementations (keep CachedRepository pattern)
- NO changes to the `db` singleton proxy pattern
- NO breaking of drizzle-kit migration generation (schema.ts must resolve)
- NO runtime imports added to client code (keep type-only imports)
- NO `as any` or `@ts-ignore` in any changed file
- NO archiving of actively used tables (verified via camelCase usage grep)

---

## Verification Strategy

### Test Decision
- **Infrastructure exists**: YES (bun:test)
- **Automated tests**: Tests-after (verify existing tests still pass)
- **Framework**: bun:test
- **Agent-Executed QA**: Every task includes QA scenarios

### QA Policy
- **TypeScript compilation**: `bun run typecheck` after each wave
- **Lint**: `bun run lint` after all changes
- **Import verification**: grep for removed paths to confirm zero remaining references
- **Drizzle-kit**: `bun db:generate` to verify schema.ts still resolves all tables
- **Relations verification**: Confirm `providerSessions` no longer referenced in relations.ts

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Start Immediately — dead code removal + barrel cleanup):
├── Task 1: Archive caching/ directory
├── Task 2: Delete gameplay/logging.service.ts
├── Task 3: Archive 3 table files to _archive/ + update schema.ts imports
├── Task 4: Remove providerSessions from relations.ts
├── Task 5: Clean tables/index.ts (fix duplicates, remove entityTables)
├── Task 6: Clean index.ts (remove dead function exports)
├── Task 7: Clean connection.ts (remove dead code)
└── Task 8: Flatten types/providers into tables/index.ts

Wave 2 (After Wave 1 — flatten consumer imports, MAX PARALLEL):
├── Task 9: Update @cashflow/core/db/tables/types → @cashflow/core/db (12 client files)
├── Task 10: Update @cashflow/core/db/repositories → @cashflow/core/db (13 API files)
├── Task 11: Update @cashflow/core/db/tables → @cashflow/core/db (2 API files)
├── Task 12: Update @cashflow/core/db/types/providers → @cashflow/core/db (1 API file)
├── Task 13: Consolidate multi-path imports in service files (operator, wallet, spin, chat)
└── Task 14: Clean @cashflow/core/index.ts barrel re-exports

Wave 3 (After Wave 2 — verification):
├── Task 15: Grep removed paths to verify zero references
├── Task 16: Run typecheck + lint
└── Task 17: Verify drizzle-kit migration generation

Wave FINAL (After ALL tasks — parallel reviews):
├── Task F1: Plan compliance audit (oracle)
├── Task F2: Code quality review (unspecified-high)
└── Task F3: Import path verification (deep)
```

### Dependency Matrix

- **1-8**: None (can start immediately in parallel)
- **4**: Blocked by 3 (providerSessions table must be archived first)
- **9-14**: Depends on 5 (barrel must be cleaned first)
- **15-17**: Depends on 9-14
- **F1-F3**: Depends on 15-17

### Agent Dispatch Summary

- **Wave 1**: 8 tasks → all `quick`
- **Wave 2**: 6 tasks → all `quick`
- **Wave 3**: 3 tasks → all `quick`
- **Wave FINAL**: 3 tasks → F1: oracle, F2: unspecified-high, F3: deep

---

## TODOs

### Wave 1: Dead Code Removal + Barrel Cleanup

- [x] 1. Archive caching/ directory

**What to do**:
- Create `packages/core/db/_archive/` directory
- Move `packages/core/db/caching/` → `packages/core/db/_archive/caching/`
- Verify no file imports from `packages/core/db/caching/` (confirmed: zero external consumers)

**Must NOT do**:
- Do NOT delete — move to _archive/ per user request
- Do NOT change repository code that uses raw `Bun.redis`

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Simple directory move
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1 (with Tasks 2-8)
- **Blocks**: None
- **Blocked By**: None (can start immediately)

**References**:
- `packages/core/db/caching/` — 10 files (cache.ts, persistence.ts, write-queue.ts, types.ts, index.ts, package.json, tsconfig.json, README.md, AGENTS.md, .gitignore)
- `packages/core/db/caching/index.ts` — barrel that re-exports cache, persistence, types, write-queue

**Acceptance Criteria**:
- [ ] `packages/core/db/caching/` no longer exists
- [ ] `packages/core/db/_archive/caching/` contains all 10 files
- [ ] `bun run typecheck` passes (no imports reference old path)

**QA Scenarios**:

```
Scenario: No broken imports after caching archive
Tool: Bash
Preconditions: None
Steps:
1. Run `grep -r "db/caching" packages/ apps/ --include="*.ts" | grep -v _archive | grep -v node_modules`
2. Assert: 0 results
3. Run `bun run typecheck`
4. Assert: exit 0
Expected Result: No references to old caching path, typecheck passes
Evidence: .sisyphus/evidence/task-01-caching.txt
```

**Commit**: NO (grouped with Wave 1)

---

- [x] 2. Delete gameplay/logging.service.ts

**What to do**:
- Delete `packages/api/modules/gameplay/logging.service.ts`
- Verify no imports reference it (confirmed: grep returned 0 results — all 7 consumers use `utils/logging.ts`)

**Must NOT do**:
- Do NOT touch `packages/api/utils/logging.ts` — this is the active logging service
- Do NOT change any consumer imports

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Single file deletion with zero consumers
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1 (with Tasks 1, 3-8)
- **Blocks**: None
- **Blocked By**: None

**References**:
- `packages/api/modules/gameplay/logging.service.ts` — dead code, zero imports
- `packages/api/utils/logging.ts` — the real logging service (7 consumers)

**Acceptance Criteria**:
- [ ] `packages/api/modules/gameplay/logging.service.ts` no longer exists
- [ ] `bun run typecheck` passes

**QA Scenarios**:

```
Scenario: Typecheck passes after dead file removal
Tool: Bash
Preconditions: None
Steps:
1. Run `bun run typecheck`
2. Assert: exit 0
Expected Result: No import errors
Evidence: .sisyphus/evidence/task-02-logging.txt
```

**Commit**: NO (grouped with Wave 1)

---

- [x] 3. Archive 3 unused table files to _archive/ + update schema.ts imports

**What to do**:
- Create `packages/core/db/_archive/tables/` directory
- Move these 3 files to `_archive/tables/`:
  - `tables/gameplay/leaderboards.ts` → `_archive/tables/gameplay/leaderboards.ts`
  - `tables/gameplay/blackjack_message.ts` → `_archive/tables/gameplay/blackjack_message.ts`
  - `tables/gameplay/provider_sessions.ts` → `_archive/tables/gameplay/provider_sessions.ts`
- Update `schema.ts` imports to reference `_archive/tables/` paths:
  - `./tables/gameplay/leaderboards` → `./_archive/tables/gameplay/leaderboards`
  - `./tables/gameplay/blackjack_message` → `./_archive/tables/gameplay/blackjack_message`
  - `./tables/gameplay/provider_sessions` → `./_archive/tables/gameplay/provider_sessions`
- Update `tables/gameplay/index.ts` to remove archived table exports

**Must NOT do**:
- Do NOT change the table definitions themselves
- Do NOT remove tables from `schema.ts` (drizzle-kit needs them)
- Do NOT change any migrations
- Do NOT archive any other tables (verified via camelCase grep: spinLogs, chat tables, depositLogs, etc. are all actively used)

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: File moves + import path updates in schema.ts
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1 (with Tasks 1-2, 4-8)
- **Blocks**: Task 4 (relations cleanup needs table archived first)
- **Blocked By**: None

**References**:
- `packages/core/db/schema.ts` — lines 31-37, exports archived table definitions
- `packages/core/db/tables/gameplay/leaderboards.ts` — leaderboards table (zero business logic usage)
- `packages/core/db/tables/gameplay/blackjack_message.ts` — blackjackMessage table (zero business logic usage)
- `packages/core/db/tables/gameplay/provider_sessions.ts` — providerSessions table (only in relations, no queries)
- `packages/core/db/tables/gameplay/index.ts` — exports leaderboards, will need cleanup

**Verification Data** (from camelCase grep):
- `leaderboards`: Only in definition/schema files, zero service/repository imports
- `blackjackMessage`: Only in definition/schema files, zero service/repository imports
- `providerSessions`: Only in relations.ts definitions, zero actual queries
- All other gameplay tables have active usage: `spinLogs` (spin.handler.ts, games.ts), `chatBans`/`chatBlocks`/`chatChannels`/`chatMessages`/`chatMotd` (chat.service.ts), etc.

**Acceptance Criteria**:
- [ ] All 3 files exist in `packages/core/db/_archive/tables/gameplay/`
- [ ] Original file locations no longer exist
- [ ] `schema.ts` imports updated to `_archive/tables/` paths
- [ ] `tables/gameplay/index.ts` no longer exports archived tables
- [ ] `bun run typecheck` passes
- [ ] `bun db:generate` works (schema resolves all tables)

**QA Scenarios**:

```
Scenario: Schema resolves all tables after archiving
Tool: Bash
Preconditions: Files moved to _archive/
Steps:
1. Run `bun run typecheck`
2. Assert: exit 0, schema.ts compiles
3. Grep for original paths in schema.ts
4. Assert: 0 matches (all updated to _archive/ paths)
Expected Result: Schema compiles, all tables resolve from _archive/ paths
Evidence: .sisyphus/evidence/task-03-archive.txt
```

**Commit**: NO (grouped with Wave 1)

---

- [x] 4. Remove providerSessions from relations.ts

**What to do**:
- Remove `providerSessions: r.many.providerSessions(),` from `packages/core/db/relations.ts`
- Located at line 26 in the `users:` relations block
- Also check for any other `providerSessions` references in relations.ts and remove them

**Must NOT do**:
- Do NOT change other relations
- Do NOT remove the providerSessions table file (already archived in Task 3)
- Do NOT touch schema.ts exports (keep for drizzle-kit)

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Remove orphaned relation references
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES (after Task 3)
- **Parallel Group**: Wave 1 (with Tasks 1-3, 5-8)
- **Blocks**: None
- **Blocked By**: Task 3 (table must be archived first)

**References**:
- `packages/core/db/relations.ts` — line 26: `providerSessions: r.many.providerSessions(),`
- Search for any other `providerSessions` references: `grep -n "providerSessions" packages/core/db/relations.ts`

**Acceptance Criteria**:
- [ ] `providerSessions` no longer referenced in relations.ts
- [ ] `bun run typecheck` passes
- [ ] Relations still compile correctly

**QA Scenarios**:

```
Scenario: providerSessions removed from relations
Tool: Bash
Preconditions: Task 3 complete
Steps:
1. Grep for "providerSessions" in relations.ts
2. Assert: 0 results
3. Run `bun run typecheck`
4. Assert: exit 0
Expected Result: No providerSessions references, typecheck passes
Evidence: .sisyphus/evidence/task-04-relations.txt
```

**Commit**: NO (grouped with Wave 1)

---

- [x] 5. Clean tables/index.ts (fix duplicates, remove entityTables)

**What to do**:
- Fix duplicate exports for chat tables in `tables/index.ts`:
  - Lines 5-14 have duplicate chat exports (exported twice each)
  - Remove the duplicate set (keep one export per table)
- Remove `entityTables` export (never imported anywhere)
  - Located at lines 44-53

**Must NOT do**:
- Do NOT remove non-archived table exports (chat tables, spinLogs, etc. are all used)
- Do NOT change table definitions

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Remove duplicate lines from barrel file
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1 (with Tasks 1-4, 6-8)
- **Blocks**: Tasks 9-14 (consumers need clean barrel)
- **Blocked By**: None

**References**:
- `packages/core/db/tables/index.ts` — 53 lines, barrel with all table re-exports
- Lines 5-14: duplicate chat exports
- Lines 44-53: entityTables export

**Acceptance Criteria**:
- [ ] No duplicate exports in tables/index.ts
- [ ] `entityTables` removed
- [ ] `bun run typecheck` passes

**QA Scenarios**:

```
Scenario: Barrel is clean
Tool: Bash
Preconditions: None
Steps:
1. Read tables/index.ts
2. Assert: no duplicate export lines
3. Assert: entityTables not exported
4. Run `bun run typecheck`
5. Assert: exit 0
Expected Result: Clean barrel, no duplicates, typecheck passes
Evidence: .sisyphus/evidence/task-05-barrel.txt
```

**Commit**: NO (grouped with Wave 1)

---

- [x] 6. Clean index.ts (remove dead function exports)

**What to do**:
- Remove `useDatabase()` function export (lines 29-34) — zero external consumers
- Remove `getDb()` function export (lines 45-47) — zero external consumers
- Remove `isDatabaseConnected` export from connection.ts re-export (line 20)
- Keep: `db` proxy (the only one consumers use), `createConnection`, `HOUSE_ID`, drizzle operators, `type Database`
- Keep: `export * from "./repositories"`, `export * from "./tables"`

**Must NOT do**:
- Do NOT remove `db` proxy (the lazy singleton — this IS the one used)
- Do NOT remove `createConnection` (used by main.ts)
- Do NOT remove `HOUSE_ID` (used by wallet.routes.ts, auth)

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Remove unused exports from barrel
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1 (with Tasks 1-5, 7-8)
- **Blocks**: None
- **Blocked By**: None

**References**:
- `packages/core/db/index.ts` — 47 lines
- Line 20: `isDatabaseConnected` export (dead)
- Lines 29-34: `useDatabase()` function (dead — only `db` proxy is used)
- Lines 45-47: `getDb()` function (dead)

**Acceptance Criteria**:
- [ ] `useDatabase()` function removed
- [ ] `getDb()` function removed
- [ ] `isDatabaseConnected` removed from exports
- [ ] `db` proxy, `createConnection`, `HOUSE_ID` preserved
- [ ] `bun run typecheck` passes

**QA Scenarios**:

```
Scenario: Dead exports removed, active exports preserved
Tool: Bash
Preconditions: None
Steps:
1. Grep for `useDatabase` across codebase (outside db package)
2. Assert: 0 results
3. Grep for `getDb` across codebase (outside db package)
4. Assert: 0 results
5. Run `bun run typecheck`
6. Assert: exit 0 (db proxy, createConnection still work)
Expected Result: Dead exports removed, no broken imports
Evidence: .sisyphus/evidence/task-06-index.txt
```

**Commit**: NO (grouped with Wave 1)

---

- [x] 7. Clean connection.ts (remove dead code)

**What to do**:
- Remove `GLOBAL_DB_KEY` constant (line 19) — used only by dead `isDatabaseConnected()`
- Remove `isDatabaseConnected()` function (lines 63-65) — zero external consumers
- Remove noop `MyLogWriter` class (lines 21-25) — commented-out body, does nothing
- Remove `logger` instance (line 26) — created from noop writer, passed to drizzle but has no effect
- Simplify `createConnection()`: remove logger parameter from drizzle() call
- Remove commented-out console.log lines (lines 53-55) from `useDatabase()`

**Must NOT do**:
- Do NOT change `createConnection` signature or behavior
- Do NOT change `useDatabase` behavior (just clean the code)
- Do NOT change the `db` proxy pattern

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Remove dead code from connection.ts
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1 (with Tasks 1-6, 8)
- **Blocks**: None
- **Blocked By**: None

**References**:
- `packages/core/db/connection.ts` — 65 lines
- Line 19: `GLOBAL_DB_KEY` constant (dead)
- Lines 21-26: `MyLogWriter` class + logger (dead — noop)
- Lines 53-55: debug console.log statements (remove)
- Lines 63-65: `isDatabaseConnected()` (dead)

**Acceptance Criteria**:
- [ ] `GLOBAL_DB_KEY` removed
- [ ] `isDatabaseConnected()` removed
- [ ] `MyLogWriter` class removed
- [ ] Debug console.logs removed from `useDatabase()`
- [ ] `bun run typecheck` passes
- [ ] `createConnection()` still works

**QA Scenarios**:

```
Scenario: Connection still works after cleanup
Tool: Bash
Preconditions: None
Steps:
1. Run `bun run typecheck`
2. Assert: exit 0
3. Grep for `isDatabaseConnected` across codebase
4. Assert: 0 results
Expected Result: Connection module compiles and functions correctly
Evidence: .sisyphus/evidence/task-07-connection.txt
```

**Commit**: NO (grouped with Wave 1)

---

- [x] 8. Flatten types/providers into tables/index.ts

**What to do**:
- In `tables/index.ts`: keep `export * from "../types/providers"` (it already re-exports provider types)
- The provider types path `@cashflow/core/db/types/providers` will still be accessible as a sub-path, but the canonical import is `@cashflow/core/db`
- No file changes needed — `@cashflow/core/db` already re-exports provider types via `tables/index.ts`

**Must NOT do**:
- Do NOT change the provider types file itself
- Do NOT change any type definitions

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Verify existing re-export chain is correct
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1 (with Tasks 1-7)
- **Blocks**: None
- **Blocked By**: None

**References**:
- `packages/core/db/tables/index.ts:3` — `export * from "../types/providers"` (already re-exports)
- `packages/core/db/types/providers.ts` — provider response types
- `@cashflow/core/db` → `tables/index.ts` → `types/providers` — chain is already correct

**Acceptance Criteria**:
- [ ] Provider types accessible from `@cashflow/core/db`
- [ ] `bun run typecheck` passes

**QA Scenarios**:

```
Scenario: Provider types accessible from main barrel
Tool: Bash
Preconditions: None
Steps:
1. Run `bun run typecheck`
2. Assert: exit 0
Expected Result: Provider types resolve from @cashflow/core/db
Evidence: .sisyphus/evidence/task-08-providers.txt
```

**Commit**: NO (grouped with Wave 1)

---

### Wave 2: Consumer Import Updates

- [x] 9. Update @cashflow/core/db/tables/types → @cashflow/core/db (12 client files)

**What to do**:
- Update 12 files in `apps/client/` to change:
  `import type { ... } from "@cashflow/core/db/tables/types"` → `import type { ... } from "@cashflow/core/db"`
- Files to update:
  - `apps/client/src/stores/game.store.ts`
  - `apps/client/src/stores/transaction.store.ts`
  - `apps/client/src/stores/vip.store.ts`
  - `apps/client/src/stores/auth.store.ts`
  - `apps/client/src/stores/user.store.ts`
  - `apps/client/src/stores/operator.store.ts`
  - `apps/client/src/utils/viputils.ts`
  - `apps/client/src/components/profile/ProfileEditor.vue`
  - `apps/client/src/components/races/LeaderBoard.vue`
  - `apps/client/src/components/home/GameCarousel.vue`
  - `apps/client/src/components/home/GameCard.vue`
- Also update `packages/api/client.exports.ts`:
  `export type { Game, Operator, Product, User } from "@cashflow/core/db/tables/types"` → `export type { Game, Operator, Product, User } from "@cashflow/core/db"`

**Must NOT do**:
- Do NOT add runtime imports to client code (keep `import type`)
- Do NOT change the imported type names

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Simple import path replacement across 12 files
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 2 (with Tasks 10-14)
- **Blocks**: None
- **Blocked By**: Task 5 (barrel must be clean)

**References**:
- `apps/client/src/stores/game.store.ts` — `import type { BetLog, GameSessionWithRelations, GameSummary }`
- `apps/client/src/stores/transaction.store.ts` — `import type { DepositLog, OperatorWithProducts, Product, Wallet }`
- `apps/client/src/stores/vip.store.ts` — `import type { VipInfo, VipLevel }`
- `apps/client/src/stores/auth.store.ts` — auth types
- `apps/client/src/stores/user.store.ts` — `import type { UserWithRelations }`
- `apps/client/src/stores/operator.store.ts` — `import type { Product }`
- `apps/client/src/utils/viputils.ts` — `import type { VipLevel }`
- `apps/client/src/components/profile/ProfileEditor.vue` — `import type { UserWithRelations }`
- `apps/client/src/components/races/LeaderBoard.vue` — `import type { UserWithRelations }`
- `apps/client/src/components/home/GameCarousel.vue` — `import type { GameSummary }`
- `apps/client/src/components/home/GameCard.vue` — `import type { GameSummary }`
- `packages/api/client.exports.ts` — `export type { Game, Operator, Product, User }`

**Acceptance Criteria**:
- [ ] All 12 files use `@cashflow/core/db` instead of `@cashflow/core/db/tables/types`
- [ ] `bun run typecheck` passes
- [ ] Grep for `@cashflow/core/db/tables/types` returns 0 results

**QA Scenarios**:

```
Scenario: Client types resolve from flattened path
Tool: Bash
Preconditions: None
Steps:
1. Run `bun run typecheck`
2. Assert: exit 0, no "cannot find module" errors
3. Grep for old path
4. Assert: 0 results
Expected Result: All client types resolve from @cashflow/core/db
Evidence: .sisyphus/evidence/task-09-client-types.txt
```

**Commit**: NO (grouped with Wave 2)

---

- [x] 10. Update @cashflow/core/db/repositories → @cashflow/core/db (13 API files)

**What to do**:
- Update 13 files in `packages/api/` to change:
  `import { repositories } from "@cashflow/core/db/repositories"` → `import { repositories } from "@cashflow/core/db"`
- Also update `rate-limiter.ts`:
  `import { getRedis } from "@cashflow/core/db/repositories"` → `import { getRedis } from "@cashflow/core/db"`
- Files to update:
  - `packages/api/modules/vip/lucky-reels.service.ts`
  - `packages/api/modules/vip/bonus.routes.ts`
  - `packages/api/modules/vip/vip.service.ts`
  - `packages/api/modules/affiliates/affiliates.ts`
  - `packages/api/modules/affiliates/affiliate.service.ts`
  - `packages/api/modules/gameplay/bet-processing.service.ts`
  - `packages/api/modules/gameplay/spin.handler.ts`
  - `packages/api/modules/wallet/wallet.service.ts`
  - `packages/api/modules/chat/utils/rate-limiter.ts`
  - `packages/api/modules/users/users.service.ts`
  - `packages/api/modules/gameSession/gameSession.service.ts`
  - `packages/api/modules/providers/skywind/skywind.handler.ts`
  - `packages/api/modules/providers/kickass/kickass.handler.ts`
  - `packages/api/modules/operators/operator.service.ts`

**Must NOT do**:
- Do NOT change any usage of `repositories` or `getRedis`
- Do NOT add new imports

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Simple import path replacement
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 2 (with Tasks 9, 11-14)
- **Blocks**: None
- **Blocked By**: Task 5

**References**:
- All 14 files listed above — each imports `repositories` or `getRedis` from `@cashflow/core/db/repositories`

**Acceptance Criteria**:
- [ ] All 14 files use `@cashflow/core/db` instead of `@cashflow/core/db/repositories`
- [ ] `bun run typecheck` passes
- [ ] Grep for `@cashflow/core/db/repositories` returns 0 results (outside db package)

**QA Scenarios**:

```
Scenario: Repository imports resolve from flattened path
Tool: Bash
Preconditions: None
Steps:
1. Run `bun run typecheck`
2. Assert: exit 0
3. Grep for old path outside db package
4. Assert: 0 results
Expected Result: All repository imports resolve from @cashflow/core/db
Evidence: .sisyphus/evidence/task-10-repos.txt
```

**Commit**: NO (grouped with Wave 2)

---

- [x] 11. Update @cashflow/core/db/tables → @cashflow/core/db (2 API files)

**What to do**:
- Update `packages/api/modules/chat/chat.service.ts`:
  `import { chatBans, chatBlocks, chatChannels, chatMessages, chatMotd, users } from "@cashflow/core/db/tables"` → `import { chatBans, chatBlocks, chatChannels, chatMessages, chatMotd, users } from "@cashflow/core/db"`
- Update `packages/api/e2e/setup/test-user.ts`:
  `import type { User } from "@cashflow/core/db/tables"` → `import type { User } from "@cashflow/core/db"`

**Must NOT do**:
- Do NOT change the imported names

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: 2 files, simple path change
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 2 (with Tasks 9-10, 12-14)
- **Blocks**: None
- **Blocked By**: Task 5

**References**:
- `packages/api/modules/chat/chat.service.ts` — imports chat tables + users
- `packages/api/e2e/setup/test-user.ts` — imports type User

**Acceptance Criteria**:
- [ ] Both files use `@cashflow/core/db`
- [ ] `bun run typecheck` passes

**QA Scenarios**:

```
Scenario: Table imports resolve from flattened path
Tool: Bash
Preconditions: None
Steps:
1. Run `bun run typecheck`
2. Assert: exit 0
Expected Result: Chat tables and User type resolve from @cashflow/core/db
Evidence: .sisyphus/evidence/task-11-tables.txt
```

**Commit**: NO (grouped with Wave 2)

---

- [x] 12. Update @cashflow/core/db/types/providers → @cashflow/core/db (1 API file)

**What to do**:
- Update `packages/api/modules/providers/providers.ts`:
  `export type { ... } from "@cashflow/core/db/types/providers"` → `export type { ... } from "@cashflow/core/db"`

**Must NOT do**:
- Do NOT change the re-exported type names

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: 1 file, simple path change
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 2 (with Tasks 9-11, 13-14)
- **Blocks**: None
- **Blocked By**: Task 5

**References**:
- `packages/api/modules/providers/providers.ts` — re-exports all provider response types

**Acceptance Criteria**:
- [ ] File uses `@cashflow/core/db`
- [ ] `bun run typecheck` passes

**QA Scenarios**:

```
Scenario: Provider types re-export resolves
Tool: Bash
Preconditions: None
Steps:
1. Run `bun run typecheck`
2. Assert: exit 0
Expected Result: Provider types re-export from @cashflow/core/db
Evidence: .sisyphus/evidence/task-12-provider-types.txt
```

**Commit**: NO (grouped with Wave 2)

---

- [x] 13. Consolidate multi-path imports in service files

**What to do**:
- Files that import from BOTH `@cashflow/core/db` AND `@cashflow/core/db/repositories` (or other sub-paths) need consolidation:
- `packages/api/modules/wallet/wallet.service.ts` — imports from `@cashflow/core/db` + `@cashflow/core/db/repositories` + `@cashflow/core` → consolidate to `@cashflow/core` (which re-exports everything)
- `packages/api/modules/operators/operator.service.ts` — imports from `@cashflow/core` + `@cashflow/core/db` + `@cashflow/core/db/repositories` → consolidate to `@cashflow/core`
- `packages/api/modules/gameplay/spin.handler.ts` — imports from `@cashflow/core/db` + `@cashflow/core/db/repositories` + `@cashflow/core` → consolidate to `@cashflow/core`
- `packages/api/modules/chat/chat.service.ts` — imports from `@cashflow/core/db` + `@cashflow/core/db/tables` → consolidate to `@cashflow/core/db`
- For each file: merge multiple import statements into one

**Must NOT do**:
- Do NOT change any imported names
- Do NOT add new imports

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Merge import statements in 4 files
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 2 (with Tasks 9-12, 14)
- **Blocks**: None
- **Blocked By**: Task 5

**References**:
- `packages/api/modules/wallet/wallet.service.ts` — 3 import paths from core/db
- `packages/api/modules/operators/operator.service.ts` — 3 import paths from core/db
- `packages/api/modules/gameplay/spin.handler.ts` — 3 import paths from core/db
- `packages/api/modules/chat/chat.service.ts` — 2 import paths from core/db

**Acceptance Criteria**:
- [ ] Each file has at most 1 import from `@cashflow/core/db` (or `@cashflow/core`)
- [ ] `bun run typecheck` passes

**QA Scenarios**:

```
Scenario: Multi-path imports consolidated
Tool: Bash
Preconditions: None
Steps:
1. Read each of the 4 files
2. Assert: each has <= 1 import from @cashflow/core/db or @cashflow/core
3. Run `bun run typecheck`
4. Assert: exit 0
Expected Result: No duplicate import paths, typecheck passes
Evidence: .sisyphus/evidence/task-13-consolidate.txt
```

**Commit**: NO (grouped with Wave 2)

---

- [x] 14. Clean @cashflow/core/index.ts barrel re-exports

**What to do**:
- In `packages/core/index.ts`:
- Keep `export * from "./db"` (re-exports everything from db barrel)
- Keep `export * from "./db/schema"` and `export * as schema from "./db/schema"` (for drizzle-kit compat)
- Remove redundant `export * from "./db/tables"` (already included via `export * from "./db"`)
- Remove type-only repository re-exports (WalletRepository, UserRepository, etc.) — these are already exported via `export * from "./db"` which re-exports `./repositories`
- This simplifies `@cashflow/core` from 41 lines to ~25 lines

**Must NOT do**:
- Do NOT remove `export * from "./db"` (the main db barrel)
- Do NOT remove `export * from "./db/schema"` (drizzle-kit needs it)
- Do NOT change non-db exports (auth, config, errors, events)

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Remove redundant re-exports from barrel
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 2 (with Tasks 9-13)
- **Blocks**: None
- **Blocked By**: Tasks 1-8

**References**:
- `packages/core/index.ts` — 41 lines
- Line 39: `export * from "./db/tables"` (redundant — already via `./db`)
- Lines 23-36: type-only repository re-exports (redundant — already via `./db/repositories`)

**Acceptance Criteria**:
- [ ] `@cashflow/core` still exports all db tables, types, repos, operators
- [ ] No redundant re-exports
- [ ] `bun run typecheck` passes

**QA Scenarios**:

```
Scenario: Core barrel still exports everything
Tool: Bash
Preconditions: None
Steps:
1. Run `bun run typecheck`
2. Assert: exit 0
3. Grep for imports from `@cashflow/core` that use tables, repos, types
4. Assert: all resolve without errors
Expected Result: All existing imports from @cashflow/core still work
Evidence: .sisyphus/evidence/task-14-core-barrel.txt
```

**Commit**: NO (grouped with Wave 2)

---

### Wave 3: Verification

- [x] 15. Grep removed paths to verify zero references

**What to do**:
- Run comprehensive grep to verify no remaining references to removed paths:
  - `grep -r "@cashflow/core/db/tables/types" packages/ apps/ --include="*.ts" --include="*.vue" | grep -v node_modules | grep -v _archive`
  - `grep -r '"@cashflow/core/db/tables"' packages/ apps/ --include="*.ts" --include="*.vue" | grep -v node_modules | grep -v _archive`
  - `grep -r "@cashflow/core/db/types/providers" packages/ apps/ --include="*.ts" | grep -v node_modules | grep -v _archive`
  - `grep -r "@cashflow/core/db/repositories" packages/ apps/ --include="*.ts" | grep -v node_modules | grep -v _archive`
- All should return 0 results

**Must NOT do**:
- Do NOT fail silently — must report all matches found

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Verification grep commands
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 3 (with Tasks 16-17)
- **Blocks**: None
- **Blocked By**: Tasks 9-14

**References**:
- Success criteria in plan: zero remaining references to old paths

**Acceptance Criteria**:
- [ ] Zero matches for `@cashflow/core/db/tables/types` (outside db package)
- [ ] Zero matches for `@cashflow/core/db/tables` (outside db package)
- [ ] Zero matches for `@cashflow/core/db/types/providers` (outside db package)
- [ ] Zero matches for `@cashflow/core/db/repositories` (outside db package)

**QA Scenarios**:

```
Scenario: All old import paths removed
Tool: Bash
Preconditions: Tasks 9-14 complete
Steps:
1. Run all grep commands for old paths
2. Assert: each returns 0 results
Expected Result: No remaining references to deprecated paths
Evidence: .sisyphus/evidence/task-15-grep.txt
```

**Commit**: NO (grouped with Wave 2)

---

- [x] 16. Run typecheck + lint

**What to do**:
- Run `bun run typecheck` — verify TypeScript compiles
- Run `bun run lint` — verify no linting issues

**Must NOT do**:
- Do NOT skip lint even if typecheck passes

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Standard verification commands
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 3 (with Tasks 15, 17)
- **Blocks**: None
- **Blocked By**: Tasks 9-14

**Acceptance Criteria**:
- [ ] `bun run typecheck` exits 0
- [ ] `bun run lint` exits 0

**QA Scenarios**:

```
Scenario: TypeScript and lint pass
Tool: Bash
Preconditions: Tasks 9-14 complete
Steps:
1. Run `bun run typecheck`
2. Assert: exit 0
3. Run `bun run lint`
4. Assert: exit 0
Expected Result: Both commands pass
Evidence: .sisyphus/evidence/task-16-quality.txt
```

**Commit**: NO (grouped with Wave 2)

---

- [x] 17. Verify drizzle-kit migration generation

**What to do**:
- Run `bun db:generate` to verify schema.ts still resolves all tables
- Verify no "Cannot find module" errors for archived tables

**Must NOT do**:
- Do NOT skip this — schema.ts must resolve for drizzle-kit

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Verify drizzle-kit integration
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 3 (with Tasks 15-16)
- **Blocks**: None
- **Blocked By**: Task 3 (schema.ts must have updated paths)

**References**:
- `packages/core/db/schema.ts` — must resolve all tables from `_archive/` paths

**Acceptance Criteria**:
- [ ] `bun db:generate` runs without errors
- [ ] Schema resolves all tables

**QA Scenarios**:

```
Scenario: Drizzle-kit migration generation works
Tool: Bash
Preconditions: Tasks 3, 15-16 complete
Steps:
1. Run `bun db:generate`
2. Assert: no errors, schema resolves
Expected Result: Migration generation succeeds
Evidence: .sisyphus/evidence/task-17-drizzle.txt
```

**Commit**: NO (grouped with Wave 2)

---

## Final Verification Wave

- [x] F1. **Plan Compliance Audit** — `oracle`
Read the plan end-to-end. For each "Must Have": verify implementation exists (read file, grep for path). For each "Must NOT Have": search codebase for forbidden patterns. Check evidence files exist in .sisyphus/evidence/. Verify all 28 consumer files updated. Confirm only 3 tables archived (not 15).
Output: `Must Have [N/N] | Must NOT Have [N/N] | Tasks [N/N] | VERDICT: APPROVE/REJECT`

- [x] F2. **Code Quality Review** — `unspecified-high`
Run `bun run typecheck` + `bun run lint`. Review all changed files for: `as any`/`@ts-ignore`, unused imports, commented-out code. Verify no runtime imports added to client code. Check archived files are properly moved. Verify relations.ts has no providerSessions references.
Output: `Typecheck [PASS/FAIL] | Lint [PASS/FAIL] | Files [N clean/N issues] | VERDICT`

- [x] F3. **Import Path Verification** — `deep`
Grep for ALL removed paths to verify zero remaining references:
- `@cashflow/core/db/tables` (outside db/ and schema.ts): 0 matches
- `@cashflow/core/db/tables/types` (outside db/ and schema.ts): 0 matches
- `@cashflow/core/db/types/providers` (outside db/): 0 matches
- `@cashflow/core/db/repositories` (outside db/): 0 matches
- Verify `bun db:generate` works (schema.ts resolves all tables)
- Verify `providerSessions` not in relations.ts
Output: `Paths [N/N clean] | Drizzle-kit [PASS/FAIL] | Relations [CLEAN/ISSUES] | VERDICT`

---

## Commit Strategy

- **Single commit** after all waves complete
- Message: `refactor(db): simplify packages/core/db/ — remove dead code, archive unused tables, flatten barrel exports`
- Files: ~25 files (3 archived, 1 deleted, ~20 modified)
- Pre-commit: `bun run typecheck && bun run lint`

---

## Success Criteria

### Verification Commands
```bash
bun run typecheck  # Expected: 0 errors
bun run lint       # Expected: 0 issues

grep -r "@cashflow/core/db/tables/types" packages/ apps/ --include="*.ts" --include="*.vue" | grep -v node_modules | grep -v _archive | grep -v schema.ts
# Expected: 0 matches

grep -r '"@cashflow/core/db/tables"' packages/ apps/ --include="*.ts" --include="*.vue" | grep -v node_modules | grep -v _archive | grep -v schema.ts
# Expected: 0 matches

grep -r "@cashflow/core/db/types/providers" packages/ apps/ --include="*.ts" | grep -v node_modules | grep -v _archive
# Expected: 0 matches

grep -r "@cashflow/core/db/repositories" packages/ apps/ --include="*.ts" | grep -v node_modules | grep -v _archive
# Expected: 0 matches (except internal)

grep -r "providerSessions" packages/core/db/relations.ts
# Expected: 0 matches
```

### Final Checklist
- [ ] All dead code removed (caching/, logging.service.ts, dead exports)
- [ ] 3 table files archived to `_archive/tables/` (leaderboards, blackjackMessage, providerSessions)
- [ ] providerSessions removed from relations.ts
- [ ] All barrel exports flattened
- [ ] All 28 consumer imports updated
- [ ] typecheck passes
- [ ] lint passes
- [ ] drizzle-kit migration generation works

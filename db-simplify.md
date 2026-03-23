# DB Layer Simplification

## TL;DR

> **Quick Summary**: Comprehensive cleanup of `packages/core/db/` — remove 10,500 lines of stale generated code, eliminate dead functions, consolidate duplicated patterns across repositories, and fix inconsistencies.
>
> **Deliverables**:
>
> - ~10,700 lines removed (mostly `schema.d.ts`)
> - ~200 lines of boilerplate consolidated in repositories
> - 13 API caller files migrated to modern repository API
> - All existing tests pass, zero behavioral changes
>
> **Estimated Effort**: Medium
> **Parallel Execution**: NO - sequential (dependency chain)
> **Critical Path**: Dead code cleanup → schema.d.ts → tryUseDatabase → schema.ts → lock pattern → updateField → provider types → lazy db → caller migration

---

## Context

### Original Request

"Analyze @packages/core/db/ and help me come up with some ways to simplify it"

### Interview Summary

**Key Discussions**:

- Full cleanup scope: all 11 simplification items confirmed
- Refactoring intent: no new functionality, behavior preservation only
- 5 concrete repositories extend CachedRepository<T>, all import-only by packages/api

**Research Findings**:

- `schema.d.ts` is 10,480 lines, imports from non-existent `./tables/core`, no file imports it — stale tsc declaration output
- `tryUseDatabase` is identical to `useDatabase`, used in 6 repo constructors + base.ts
- 13 API files use legacy `getXxxRepository()` wrappers, 0 use `initRedis` in API
- `linkRepositories()` is a no-op, only referenced in definition + docs
- Lock pattern in UserRepository (by id) and AgentProfileRepository (by userId) — same algorithm, different key
- `db` singleton in index.ts:47 eagerly calls `useDatabase()` — startup ordering hazard

### Metis Review

**Identified Gaps** (addressed):

- schema.d.ts generation mechanism: Verified it's stale tsc output, not drizzle-kit. Safe to gitignore.
- tryUseDatabase usage: Found 6 repo files importing it. Plan includes updating all to useDatabase.
- API caller count: 13 files use legacy wrappers. Migration included in final task.
- Lock pattern key derivation: UserRepository locks by `id`, AgentProfileRepository by `userId`. Plan uses configurable `getLockKey()`.
- linkRepositories(): Verified no callers. Safe to remove.
- Two Redis systems: Out of scope (noted as future work). Guardrail set.

---

## Work Objectives

### Core Objective

Remove dead code, consolidate duplicated patterns, and fix inconsistencies in `packages/core/db/` — reducing ~10,900 lines total while preserving exact runtime behavior.

### Concrete Deliverables

- `schema.d.ts` removed from source control (gitignored)
- `tryUseDatabase` eliminated (6 repos + base.ts updated)
- Backward-compat wrappers removed (13 API callers migrated)
- Lock pattern moved to `CachedRepository` base class
- Generic `updateField()` replaces 15+ boilerplate methods
- Provider response types extracted from `tables/types.ts`
- `db` singleton deferred (lazy getter)
- Dead comments/code removed
- `connection.d.ts` fixed

### Definition of Done

- [ ] `bun test packages/core/db/**` — all 5 test files pass
- [ ] `bun run build` in packages/core — exit code 0
- [ ] `bun run build` in packages/api — exit code 0
- [ ] `tsc --noEmit` workspace-wide — exit code 0
- [ ] Zero behavioral changes — same runtime behavior

### Must Have

- All existing tests pass after each commit
- No functional changes to any repository behavior
- Lock serialization semantics preserved exactly

### Must NOT Have (Guardrails)

- No changes to `packages/api/modules/providers/` handler files (unless they import removed symbols)
- No consolidation of the two Redis systems (separate architectural change)
- No changes to `HOUSE_ID` lazy getter pattern (already correct)
- No scope creep into non-DB packages

---

## Verification Strategy (MANDATORY)

### Test Decision

- **Infrastructure exists**: YES
- **Automated tests**: Tests-after (existing tests verify behavior preservation)
- **Framework**: bun test

### QA Policy

Every task MUST include agent-executed QA scenarios. Evidence saved to `.sisyphus/evidence/task-{N}-{scenario-slug}.{ext}`.

- **Build verification**: Bash — `cd packages/core && bun run build`
- **Test verification**: Bash — `cd packages/core && bun test db/`
- **API build**: Bash — `cd packages/api && bun run build`
- **Type check**: Bash — `bunx tsc --noEmit`

---

## Execution Strategy

### Sequential Execution (dependency chain)

```
Task 1: Dead comment/code cleanup (items 9, 10) — zero risk
Task 2: Gitignore schema.d.ts + delete file (item 1) — verified safe
Task 3: Fix connection.d.ts missing exports (item 11) — trivial
Task 4: Remove tryUseDatabase, update 6 repos (item 3) — low risk
Task 5: Consolidate schema.ts double-imports (item 6) — low risk
Task 6: Extract lock pattern to base class (item 5) — medium risk
Task 7: Extract generic updateField() to base class (item 4) — medium risk
Task 8: Move provider response types (item 7) — low risk
Task 9: Lazy db getter (item 8) — medium risk
Task 10: Migrate 13 API callers + remove wrappers (item 2) — high risk
```

### Dependency Matrix

| Task | Depends On | Blocks  |
| ---- | ---------- | ------- |
| 1    | None       | None    |
| 2    | None       | None    |
| 3    | None       | None    |
| 4    | None       | 5, 6, 7 |
| 5    | None       | None    |
| 6    | 4          | None    |
| 7    | 4          | None    |
| 8    | None       | None    |
| 9    | None       | None    |
| 10   | 4, 5, 6, 7 | None    |

### Agent Dispatch Summary

- Tasks 1-3: `quick` — trivial removals
- Tasks 4-5: `quick` — simple renames/consolidation
- Tasks 6-7: `deep` — requires understanding lock/update semantics
- Task 8: `quick` — file move
- Task 9: `deep` — requires understanding startup sequence
- Task 10: `unspecified-high` — 13 files to migrate

---

## TODOs

- [ ] 1. Clean dead comments and unused code

  **What to do**:
  - Remove ~15 lines of commented-out code from `tables/gameplay/provider_responses.ts` (lines 1-15, abandoned pgTable definition)
  - Remove commented-out columns from `tables/gameplay/games.ts` (commented `developerMeta`, `gameStatus`, `orientation`, `settings`, `internal` fields)
  - Remove `insert()` wrapper methods from WalletRepository, UserRepository, OperatorRepository that just call `this.save()` (GameSessionRepository does not have one)
  - Remove unused `*RepositoryConfig` type exports (WalletRepositoryConfig, GameSessionRepositoryConfig, OperatorRepositoryConfig, AgentProfileRepositoryConfig) — constructors take raw params, these types are never used
  - Remove `linkRepositories()` no-op function from `repositories/index.ts`

  **Must NOT do**:
  - Do NOT change any runtime behavior
  - Do NOT remove non-trivial methods (e.g., AgentProfileRepository.create has cache side effects)

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Simple dead code removal, no architectural decisions
  - **Skills**: []
    - No special skills needed

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential (Task 1 of chain)
  - **Blocks**: None
  - **Blocked By**: None (can start immediately)

  **References**:
  - `packages/core/db/tables/gameplay/provider_responses.ts` — lines 1-15, commented-out pgTable
  - `packages/core/db/tables/gameplay/games.ts` — commented-out column pairs (developerMeta, gameStatus, orientation, settings, internal)
  - `packages/core/db/repositories/wallet/wallet-repository.ts:62-64` — trivial `insert(){ return this.save() }`
  - `packages/core/db/repositories/user/user-repository.ts:81-83` — trivial `insert(){ return this.save() }`
  - `packages/core/db/repositories/operator/operator-repository.ts:48-50` — trivial `insert(){ return this.save() }`
  - `packages/core/db/repositories/gameSession/game-session-repository.ts` — check if insert exists
  - `packages/core/db/repositories/index.ts:173-175` — `linkRepositories()` no-op

  **Acceptance Criteria**:
  - [ ] `cd packages/core && bun test db/` — all tests pass
  - [ ] `cd packages/core && bun run build` — exit 0
  - [ ] Grep for `linkRepositories` returns 0 results outside docs/
  - [ ] Grep for commented-out code in provider_responses.ts and games.ts returns 0 results

  **QA Scenarios**:

  ```
  Scenario: Build and test still pass after dead code removal
    Tool: Bash
    Preconditions: None
    Steps:
      1. Run `cd packages/core && bun test db/cache.test.ts db/shutdown.test.ts`
      2. Assert: all tests pass, 0 failures
      3. Run `cd packages/core && bun run build`
      4. Assert: exit code 0
    Expected Result: All tests pass, build succeeds
    Failure Indicators: Any test failure or build error
    Evidence: .sisyphus/evidence/task-01-build-test.txt
  ```

  **Commit**: YES
  - Message: `[db] Remove dead code and trivial wrappers`
  - Files: `packages/core/db/tables/gameplay/provider_responses.ts`, `packages/core/db/tables/gameplay/games.ts`, relevant repo files, `packages/core/db/repositories/index.ts`
  - Pre-commit: `cd packages/core && bun test db/`

---

- [ ] 2. Gitignore schema.d.ts and delete from source

  **What to do**:
  - Verify `schema.d.ts` is NOT imported by any file in the workspace (confirmed: grep returned 0 results)
  - Verify `schema.d.ts` references non-existent `./tables/core` (confirmed: file starts with `import * as core from "./tables/core"`)
  - Add `schema.d.ts` to `.gitignore` in `packages/core/db/`
  - Delete `packages/core/db/schema.d.ts` from the repository
  - Verify that TypeScript type inference still works (types come from `schema.ts` exports, not `.d.ts`)

  **Must NOT do**:
  - Do NOT delete `schema.ts` (the source of truth)
  - Do NOT modify any type exports — `schema.ts` provides all types via Drizzle inference

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: File deletion + gitignore update
  - **Skills**: []
    - No special skills needed

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential (Task 2)
  - **Blocks**: None
  - **Blocked By**: None

  **References**:
  - `packages/core/db/schema.d.ts` — 10,480 lines, stale tsc output
  - `packages/core/db/schema.ts` — source of truth for all table types
  - `.gitignore` — add pattern here

  **Acceptance Criteria**:
  - [ ] `schema.d.ts` no longer exists in repo
  - [ ] `.gitignore` includes `schema.d.ts`
  - [ ] `cd packages/core && bun run build` — exit 0
  - [ ] `bunx tsc --noEmit` — exit 0 (types still resolve from schema.ts)

  **QA Scenarios**:

  ```
  Scenario: Types still resolve after schema.d.ts removal
    Tool: Bash
    Preconditions: schema.d.ts deleted
    Steps:
      1. Run `cd packages/core && bun run build`
      2. Assert: exit code 0, no type errors
      3. Run `bunx tsc --noEmit`
      4. Assert: exit code 0
    Expected Result: All types resolve from schema.ts exports
    Failure Indicators: Any "cannot find module" or type errors
    Evidence: .sisyphus/evidence/task-02-typecheck.txt
  ```

  **Commit**: YES
  - Message: `[db] Remove stale schema.d.ts — types inferred from schema.ts`
  - Files: `packages/core/db/schema.d.ts` (delete), `.gitignore`
  - Pre-commit: `bunx tsc --noEmit`

---

- [ ] 3. Fix connection.d.ts missing exports

  **What to do**:
  - Add missing declarations to `connection.d.ts`:
    - `createConnectionAsync(connectionString: string): Promise<Database>`
  - Remove `tryUseDatabase` declaration if Task 4 completes first (or handle in Task 4)
  - Verify the `.d.ts` matches the actual `.ts` exports

  **Must NOT do**:
  - Do NOT add runtime code — `.d.ts` is types-only

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Add 1 line to declaration file
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential (Task 3)
  - **Blocks**: None
  - **Blocked By**: None

  **References**:
  - `packages/core/db/connection.d.ts` — current 22-line declaration file
  - `packages/core/db/connection.ts:33-38` — `createConnectionAsync` definition

  **Acceptance Criteria**:
  - [ ] `connection.d.ts` declares all exports from `connection.ts`
  - [ ] `bunx tsc --noEmit` — exit 0

  **QA Scenarios**:

  ```
  Scenario: connection.d.ts is complete
    Tool: Bash
    Preconditions: None
    Steps:
      1. Read connection.ts exports vs connection.d.ts declarations
      2. Assert: every exported function/type in .ts has a declaration in .d.ts
      3. Run `bunx tsc --noEmit`
      4. Assert: exit code 0
    Expected Result: Declarations match exports, no type errors
    Evidence: .sisyphus/evidence/task-03-dts-check.txt
  ```

  **Commit**: YES
  - Message: `[db] Fix connection.d.ts missing createConnectionAsync declaration`
  - Files: `packages/core/db/connection.d.ts`
  - Pre-commit: `bunx tsc --noEmit`

---

- [ ] 4. Remove tryUseDatabase, replace with useDatabase

  **What to do**:
  - Remove `tryUseDatabase` function from `connection.ts` (lines 47-52)
  - In `repositories/base.ts`: change `import { tryUseDatabase }` → `import { useDatabase }` and update constructor call
  - In `repositories/wallet/wallet-repository.ts`: change import + constructor default
  - In `repositories/user/user-repository.ts`: change import + constructor default
  - In `repositories/operator/operator-repository.ts`: change import + constructor default
  - In `repositories/gameSession/game-session-repository.ts`: change import + constructor default
  - In `repositories/agent-profile-repository.ts`: change import + constructor default
  - Verify no other callers exist (confirmed: only these 7 files)

  **Must NOT do**:
  - Do NOT change the behavior — `useDatabase()` throws the same error as `tryUseDatabase()`
  - Do NOT export `tryUseDatabase` — it was never exported from `index.ts`

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Simple rename across 7 files
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential (Task 4)
  - **Blocks**: Tasks 6, 7, 10
  - **Blocked By**: None

  **References**:
  - `packages/core/db/connection.ts:47-52` — `tryUseDatabase` to remove
  - `packages/core/db/repositories/base.ts:9` — import to update
  - `packages/core/db/repositories/wallet/wallet-repository.ts:12` — import to update
  - `packages/core/db/repositories/user/user-repository.ts:12` — import to update
  - `packages/core/db/repositories/operator/operator-repository.ts:10` — import to update
  - `packages/core/db/repositories/gameSession/game-session-repository.ts:11` — import to update
  - `packages/core/db/repositories/agent-profile-repository.ts:6` — import to update

  **Acceptance Criteria**:
  - [ ] `tryUseDatabase` no longer exists in connection.ts
  - [ ] Grep for `tryUseDatabase` returns 0 results
  - [ ] All 5 test files pass: `cd packages/core && bun test db/`
  - [ ] Build passes: `cd packages/core && bun run build`

  **QA Scenarios**:

  ```
  Scenario: Repositories still work with useDatabase
    Tool: Bash
    Preconditions: None
    Steps:
      1. Run `cd packages/core && bun test db/repositories/wallet/wallet-repository.test.ts`
      2. Assert: all tests pass
      3. Run `cd packages/core && bun test db/`
      4. Assert: all tests pass, 0 failures
    Expected Result: All repository tests pass — behavior unchanged
    Failure Indicators: Any import error or test failure
    Evidence: .sisyphus/evidence/task-04-repo-tests.txt
  ```

  **Commit**: YES
  - Message: `[db] Remove tryUseDatabase — identical to useDatabase`
  - Files: `packages/core/db/connection.ts`, `packages/core/db/repositories/base.ts`, 5 repo files
  - Pre-commit: `cd packages/core && bun test db/`

---

- [ ] 5. Consolidate schema.ts double-import block

  **What to do**:
  - In `schema.ts`: merge the export block (lines 1-61) and import block (lines 63-95) into a single-pass pattern:
    - Import each table once at the top
    - Re-export with `export { ... }`
    - Build the `schema` object from the same imports
  - This eliminates ~35 lines of duplicate import statements
  - Drizzle requires the `schema` object to use named imports (not re-exports), so the single import must happen first

  **Must NOT do**:
  - Do NOT change the `schema` object contents — same tables, same keys
  - Do NOT change any table definitions — only the import/export bookkeeping

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Mechanical refactoring of import statements
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential (Task 5)
  - **Blocks**: None
  - **Blocked By**: None

  **References**:
  - `packages/core/db/schema.ts` — 107 lines, lines 1-61 exports + lines 63-95 re-imports

  **Acceptance Criteria**:
  - [ ] `schema.ts` has single import block (~60 lines instead of ~95)
  - [ ] `schema` object contains identical tables
  - [ ] `cd packages/core && bun run build` — exit 0
  - [ ] `bunx tsc --noEmit` — exit 0

  **QA Scenarios**:

  ```
  Scenario: Schema object unchanged after consolidation
    Tool: Bash
    Preconditions: None
    Steps:
      1. Run `cd packages/core && bun run build`
      2. Assert: exit code 0
      3. Run `bunx tsc --noEmit`
      4. Assert: exit code 0, no type errors from schema
    Expected Result: Build passes, schema object has same shape
    Failure Indicators: Any type error related to schema
    Evidence: .sisyphus/evidence/task-05-schema-check.txt
  ```

  **Commit**: YES
  - Message: `[db] Consolidate schema.ts double-import block`
  - Files: `packages/core/db/schema.ts`
  - Pre-commit: `bunx tsc --noEmit`

---

- [ ] 6. Extract lock pattern to CachedRepository base class

  **What to do**:
  - Add a generic per-entity locking mechanism to `CachedRepository<T>` in `base.ts`:

    ```typescript
    private locks = new Map<string, Promise<void>>()

    protected async withLock<R>(
      id: string,
      fn: () => Promise<R>
    ): Promise<R> {
      const currentLock = this.locks.get(id) ?? Promise.resolve()
      const task = (async () => {
        await currentLock
        return fn()
      })()
      const notifier = task.then(() => {}).catch(() => {})
      this.locks.set(id, notifier)
      notifier.finally(() => {
        if (this.locks.get(id) === notifier) {
          this.locks.delete(id)
        }
      })
      return task
    }
    ```

  - Refactor `UserRepository.update()` to use `withLock(id, ...)` — remove `private locks` field and inline lock logic
  - Refactor `AgentProfileRepository.update()` to use `withLock(userId, ...)` — remove `private locks` field and inline lock logic
  - Preserve exact same serialization semantics: concurrent updates to same entity are serialized, different entities run in parallel

  **Must NOT do**:
  - Do NOT change lock semantics — must serialize per-entity exactly as before
  - Do NOT add locking to repositories that don't currently use it
  - Do NOT change the `getLockKey` behavior — UserRepository uses `id`, AgentProfileRepository uses `userId` (caller passes the key)

  **Recommended Agent Profile**:
  - **Category**: `deep`
    - Reason: Requires understanding concurrency semantics, must preserve exact behavior
  - **Skills**: []
    - No special skills needed

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential (Task 6)
  - **Blocks**: None
  - **Blocked By**: Task 4

  **References**:
  - `packages/core/db/repositories/base.ts` — add `withLock()` method here
  - `packages/core/db/repositories/user/user-repository.ts:23,89-112` — lock pattern to extract
  - `packages/core/db/repositories/agent-profile-repository.ts:14,52-71` — lock pattern to extract
  - `packages/core/db/repositories/user/user-repository.test.ts` — existing tests to verify

  **Acceptance Criteria**:
  - [ ] `withLock()` method exists on `CachedRepository`
  - [ ] `UserRepository` no longer has `private locks` field
  - [ ] `AgentProfileRepository` no longer has `private locks` field
  - [ ] Both repos use `withLock()` in their `update()` methods
  - [ ] `cd packages/core && bun test db/repositories/user/user-repository.test.ts` — pass
  - [ ] `cd packages/core && bun test db/` — all pass

  **QA Scenarios**:

  ```
  Scenario: Lock serialization preserved
    Tool: Bash (bun test)
    Preconditions: None
    Steps:
      1. Run `cd packages/core && bun test db/repositories/user/user-repository.test.ts`
      2. Assert: all tests pass (existing tests verify update behavior)
      3. Run full test suite: `cd packages/core && bun test db/`
      4. Assert: all pass
    Expected Result: Existing tests validate lock behavior is preserved
    Failure Indicators: Any test failure — lock semantics changed
    Evidence: .sisyphus/evidence/task-06-lock-tests.txt
  ```

  **Commit**: YES
  - Message: `[db] Extract lock pattern to CachedRepository base class`
  - Files: `packages/core/db/repositories/base.ts`, `packages/core/db/repositories/user/user-repository.ts`, `packages/core/db/repositories/agent-profile-repository.ts`
  - Pre-commit: `cd packages/core && bun test db/`

---

- [ ] 7. Extract generic updateField() to base class

  **What to do**:
  - Add a generic `update()` method to `CachedRepository<T>` in `base.ts`:
    ```typescript
    async update(
      id: string,
      mutator: (entity: T) => T | Promise<T>
    ): Promise<T | undefined> {
      const current = await this.findById(id)
      if (!current) return undefined
      const updated = await mutator(current)
      return this.save(updated)
    }
    ```
  - Audit each `OperatorRepository` update method — categorize:
    - **Pure findById→mutate→save** (eligible): `updateWeeklyStats`, `updateBankBalance`, `updateLoyaltyContribution`, `updatePlayerLiability`, `updateFiatStats`, `setEmergencyStop`, `updatePrestige`, `updatePriceLevel`, `setActive`, `updateBalance`, `resetWeeklyStats`
    - **Has side effects** (keep as-is): `issueCreditsFromBank` (has balance check), `findBySlug` (pointer cache)
  - Replace eligible methods with thin wrappers using `update()` or inline the logic
  - Audit `UserRepository` update methods — same categorization
  - Preserve all type safety — `mutator` receives and returns `T`

  **Must NOT do**:
  - Do NOT change methods with business logic guards (e.g., `issueCreditsFromBank` balance check)
  - Do NOT change methods with pointer/cache side effects (e.g., `findBySlug`, `findByUserId`)
  - Do NOT change `WalletRepository.updateBalance` — complex 5-branch switch logic

  **Recommended Agent Profile**:
  - **Category**: `deep`
    - Reason: Must audit each method for side effects before extracting
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential (Task 7)
  - **Blocks**: None
  - **Blocked By**: Task 4

  **References**:
  - `packages/core/db/repositories/base.ts` — add `update()` here
  - `packages/core/db/repositories/operator/operator-repository.ts` — 12+ methods to audit
  - `packages/core/db/repositories/user/user-repository.ts` — 7+ methods to audit
  - `packages/core/db/repositories/operator/operator-repository.test.ts` — existing tests
  - `packages/core/db/repositories/user/user-repository.test.ts` — existing tests

  **Acceptance Criteria**:
  - [ ] `update()` method exists on `CachedRepository`
  - [ ] OperatorRepository: eligible methods use base `update()` or are simplified
  - [ ] UserRepository: eligible methods use base `update()` or are simplified
  - [ ] Methods with side effects/business logic preserved unchanged
  - [ ] `cd packages/core && bun test db/repositories/operator/` — pass
  - [ ] `cd packages/core && bun test db/repositories/user/` — pass
  - [ ] `cd packages/core && bun test db/` — all pass

  **QA Scenarios**:

  ```
  Scenario: All repository tests pass after updateField extraction
    Tool: Bash
    Preconditions: None
    Steps:
      1. Run `cd packages/core && bun test db/repositories/operator/operator-repository.test.ts`
      2. Assert: all pass
      3. Run `cd packages/core && bun test db/repositories/user/user-repository.test.ts`
      4. Assert: all pass
      5. Run full suite: `cd packages/core && bun test db/`
      6. Assert: all pass
    Expected Result: Existing tests verify update behavior unchanged
    Failure Indicators: Any test failure
    Evidence: .sisyphus/evidence/task-07-update-tests.txt
  ```

  **Commit**: YES
  - Message: `[db] Add generic update() to CachedRepository, simplify Operator/User repos`
  - Files: `packages/core/db/repositories/base.ts`, `packages/core/db/repositories/operator/operator-repository.ts`, `packages/core/db/repositories/user/user-repository.ts`
  - Pre-commit: `cd packages/core && bun test db/`

---

- [ ] 8. Move provider response types out of tables/types.ts

  **What to do**:
  - Create `packages/core/db/types/providers.ts` with provider response types:
    - `NolimitBalances`, `NolimitRealityCheck`, `NolimitGame`, `NolimitSpinResponse`
    - `HacksawSpinResponse`, `HacksawAccountBalance`, `HacksawRound`, `HacksawEvent`, `HacksawC`, `HacksawAction`, `HacksawData`
    - `RedtigerSpinResponse`, `SpinResult`, `SpinTransactions`, `SpinUser`, `SpinBalance`, `BalanceDetail`, `SpinGame`, `WinDetails`, `InstantWin`, `VaultWin`
    - `RelaxGamingResponse`, `RelaxGeneration`, `RelaxStats`, `RelaxBigSymbol`, `RelaxCoordinate`
    - `NetGameResponse`
    - `GameProviderResponse` (union type)
  - Remove these types from `tables/types.ts` (~300 lines)
  - Re-export from `tables/types.ts` with `@deprecated` annotation for transition:
    ```typescript
    /** @deprecated Import from @cashflow/core/db/types/providers instead */
    export type { NolimitSpinResponse, ... } from "../types/providers"
    ```
  - Update `tables/index.ts` to re-export the new module

  **Must NOT do**:
  - Do NOT break existing imports — re-export from old location during transition
  - Do NOT change any type definitions — pure file move

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: File move with re-export for backward compatibility
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential (Task 8)
  - **Blocks**: None
  - **Blocked By**: None

  **References**:
  - `packages/core/db/tables/types.ts:186-476` — provider response types to extract
  - `packages/core/db/tables/index.ts` — barrel export to update
  - Search for imports: `grep` for `NolimitSpinResponse|HacksawSpinResponse|RedtigerSpinResponse|RelaxGamingResponse|NetGameResponse` across workspace

  **Acceptance Criteria**:
  - [ ] `packages/core/db/types/providers.ts` exists with all provider types
  - [ ] `tables/types.ts` re-exports from new location with @deprecated
  - [ ] `tables/types.ts` is ~200 lines shorter
  - [ ] All existing imports still work (backward compat)
  - [ ] `cd packages/core && bun run build` — exit 0
  - [ ] `bunx tsc --noEmit` — exit 0

  **QA Scenarios**:

  ```
  Scenario: Provider types resolve from both old and new locations
    Tool: Bash
    Preconditions: None
    Steps:
      1. Run `cd packages/core && bun run build`
      2. Assert: exit code 0
      3. Run `bunx tsc --noEmit`
      4. Assert: exit code 0, no missing type errors
    Expected Result: Types available from both old (deprecated) and new locations
    Failure Indicators: Any "cannot find type" errors
    Evidence: .sisyphus/evidence/task-08-typecheck.txt
  ```

  **Commit**: YES
  - Message: `[db] Extract provider response types to db/types/providers.ts`
  - Files: `packages/core/db/types/providers.ts` (new), `packages/core/db/tables/types.ts`, `packages/core/db/tables/index.ts`
  - Pre-commit: `bunx tsc --noEmit`

---

- [ ] 9. Defer db singleton initialization (lazy getter)

  **What to do**:
  - In `index.ts`, change:
    ```typescript
    export const db: Database = useDatabase();
    ```
    to a lazy getter:
    ```typescript
    let _db: Database | undefined;
    export const db: Database = new Proxy({} as Database, {
      get(_target, prop, receiver) {
        if (!_db) _db = useDatabase();
        return Reflect.get(_db, prop, receiver);
      },
    });
    ```
    Alternative (simpler): use `Object.defineProperty` like `HOUSE_ID`:
    ```typescript
    let _db: Database | undefined;
    Object.defineProperty(exports, "db", {
      get() {
        if (!_db) _db = useDatabase();
        return _db;
      },
    });
    export {};
    ```
  - The key behavior: importing `@cashflow/core/db` does NOT throw even if `createConnection()` hasn't been called. Only accessing `db.someMethod()` throws.
  - Match the existing `HOUSE_ID` lazy getter pattern for consistency

  **Must NOT do**:
  - Do NOT change error message when DB is not initialized
  - Do NOT break the module-level import that other packages rely on
  - Do NOT change `HOUSE_ID` getter — keep as-is

  **Recommended Agent Profile**:
  - **Category**: `deep`
    - Reason: Requires understanding module loading order, ESM/CJS interop, and Proxy semantics
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential (Task 9)
  - **Blocks**: None
  - **Blocked By**: None

  **References**:
  - `packages/core/db/index.ts:32-45` — current `HOUSE_ID` lazy getter pattern to follow
  - `packages/core/db/index.ts:47` — current eager `db` initialization to change
  - `packages/core/db/connection.ts:40-45` — `useDatabase()` error message

  **Acceptance Criteria**:
  - [ ] Importing `@cashflow/core/db` before `createConnection()` does NOT throw
  - [ ] Accessing `db.select()` before `createConnection()` throws "Database not initialized"
  - [ ] After `createConnection()`, `db` works exactly as before
  - [ ] `cd packages/core && bun run build` — exit 0
  - [ ] All 5 test files pass

  **QA Scenarios**:

  ```
  Scenario: Lazy db getter defers initialization
    Tool: Bash (bun REPL)
    Preconditions: No createConnection() called
    Steps:
      1. Run `bun -e "const { db } = require('./packages/core/db'); console.log('import ok')"`
      2. Assert: prints "import ok" without error
      3. Run `bun -e "const { db } = require('./packages/core/db'); db.select()"`
      4. Assert: throws "Database not initialized"
    Expected Result: Import succeeds, access fails gracefully
    Failure Indicators: Import throws, or access doesn't throw
    Evidence: .sisyphus/evidence/task-09-lazy-db.txt
  ```

  ```
  Scenario: Full test suite still passes
    Tool: Bash
    Preconditions: None
    Steps:
      1. Run `cd packages/core && bun test db/`
      2. Assert: all tests pass
      3. Run `cd packages/core && bun run build`
      4. Assert: exit 0
    Expected Result: All tests pass, build succeeds
    Evidence: .sisyphus/evidence/task-09-tests.txt
  ```

  **Commit**: YES
  - Message: `[db] Defer db singleton — lazy getter instead of eager useDatabase()`
  - Files: `packages/core/db/index.ts`
  - Pre-commit: `cd packages/core && bun test db/`

---

- [ ] 10. Migrate API callers and remove backward-compat wrappers

  **What to do**:
  - Migrate 13 files in `packages/api/` from legacy wrappers to `repositories.getXxx()`:
    | File | Current Import | New Import |
    |------|---------------|------------|
    | `modules/vip/lucky-reels.service.ts` | `getUserRepository()` | `repositories.getUser()` |
    | `modules/vip/bonus.routes.ts` | `getUserRepository()` | `repositories.getUser()` |
    | `modules/vip/vip.service.ts` | `getUserRepository()` | `repositories.getUser()` |
    | `modules/affiliates/affiliates.ts` | `getUserRepository()` | `repositories.getUser()` |
    | `modules/affiliates/affiliate.service.ts` | `getUserRepository()` | `repositories.getUser()` |
    | `modules/wallet/wallet.service.ts` | `getWalletRepository()` | `repositories.getWallet()` |
    | `modules/users/users.service.ts` | `getUserRepository()` | `repositories.getUser()` |
    | `modules/operators/operator.service.ts` | `getOperatorRepository()` | `repositories.getOperator()` |
    | `modules/gameSession/gameSession.service.ts` | `getGameSessionRepository()` | `repositories.getGameSession()` |
    | `modules/gameplay/bet-processing.service.ts` | `getWalletRepository()` | `repositories.getWallet()` |
    | `modules/gameplay/spin.handler.ts` | `getWalletRepository()` | `repositories.getWallet()` |
    | `modules/providers/skywind/skywind.handler.ts` | `getWalletRepository()` | `repositories.getWallet()` |
    | `modules/providers/kickass/kickass.handler.ts` | `getWalletRepository()` | `repositories.getWallet()` |
  - Also check for `getUserRepository`, `getWalletRepository` in any other files
  - Remove from `repositories/index.ts`:
    - `initRedis()`, `getRedis()`, `closeRedis()` (global Redis wrappers)
    - `initWalletRepository()`, `getWalletRepository()`
    - `initUserRepository()`, `getUserRepository()`
    - `initOperatorRepository()`, `getOperatorRepository()`
    - `initGameSessionRepository()`, `getGameSessionRepository()`
    - `initAgentProfileRepository()`, `getAgentProfileRepository()`
    - `linkRepositories()`
    - `globalRedis` variable
  - Keep: `RepositoryManager` class, `repositories` singleton, `CachedRepository` exports, `ShutdownManager` exports
  - Verify `initRedis` has no callers in API (confirmed: grep returned 0 matches)

  **Must NOT do**:
  - Do NOT change `repositories.init()` — it's the modern API for initialization
  - Do NOT change any repository method signatures
  - Do NOT change the `RepositoryManager` class itself

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
    - Reason: 13 files to update, need to verify each import resolves correctly
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential (Task 10)
  - **Blocks**: None
  - **Blocked By**: Tasks 4, 5, 6, 7

  **References**:
  - `packages/core/db/repositories/index.ts` — backward-compat wrappers to remove (lines 101-175)
  - 13 files in `packages/api/modules/` — callers to migrate (see table above)
  - `packages/core/db/repositories/index.ts:99` — `repositories` singleton (keep)

  **Acceptance Criteria**:
  - [ ] Grep for `getWalletRepository|getUserRepository|getOperatorRepository|getGameSessionRepository|getAgentRepository` returns 0 results
  - [ ] Grep for `initRedis|initWalletRepository|initUserRepository|initOperatorRepository|initGameSessionRepository|initAgentProfileRepository|linkRepositories` returns 0 results
  - [ ] `cd packages/core && bun run build` — exit 0
  - [ ] `cd packages/api && bun run build` — exit 0
  - [ ] `bunx tsc --noEmit` — exit 0
  - [ ] `cd packages/core && bun test db/` — all pass

  **QA Scenarios**:

  ```
  Scenario: All API imports resolve after migration
    Tool: Bash
    Preconditions: None
    Steps:
      1. Run `cd packages/api && bun run build`
      2. Assert: exit code 0, no import errors
      3. Run `bunx tsc --noEmit`
      4. Assert: exit code 0
    Expected Result: All imports resolve, no type errors
    Failure Indicators: "cannot find module" or "not exported" errors
    Evidence: .sisyphus/evidence/task-10-api-build.txt
  ```

  ```
  Scenario: Core tests still pass after wrapper removal
    Tool: Bash
    Preconditions: None
    Steps:
      1. Run `cd packages/core && bun test db/`
      2. Assert: all pass
      3. Run `cd packages/core && bun run build`
      4. Assert: exit 0
    Expected Result: All tests pass
    Evidence: .sisyphus/evidence/task-10-core-tests.txt
  ```

  **Commit**: YES
  - Message: `[db] Remove backward-compat wrappers — migrate API callers to repositories.getXxx()`
  - Files: 13 API files + `packages/core/db/repositories/index.ts`
  - Pre-commit: `bunx tsc --noEmit`

---

## Final Verification Wave (MANDATORY)

- [ ] F1. **Full Build Verification** — `unspecified-high`
      Run `cd packages/core && bun run build` and `cd packages/api && bun run build`. Verify both exit 0. Run `bunx tsc --noEmit` workspace-wide.
      Output: `Core [PASS/FAIL] | API [PASS/FAIL] | tsc [PASS/FAIL] | VERDICT`

- [ ] F2. **Full Test Suite** — `unspecified-high`
      Run `cd packages/core && bun test db/` — all 5 test files must pass: cache.test.ts, shutdown.test.ts, wallet-repository.test.ts, user-repository.test.ts, operator-repository.test.ts.
      Output: `Tests [N/N pass] | VERDICT`

- [ ] F3. **Dead Code Audit** — `unspecified-high`
      Grep for all removed symbols: `tryUseDatabase`, `linkRepositories`, `getXxxRepository()`, `initRedis`. All must return 0 results.
      Output: `Symbols [N/N removed] | VERDICT`

- [ ] F4. **Scope Fidelity** — `deep`
      Verify: only `packages/core/db/` and `packages/api/modules/` files were modified. No changes outside these directories (except .gitignore). Verify no behavioral changes by diffing each repo's method signatures.
      Output: `Files [N/N in scope] | Signatures [CHANGED/UNCHANGED] | VERDICT`

---

## Commit Strategy

- 1: `[db] Remove dead code and trivial wrappers` — provider_responses.ts, games.ts, repo files, `cd packages/core && bun test db/`
- 2: `[db] Remove stale schema.d.ts — types inferred from schema.ts` — schema.d.ts delete, .gitignore, `bunx tsc --noEmit`
- 3: `[db] Fix connection.d.ts missing createConnectionAsync declaration` — connection.d.ts, `bunx tsc --noEmit`
- 4: `[db] Remove tryUseDatabase — identical to useDatabase` — connection.ts, base.ts, 5 repo files, `cd packages/core && bun test db/`
- 5: `[db] Consolidate schema.ts double-import block` — schema.ts, `bunx tsc --noEmit`
- 6: `[db] Extract lock pattern to CachedRepository base class` — base.ts, user-repo, agent-profile-repo, `cd packages/core && bun test db/`
- 7: `[db] Add generic update() to CachedRepository, simplify Operator/User repos` — base.ts, operator-repo, user-repo, `cd packages/core && bun test db/`
- 8: `[db] Extract provider response types to db/types/providers.ts` — types/providers.ts new, types.ts, index.ts, `bunx tsc --noEmit`
- 9: `[db] Defer db singleton — lazy getter instead of eager useDatabase()` — index.ts, `cd packages/core && bun test db/`
- 10: `[db] Remove backward-compat wrappers — migrate API callers` — 13 api files + repositories/index.ts, `bunx tsc --noEmit`

---

## Success Criteria

### Verification Commands

```bash
cd packages/core && bun run build         # Expected: exit 0
cd packages/api && bun run build          # Expected: exit 0
bunx tsc --noEmit                         # Expected: exit 0
cd packages/core && bun test db/          # Expected: all pass
grep -r "tryUseDatabase\|linkRepositories\|getWalletRepository\|getUserRepository\|getOperatorRepository\|getGameSessionRepository\|getAgentProfileRepository\|initRedis\|initWalletRepository\|initUserRepository\|initOperatorRepository\|initGameSessionRepository\|initAgentProfileRepository" packages/ # Expected: 0 results
```

### Final Checklist

- [ ] ~10,700 lines removed (schema.d.ts)
- [ ] ~200 lines consolidated (lock pattern, updateField, schema.ts imports)
- [ ] tryUseDatabase eliminated
- [ ] Backward-compat wrappers removed
- [ ] 13 API callers migrated to modern API
- [ ] Provider types extracted
- [ ] db singleton deferred
- [ ] All tests pass
- [ ] All builds pass

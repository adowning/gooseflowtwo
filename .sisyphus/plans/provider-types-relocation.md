# Relocate Provider Response Types from core/db/types/ to api provider modules

## TL;DR

> **Quick Summary**: Move all provider response types (Hacksaw, Redtiger, Relax, Nolimit, NetGame) from `packages/core/db/types/providers.ts` into each provider's `schema.ts` (or existing types file) under `packages/api/modules/providers/`. Clean up all re-export chains in `core`.
>
> **Deliverables**:
> - Provider types distributed to 4 provider schema files + 1 existing types file
> - `providers.ts` updated as re-export hub (imports from local modules)
> - All consumer import paths updated (spin.handler, logging, hacksaw/schema, gameplay/utils)
> - `packages/core/db/types/providers.ts` deleted
> - core barrel re-exports + package.json export path removed
>
> **Estimated Effort**: Short
> **Parallel Execution**: NO - sequential (each step depends on previous)
> **Critical Path**: Task 1 → 2 → 3 → 4 → 5 → 6

---

## Context

### Original Request
Remove `@packages/core/db/types/` by moving provider types to `@packages/api/` — specifically into each provider's schema file under `packages/api/modules/providers/{provider}/schema.ts`.

### Key Discussion
- No circular dependency risk — `core` does not import from `api`. Moving types downstream is safe.
- User preference: distribute types directly into the files that import them (not a central file).
- `NetGameResponse` name collision: the core version (`{action, result?, sesId?, data?}`) conflicts with `netgame/netgame.types.ts`'s `NetGameResponse` (large union). Will rename core version to `NetGameSimpleResponse`.

### Research Findings
- `core/db/tables/types.ts` re-exports all provider types but none are used in InferSelectModel/InferInsertModel — purely pass-through.
- `nolimit/nolimit.types.ts` already has local duplicates of `NolimitBalances`, `NolimitRealityCheck`, `NolimitGame` (with `unknown[]` instead of `any[]`).
- `relax/schema.ts` already has local duplicates of `RelaxGeneration`, `RelaxStats` (with `unknown[]` instead of `RelaxCoordinate[]`).
- `api/index.ts` re-exports `* from "@cashflow/core"` — after cleanup, provider types will flow through `* from "./modules/providers"` instead.

---

## Work Objectives

### Core Objective
Delete `packages/core/db/types/providers.ts` and ensure all provider response types live in the correct provider module under `packages/api/modules/providers/`.

### Definition of Done
- [ ] `packages/core/db/types/providers.ts` is deleted
- [ ] `packages/core/db/types/` directory is deleted (if empty)
- [ ] `tsc --noEmit` passes in both `packages/core` and `packages/api`
- [ ] No import errors from the moved types
- [ ] No duplicate type definitions (nolimit/relax local copies cleaned up)

### Must NOT Have
- No circular dependency between core and api
- No types left in core that belong to provider response parsing
- No broken imports in any consumer file

---

## Verification Strategy

### Typecheck After Every Step
```bash
cd packages/core && bun run typecheck
cd packages/api && bun run typecheck
```

### QA Policy
After all tasks, run the full typecheck for both packages. Any import error = task failure.

---

## TODOs

---

- [ ] 1. Add Hacksaw types to `hacksaw/schema.ts`

  **What to do**:
  - Add the following types from `core/db/types/providers.ts` to `packages/api/modules/providers/hacksaw/schema.ts` (at the end of the file, before the `buildHacksawUrl` function):
    - `HacksawAccountBalance` (already imported on line 1 — convert to local definition)
    - `HacksawRound`
    - `HacksawEvent`
    - `HacksawC`
    - `HacksawAction`
    - `HacksawData`
    - `HacksawSpinResponse`
  - Remove `import type { HacksawAccountBalance, HacksawSpinResponse } from "@cashflow/core"` (line 1) since these will now be defined locally
  - Export all types

  **Must NOT do**:
  - Don't modify any other files in this task

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Copy-paste types, update one import line

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential
  - **Blocks**: Task 5 (providers.ts re-export)
  - **Blocked By**: None

  **Acceptance Criteria**:
  - [ ] 7 Hacksaw types defined in `hacksaw/schema.ts`
  - [ ] Line 1 import removed
  - [ ] All types exported

---

- [ ] 2. Add Redtiger types to `redtiger/schema.ts`

  **What to do**:
  - Add the following types from `core/db/types/providers.ts` to `packages/api/modules/providers/redtiger/schema.ts` (at the end):
    - `RedtigerSpinResponse`
    - `SpinResult`
    - `SpinTransactions`
    - `SpinUser`
    - `SpinBalance`
    - `BalanceDetail`
    - `SpinGame`
    - `WinDetails`
    - `InstantWin`
    - `VaultWin`
  - Export all types

  **Must NOT do**:
  - Don't modify any other files

  **Recommended Agent Profile**:
  - **Category**: `quick`

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential
  - **Blocks**: Task 5
  - **Blocked By**: None

  **Acceptance Criteria**:
  - [ ] 10 Redtiger types defined in `redtiger/schema.ts`
  - [ ] All types exported

---

- [ ] 3. Merge Relax types into `relax/schema.ts`

  **What to do**:
  - `packages/api/modules/providers/relax/schema.ts` already has local `RelaxGeneration` (line 46) and `RelaxStats` (line 81) with `unknown[]` for some fields
  - **Replace** the local `RelaxGeneration` with the version from `core/db/types/providers.ts` (which uses `RelaxCoordinate[]`, `RelaxBigSymbol[]` — more precise types)
  - **Replace** the local `RelaxStats` with the version from `core/db/types/providers.ts` (which uses a more detailed realityCheck shape)
  - **Add** the following new types:
    - `RelaxGamingResponse` (the commented-out block at lines 88-105 is essentially this — uncomment/replace)
    - `RelaxBigSymbol`
    - `RelaxWildTransformation`
    - `RelaxCoordinate`
  - Export all types

  **Must NOT do**:
  - Don't break existing usages of `RelaxGeneration`, `RelaxStats` in this file

  **Recommended Agent Profile**:
  - **Category**: `quick`

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential
  - **Blocks**: Task 5
  - **Blocked By**: None

  **Acceptance Criteria**:
  - [ ] 6 Relax types defined/replaced in `relax/schema.ts`
  - [ ] Old `RelaxGeneration` and `RelaxStats` replaced (not duplicated)
  - [ ] All types exported

---

- [ ] 4. Merge Nolimit types into `nolimit/nolimit.types.ts`

  **What to do**:
  - `packages/api/modules/providers/nolimit/nolimit.types.ts` already has `NolimitBalances`, `NolimitRealityCheck`, `NolimitGame` with `unknown[]` instead of `any[]`
  - **Keep** the existing local versions (they're better — `unknown[]` > `any[]`)
  - **Add** `NolimitSpinResponse` (from core) — note this uses `any[]` for `betWayWins`, `serverTestInfo`, etc. Use `unknown[]` to match the file's convention
  - Export `NolimitSpinResponse`
  - Also handle `NetGameResponse` (the simple one from core): rename to `NetGameBaseResponse` and add to `netgame/netgame.types.ts` (or a new `netgame/schema.ts`) since the name collides with the existing `NetGameResponse` union type

  **Must NOT do**:
  - Don't duplicate `NolimitBalances`, `NolimitRealityCheck`, `NolimitGame` — keep existing
  - Don't rename the existing `NetGameResponse` union in `netgame/types.ts`

  **Recommended Agent Profile**:
  - **Category**: `quick`

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential
  - **Blocks**: Task 5
  - **Blocked By**: None

  **Acceptance Criteria**:
  - [ ] `NolimitSpinResponse` added to `nolimit/nolimit.types.ts` (using `unknown[]`)
  - [ ] `NetGameBaseResponse` added to `netgame/netgame.types.ts`
  - [ ] No duplicates of existing nolimit types
  - [ ] All types exported

---

- [ ] 5. Update `providers.ts` to re-export from local provider modules

  **What to do**:
  - Rewrite `packages/api/modules/providers/providers.ts` to import each type from its provider module instead of `@cashflow/core/db`:
    - Hacksaw types from `./hacksaw/schema`
    - Redtiger types from `./redtiger/schema`
    - Relax types from `./relax/schema`
    - Nolimit types from `./nolimit/nolimit.types`
    - `NetGameBaseResponse` from `./netgame/netgame.types`
    - `GameProviderResponse` — update union to use `NetGameBaseResponse` instead of `NetGameResponse` (renamed)
  - Re-export all types

  **Must NOT do**:
  - Don't break the public API — same types still exported from this file
  - Don't import from `@cashflow/core/db` anymore

  **Recommended Agent Profile**:
  - **Category**: `quick`

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential
  - **Blocks**: Task 6
  - **Blocked By**: Tasks 1-4

  **Acceptance Criteria**:
  - [ ] All imports point to local provider modules
  - [ ] Zero imports from `@cashflow/core/db` or `@cashflow/core/db/types`
  - [ ] `GameProviderResponse` union uses `NetGameBaseResponse`
  - [ ] Same types exported as before

---

- [ ] 6. Update consumer import paths

  **What to do**:
  Update these files to import from the correct local provider modules:

  **`packages/api/modules/providers/hacksaw/schema.ts`** (Task 1 handles this — line 1 import removal)

  **`packages/api/modules/gameplay/spin.handler.ts`**:
  - Change imports of `HacksawSpinResponse`, `RedtigerSpinResponse`, `RelaxGamingResponse` from `@cashflow/core` to their provider schema files:
    ```typescript
    import type { HacksawSpinResponse } from "../providers/hacksaw/schema";
    import type { RedtigerSpinResponse } from "../providers/redtiger/schema";
    import type { RelaxGamingResponse } from "../providers/relax/schema";
    ```
  - Keep other `@cashflow/core` imports (db, eq, ErrorCodes, etc.)

  **`packages/api/utils/logging.ts`**:
  - Currently imports types from `"../"` (api barrel). These types are re-exported through `providers.ts` → should still work. **No change needed** if `providers.ts` re-exports are correct.

  **`packages/api/modules/gameplay/utils.ts`**:
  - Currently imports `HacksawEvent` from `"../../"` (api barrel). Same situation — still works through the chain. **No change needed**.

  **Must NOT do**:
  - Don't change non-provider imports (db, eq, repositories, etc.)
  - Don't break the barrel export chain

  **Recommended Agent Profile**:
  - **Category**: `quick`

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential
  - **Blocks**: Task 7
  - **Blocked By**: Task 5

  **Acceptance Criteria**:
  - [ ] `spin.handler.ts` imports provider types from local provider modules
  - [ ] `logging.ts` and `gameplay/utils.ts` still resolve types (via barrel)
  - [ ] No import errors

---

- [ ] 7. Clean up core — remove types/providers and all re-export chains

  **What to do**:
  - **Delete** `packages/core/db/types/providers.ts`
  - **Delete** `packages/core/db/types/` directory
  - **Edit** `packages/core/db/tables/index.ts`: remove line 3 (`export * from "../types/providers"`)
  - **Edit** `packages/core/db/tables/types.ts`: remove lines 171-200 (the provider type re-export block)
  - **Edit** `packages/core/package.json`: remove line 16 (`"./db/types/providers": "./db/types/providers.ts"`)

  **Must NOT do**:
  - Don't remove other exports from `tables/index.ts` or `tables/types.ts`
  - Don't modify `core/db/index.ts` or `core/index.ts` (they flow through via `./tables`)

  **Recommended Agent Profile**:
  - **Category**: `quick`

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential
  - **Blocks**: None (final step)
  - **Blocked By**: Task 6

  **Acceptance Criteria**:
  - [ ] `packages/core/db/types/` directory deleted
  - [ ] `tables/index.ts` no longer exports from `../types/providers`
  - [ ] `tables/types.ts` no longer re-exports provider types
  - [ ] `package.json` no longer has `./db/types/providers` export
  - [ ] `cd packages/core && bun run typecheck` passes
  - [ ] `cd packages/api && bun run typecheck` passes

---

## Final Verification

- [ ] `cd packages/core && bun run typecheck` — PASS
- [ ] `cd packages/api && bun run typecheck` — PASS
- [ ] `grep -r "types/providers" packages/` — zero results (except maybe docs)
- [ ] `grep -r "from.*core.*db/types" packages/` — zero results
- [ ] No duplicate provider type definitions (nolimit/relax cleaned up)

---

## Commit Strategy

- **Message**: `refactor(api): move provider response types from core to api provider modules`
- **Files**: all changed files
- **Pre-commit**: `cd packages/core && bun run typecheck && cd ../api && bun run typecheck`

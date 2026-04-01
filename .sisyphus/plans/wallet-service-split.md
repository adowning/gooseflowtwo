# Wallet Service Split — Modularization Plan

## TL;DR

> **Quick Summary**: Split the 1104-line monolithic `wallet.service.ts` into 6 domain-focused service files plus types and barrel exports, following the `vip/` module pattern. Remove dead code (unused imports + empty WebSocket handlers) first.

> **Deliverables**:
> - `wallet/types.ts` — Shared types (WithdrawalResult, DepositResult)
> - `wallet/wallet-core.service.ts` — Core wallet operations (4 methods)
> - `wallet/balance.service.ts` — Balance operations (8 methods)
> - `wallet/deposit.service.ts` — Deposit operations (3 methods)
> - `wallet/withdrawal.service.ts` — Withdrawal operations (2 methods)
> - `wallet/wallet-queries.service.ts` — Read operations (8 methods)
> - `wallet/wallet.service.ts` — Thin facade composing all services
> - `wallet/index.ts` — Barrel export (preserves existing imports)

> **Estimated Effort**: Medium (6-8 hours)
> **Parallel Execution**: YES — 4 waves
> **Critical Path**: Cleanup → Types → Core + Queries (parallel) → Balance → Deposit → Withdrawal → Facade

---

## Context

### Original Request
Split `packages/api/modules/wallet/wallet.service.ts` (1104 lines) into multiple smaller files for better maintainability.

### Interview Summary
**Key Discussions**:
- Dead code removal: User confirmed removal of unused WebSocket handlers and unused imports
- Balance organization: Keep all 8 balance methods in single `balance.service.ts`
- Naming: Use `wallet-` prefix on all files for explicit naming (wallet-core.service.ts, etc.)

**Research Findings**:
- **Internal Dependency Map**: `getWalletByUserId()` and `updateBalance()` are the most-called internal methods (hub methods)
- **Dead Code**: 3 unused imports (lines 33-35), empty WS handlers (lines 62-70)
- **Circular Dependency Risk**: LOW — wallet imports are one-way (unused imports can be removed)
- **Codebase Pattern**: `vip/` module successfully uses multi-service + barrel export pattern

### Metis Review
**Identified Gaps** (addressed):
- Dead code cleanup should be separate commit before splitting
- Private method `clearWagerAndUnlockBonus` must stay co-located with `updateBalance`
- All 7 consumer files import `walletService` singleton — barrel must preserve this
- Each commit must be independently typecheck-safe

---

## Work Objectives

### Core Objective
Decompose the 1104-line `wallet.service.ts` monolith into 6 domain-focused service files while preserving all existing behavior and external API contracts.

### Concrete Deliverables
- `wallet/types.ts` — Types extracted
- `wallet/wallet-core.service.ts` — Core ops (getOrCreateWallet, getWalletByUserId, hasSufficientFunds, canWithdraw)
- `wallet/balance.service.ts` — Balance ops (creditBalance, debitBalance, updateBalance, clearWagerAndUnlockBonus, processBatch, getBalance, switchOperator, creditJackpotWin)
- `wallet/deposit.service.ts` — Deposit ops (initiateDeposit, processDepositAndGrantBonus, confirmCashAppDeposit)
- `wallet/withdrawal.service.ts` — Withdrawal ops (requestWithdrawal, approveWithdrawal)
- `wallet/wallet-queries.service.ts` — Read ops (getActiveProducts, getTransactionHistory, listDeposits, listWithdrawals, cancelPendingDeposit, cancelPendingWithdrawal, getOperator, getDepositMethods)
- `wallet/wallet.service.ts` — Facade composing services, exposing unified API
- `wallet/index.ts` — Barrel export preserving `walletService` singleton

### Definition of Done
- [ ] All new files created with zero TypeScript errors (`bun run typecheck`)
- [ ] All existing imports continue to work (`grep` for walletService shows 38 matches)
- [ ] No circular dependencies (`bun run build` succeeds)
- [ ] Dead code removed (unused imports + empty WS handlers)
- [ ] All 38 usages across 10 files continue to function

### Must Have
- Remove 3 unused imports (gameSessionService, luckyReelsService, vipService)
- Remove dead WebSocket handler methods (open, message, close, private ws field)
- Preserve `walletService` singleton export name
- Keep `clearWagerAndUnlockBonus` private method co-located with `updateBalance`
- Each split file exports its own class instance

### Must NOT Have (Guardrails)
- DO NOT change any method signatures or behavior
- DO NOT create circular dependencies between split files
- DO NOT break existing imports (7 consumer files must continue to work)
- DO NOT extract `clearWagerAndUnlockBonus` to separate file
- DO NOT modify `wallet.routes.ts` during this refactor
- DO NOT use dynamic imports except for existing patterns

---

## Verification Strategy

> **ZERO HUMAN INTERVENTION** — ALL verification is agent-executed. No exceptions.

### Test Decision
- **Infrastructure exists**: YES (bun:test in package.json)
- **Automated tests**: NO — No existing wallet service tests to preserve
- **Framework**: bun:test
- **Agent-Executed QA**: ALWAYS (mandatory)

### QA Policy
Every task MUST include agent-executed QA scenarios. Evidence saved to `.sisyphus/evidence/task-{N}-{scenario-slug}.{ext}`.
- **TypeScript**: Use `bun run typecheck` — Must pass with zero errors
- **Linting**: Use `bun run lint` — Must pass with zero warnings
- **Import Verification**: Use `grep` — Verify all imports still resolve
- **Circular Dep Check**: Use `bun run build` — Must succeed

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Start Immediately — cleanup + foundation):
├── Task 1: Remove dead code and unused imports [quick]
└── Task 2: Extract types to types.ts [quick]

Wave 2 (After Wave 1 — core modules, MAX PARALLEL):
├── Task 3: Extract wallet-core.service.ts [quick]
├── Task 4: Extract wallet-queries.service.ts [quick]
└── Task 5: Extract balance.service.ts [unspecified-high]

Wave 3 (After Wave 2 — domain modules):
├── Task 6: Extract deposit.service.ts [unspecified-high]
└── Task 7: Extract withdrawal.service.ts [quick]

Wave 4 (After Wave 3 — integration):
└── Task 8: Create facade and update barrel exports [quick]

Wave FINAL (After ALL tasks — verification):
├── Task F1: Typecheck all files [quick]
├── Task F2: Verify imports and usages [quick]
├── Task F3: Build verification [quick]
└── Task F4: Lint verification [quick]
```

### Dependency Matrix
- **1-2**: — — 3-7, 1
- **3**: 1, 2 — 5, 6, 7, 1
- **4**: 1, 2 — 8, 1
- **5**: 1, 2, 3 — 6, 8, 2
- **6**: 1, 2, 5 — 8, 2
- **7**: 1, 2, 3 — 8, 2
- **8**: 3-7 — F1-F4, 3

### Agent Dispatch Summary
- **1**: **2** — T1 → `quick`, T2 → `quick`
- **2**: **3** — T3 → `quick`, T4 → `quick`, T5 → `unspecified-high`
- **3**: **2** — T6 → `unspecified-high`, T7 → `quick`
- **4**: **1** — T8 → `quick`
- **FINAL**: **4** — F1-F4 → `quick`

---

## TODOs

- [x] 1. **Remove dead code and unused imports**

**What to do**:
- Remove 3 unused imports (lines 33-35): `gameSessionService`, `luckyReelsService`, `vipService`
- Remove unused `ServerWebSocket` import (line 30) if no longer needed
- Remove dead WebSocket handler methods (lines 62-70): `open`, `message`, `close`, `private ws` field
- This is a standalone cleanup — no cross-file dependencies

**Must NOT do**:
- DO NOT modify any other methods or imports
- DO NOT change method signatures

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Single-file cleanup, straightforward deletion
- **Skills**: []
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES (with Task 2)
- **Parallel Group**: Wave 1 (with Task 2)
- **Blocks**: Nothing (foundation work)
- **Blocked By**: None (can start immediately)

**References**:
- `packages/api/modules/wallet/wallet.service.ts:30-35` — Imports to remove
- `packages/api/modules/wallet/wallet.service.ts:62-70` — Dead WS handlers

**Acceptance Criteria**:
- [ ] Lines 30-35 no longer contain unused imports
- [ ] Lines 62-70 no longer contain dead WS methods
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Dead code removal verification
Tool: Bash
Preconditions: File edited
Steps:
1. grep -n "gameSessionService\|luckyReelsService\|vipService" packages/api/modules/wallet/wallet.service.ts
2. Assert: grep returns exit code 1 (no matches)
3. grep -n "open\|message\|close" packages/api/modules/wallet/wallet.service.ts | grep -v "// "
4. Assert: Only comment references remain (not method definitions)
5. bun run typecheck
Expected Result: Zero matches for unused imports, typecheck passes
Evidence: .sisyphus/evidence/task-1-dead-code-removal.txt
```

**Commit**: YES (1)
- Message: `chore(wallet): remove unused imports and dead WS handlers`
- Files: `packages/api/modules/wallet/wallet.service.ts`
- Pre-commit: `bun run typecheck`

---

- [x] 2. **Extract types to types.ts**

**What to do**:
- Create `packages/api/modules/wallet/types.ts`
- Extract `WithdrawalResult` interface (lines 41-46)
- Extract `DepositResult` interface (lines 48-56)
- Add JSDoc comments for each interface
- Follow pattern from `packages/api/modules/providers/shared/types.ts`

**Must NOT do**:
- DO NOT modify interfaces during extraction (preserve exact structure)
- DO NOT add new types not in the original file

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Simple file creation with type extraction
- **Skills**: [`typescript-expert`]
- `typescript-expert`: Ensure interface exports are correct
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES (with Task 1)
- **Parallel Group**: Wave 1 (with Task 1)
- **Blocks**: Tasks 3-7 (depend on types import)
- **Blocked By**: None (can start immediately)

**References**:
- `packages/api/modules/wallet/wallet.service.ts:41-56` — Types to extract
- `packages/api/modules/providers/shared/types.ts` — Pattern for type file

**Acceptance Criteria**:
- [ ] `packages/api/modules/wallet/types.ts` created
- [ ] `WithdrawalResult` and `DepositResult` interfaces exported
- [ ] `lsp_diagnostics` shows zero errors

**QA Scenarios**:
```
Scenario: Types file creation
Tool: Bash
Preconditions: File created
Steps:
1. ls -la packages/api/modules/wallet/types.ts
2. Assert: File exists
3. grep "export interface" packages/api/modules/wallet/types.ts
4. Assert: Two interfaces found
Expected Result: File exists with 2 exported interfaces
Evidence: .sisyphus/evidence/task-2-types-extraction.txt
```

**Commit**: YES (2)
- Message: `refactor(wallet): extract types to types.ts`
- Files: `packages/api/modules/wallet/types.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 3. **Extract wallet-core.service.ts**

**What to do**:
- Create `packages/api/modules/wallet/wallet-core.service.ts`
- Copy `getOrCreateWallet` method (lines 66-102)
- Copy `getWalletByUserId` method (lines 107-114)
- Copy `hasSufficientFunds` method (lines 119-125)
- Copy `canWithdraw` method (lines 130-144)
- Export as `WalletCoreService` class with singleton `walletCoreService`
- Import types from `./types.ts`
- Maintain all existing imports from `@cashflow/core`
- **CRITICAL: After creating new file, DELETE the extracted methods from wallet.service.ts (lines 66-144)**
- **CRITICAL: Also DELETE the duplicate type definitions from wallet.service.ts (lines 39-54) since they're now in types.ts**

**Must NOT do**:
- DO NOT change method signatures or logic
- DO NOT break the `repositories.wallet` usage pattern

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Straightforward extraction of standalone methods
- **Skills**: []
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES (with Tasks 4, 5)
- **Parallel Group**: Wave 2 (with Tasks 4, 5)
- **Blocks**: Tasks 5, 6, 7 (depend on core methods)
- **Blocked By**: Tasks 1, 2

**References**:
- `packages/api/modules/wallet/wallet.service.ts:77-155` — Core methods
- `packages/api/modules/vip/vip.service.ts` — Pattern for service class + singleton

**Acceptance Criteria**:
- [ ] `packages/api/modules/wallet/wallet-core.service.ts` created
- [ ] All 4 core methods present with exact signatures
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Core service extraction
Tool: Bash
Preconditions: File created
Steps:
1. grep "getOrCreateWallet\|getWalletByUserId\|hasSufficientFunds\|canWithdraw" packages/api/modules/wallet/wallet-core.service.ts
2. Assert: All 4 method names found
3. bun run typecheck
Expected Result: All methods present, typecheck passes
Evidence: .sisyphus/evidence/task-3-core-service.txt
```

**Commit**: YES (3)
- Message: `refactor(wallet): extract wallet-core.service.ts`
- Files: `packages/api/modules/wallet/wallet-core.service.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 4. **Extract wallet-queries.service.ts**

**What to do**:
- Create `packages/api/modules/wallet/wallet-queries.service.ts`
- Extract `getActiveProducts` method (lines 914-922)
- Extract `getTransactionHistory` method (lines 928-944)
- Extract `listDeposits` method (lines 950-972)
- Extract `listWithdrawals` method (lines 978-1003)
- Extract `cancelPendingDeposit` method (lines 1009-1019)
- Extract `cancelPendingWithdrawal` method (lines 1025-1038)
- Extract `getOperator` method (lines 1044-1093)
- Extract `getDepositMethods` method (lines 1099-1101)
- Export as `WalletQueriesService` class with singleton `walletQueriesService`

**Must NOT do**:
- DO NOT change any query logic or SQL
- DO NOT modify pagination parameters

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Extraction of standalone query methods
- **Skills**: []
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES (with Tasks 3, 5)
- **Parallel Group**: Wave 2 (with Tasks 3, 5)
- **Blocks**: Task 8 (barrel export)
- **Blocked By**: Tasks 1, 2

**References**:
- `packages/api/modules/wallet/wallet.service.ts:914-1101` — Query methods
- `packages/api/modules/vip/vip.service.ts` — Singleton pattern

**Acceptance Criteria**:
- [ ] `packages/api/modules/wallet/wallet-queries.service.ts` created
- [ ] All 8 query methods present
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Queries service extraction
Tool: Bash
Preconditions: File created
Steps:
1. grep -c "async.*(" packages/api/modules/wallet/wallet-queries.service.ts
2. Assert: Count equals 8 (8 methods)
3. bun run typecheck
Expected Result: 8 methods present, typecheck passes
Evidence: .sisyphus/evidence/task-4-queries-service.txt
```

**Commit**: YES (4)
- Message: `refactor(wallet): extract wallet-queries.service.ts`
- Files: `packages/api/modules/wallet/wallet-queries.service.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 5. **Extract balance.service.ts**

**What to do**:
- Create `packages/api/modules/wallet/balance.service.ts`
- Extract `creditBalance` method (lines 634-651)
- Extract `debitBalance` method (lines 656-686)
- Extract `updateBalance` method (lines 767-837)
- Extract `clearWagerAndUnlockBonus` private method (lines 842-858)
- Extract `processBatch` method (lines 863-894)
- Extract `getBalance` method (lines 899-903)
- Extract `switchOperator` method (lines 691-728)
- Extract `creditJackpotWin` method (lines 733-762)
- Export as `BalanceService` class with singleton `balanceService`
- Import `walletCoreService` from `./wallet-core.service.ts` for `getWalletByUserId` dependency
- Use dependency injection or direct import for cross-service calls

**Must NOT do**:
- DO NOT separate `clearWagerAndUnlockBonus` from `updateBalance`
- DO NOT change private method visibility

**Recommended Agent Profile**:
- **Category**: `unspecified-high`
- Reason: Complex extraction with cross-service dependencies
- **Skills**: [`typescript-expert`]
- `typescript-expert`: Handle dependency injection correctly
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES (with Tasks 3, 4)
- **Parallel Group**: Wave 2 (with Tasks 3, 4)
- **Blocks**: Task 6 (deposit depends on updateBalance)
- **Blocked By**: Tasks 1, 2, 3

**References**:
- `packages/api/modules/wallet/wallet.service.ts:634-903` — Balance methods
- `packages/api/modules/gameplay/bet-processing.service.ts` — Pattern for cross-service imports

**Acceptance Criteria**:
- [ ] `packages/api/modules/wallet/balance.service.ts` created
- [ ] All 8 balance methods present (including private `clearWagerAndUnlockBonus`)
- [ ] `bun run typecheck` passes
- [ ] No circular dependency warnings

**QA Scenarios**:
```
Scenario: Balance service extraction
Tool: Bash
Preconditions: File created
Steps:
1. grep -c "async.*(" packages/api/modules/wallet/balance.service.ts
2. Assert: Count equals 8 (7 public + 1 private)
3. grep "private.*clearWagerAndUnlockBonus" packages/api/modules/wallet/balance.service.ts
4. Assert: Private method found
5. bun run typecheck
Expected Result: 8 methods present, private method co-located, typecheck passes
Evidence: .sisyphus/evidence/task-5-balance-service.txt
```

**Commit**: YES (5)
- Message: `refactor(wallet): extract balance.service.ts`
- Files: `packages/api/modules/wallet/balance.service.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 6. **Extract deposit.service.ts**

**What to do**:
- Create `packages/api/modules/wallet/deposit.service.ts`
- Extract `initiateDeposit` method (lines 160-258)
- Extract `processDepositAndGrantBonus` method (lines 263-442)
- Extract `confirmCashAppDeposit` method (lines 447-470)
- Export as `DepositService` class with singleton `depositService`
- Import `balanceService` from `./balance.service.ts` for `updateBalance` dependency
- Import `walletCoreService` from `./wallet-core.service.ts` for `getWalletByUserId` dependency
- Import types from `./types.ts`

**Must NOT do**:
- DO NOT change deposit processing logic
- DO NOT remove email sending in dev mode

**Recommended Agent Profile**:
- **Category**: `unspecified-high`
- Reason: Complex extraction with multiple dependencies
- **Skills**: []
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: NO
- **Parallel Group**: Wave 3 (with Task 7, sequential)
- **Blocks**: Task 8
- **Blocked By**: Tasks 1, 2, 5

**References**:
- `packages/api/modules/wallet/wallet.service.ts:160-470` — Deposit methods
- `packages/api/modules/wallet/wallet.service.ts:225-246` — Email sending pattern

**Acceptance Criteria**:
- [ ] `packages/api/modules/wallet/deposit.service.ts` created
- [ ] All 3 deposit methods present
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Deposit service extraction
Tool: Bash
Preconditions: File created
Steps:
1. grep "initiateDeposit\|processDepositAndGrantBonus\|confirmCashAppDeposit" packages/api/modules/wallet/deposit.service.ts
2. Assert: All 3 method names found
3. bun run typecheck
Expected Result: All methods present, typecheck passes
Evidence: .sisyphus/evidence/task-6-deposit-service.txt
```

**Commit**: YES (6)
- Message: `refactor(wallet): extract deposit.service.ts`
- Files: `packages/api/modules/wallet/deposit.service.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 7. **Extract withdrawal.service.ts**

**What to do**:
- Create `packages/api/modules/wallet/withdrawal.service.ts`
- Extract `requestWithdrawal` method (lines 476-516)
- Extract `approveWithdrawal` method (lines 522-629)
- Export as `WithdrawalService` class with singleton `withdrawalService`
- Import `walletCoreService` from `./wallet-core.service.ts` for `canWithdraw` and `getWalletByUserId` dependencies
- Import `balanceService` from `./balance.service.ts` for `updateBalance` dependency
- Import types from `./types.ts`

**Must NOT do**:
- DO NOT change withdrawal approval flow
- DO NOT modify admin permission checks

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Straightforward extraction with clear dependencies
- **Skills**: []
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES (with Task 6)
- **Parallel Group**: Wave 3 (with Task 6)
- **Blocks**: Task 8
- **Blocked By**: Tasks 1, 2, 3

**References**:
- `packages/api/modules/wallet/wallet.service.ts:476-629` — Withdrawal methods
- `packages/api/modules/operators/cashier.routes.ts:14` — Usage pattern

**Acceptance Criteria**:
- [ ] `packages/api/modules/wallet/withdrawal.service.ts` created
- [ ] Both withdrawal methods present
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Withdrawal service extraction
Tool: Bash
Preconditions: File created
Steps:
1. grep "requestWithdrawal\|approveWithdrawal" packages/api/modules/wallet/withdrawal.service.ts
2. Assert: Both method names found
3. bun run typecheck
Expected Result: Both methods present, typecheck passes
Evidence: .sisyphus/evidence/task-7-withdrawal-service.txt
```

**Commit**: YES (7)
- Message: `refactor(wallet): extract withdrawal.service.ts`
- Files: `packages/api/modules/wallet/withdrawal.service.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 8. **Create facade and update barrel exports**

**What to do**:
- Update `packages/api/modules/wallet/wallet.service.ts` to thin facade
- Facade should compose and delegate to all split services
- Export unified `walletService` object with all methods
- Update `packages/api/modules/wallet/index.ts` barrel to export from new locations
- Ensure `walletService` singleton is the primary export
- All 38 existing usages must continue to work

**Must NOT do**:
- DO NOT break existing imports (`import { walletService } from '../wallet'`)
- DO NOT change method names or signatures
- DO NOT create circular exports

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Export organization and facade creation
- **Skills**: [`typescript-expert`]
- `typescript-expert`: Ensure proper barrel export structure
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: NO
- **Parallel Group**: Wave 4
- **Blocks**: Final verification
- **Blocked By**: Tasks 3-7

**References**:
- `packages/api/modules/wallet/index.ts` — Existing barrel
- `packages/api/modules/vip/index.ts` — Pattern for multi-service barrel

**Acceptance Criteria**:
- [ ] `wallet.service.ts` is thin facade or re-exports
- [ ] `index.ts` exports `walletService` singleton
- [ ] `grep -r "walletService" packages/api | wc -l` equals 38 (unchanged)
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Facade and barrel verification
Tool: Bash
Preconditions: Facade created
Steps:
1. grep "export.*walletService" packages/api/modules/wallet/index.ts
2. Assert: walletService export found
3. grep -r "from.*wallet" packages/api | grep -v node_modules | wc -l
4. Assert: Import count matches original (38 usages)
5. bun run typecheck
Expected Result: Barrel exports walletService, all imports work, typecheck passes
Evidence: .sisyphus/evidence/task-8-facade-barrel.txt
```

**Commit**: YES (8)
- Message: `refactor(wallet): create facade and update barrel exports`
- Files: `packages/api/modules/wallet/wallet.service.ts`, `packages/api/modules/wallet/index.ts`
- Pre-commit: `bun run typecheck`

---

## Final Verification Wave

> 4 review agents run in PARALLEL. ALL must APPROVE. Present consolidated results to user and get explicit "okay" before completing.

- [ ] F1. **Typecheck all files** — `quick`
Run `bun run typecheck` across entire monorepo. Verify zero TypeScript errors. Check that all new files compile without issues.
Output: `Typecheck [PASS/FAIL] | Errors [N] | VERDICT: APPROVE/REJECT`

- [ ] F2. **Verify imports and usages** — `quick`
Run `grep -r "walletService" packages/api` to verify all 38 usages still work. Check that no import paths broke during refactor. Verify barrel export resolves correctly.
Output: `Imports [N/N] | Broken [N] | VERDICT: APPROVE/REJECT`

- [ ] F3. **Build verification** — `quick`
Run `bun run build` to verify no circular dependency warnings and successful compilation. Check that Turborepo can build the API package.
Output: `Build [PASS/FAIL] | Circular Deps [N] | VERDICT: APPROVE/REJECT`

- [ ] F4. **Lint verification** — `quick`
Run `bun run lint` to verify zero new linting warnings. Check that Biome doesn't flag any issues with the new files.
Output: `Lint [PASS/FAIL] | Warnings [N] | VERDICT: APPROVE/REJECT`

---

## Commit Strategy

- **1**: `chore(wallet): remove unused imports and dead WS handlers` — wallet.service.ts
- **2**: `refactor(wallet): extract types to types.ts` — types.ts
- **3**: `refactor(wallet): extract wallet-core.service.ts` — wallet-core.service.ts
- **4**: `refactor(wallet): extract wallet-queries.service.ts` — wallet-queries.service.ts
- **5**: `refactor(wallet): extract balance.service.ts` — balance.service.ts
- **6**: `refactor(wallet): extract deposit.service.ts` — deposit.service.ts
- **7**: `refactor(wallet): extract withdrawal.service.ts` — withdrawal.service.ts
- **8**: `refactor(wallet): create facade and update barrel exports` — wallet.service.ts, index.ts

---

## Success Criteria

### Verification Commands
```bash
bun run typecheck  # Expected: exit 0, zero errors
bun run lint       # Expected: exit 0, zero warnings
bun run build      # Expected: successful build
grep -r "walletService" packages/api | wc -l  # Expected: 38
```

### Final Checklist
- [ ] All "Must Have" present (6 service files + types + barrel)
- [ ] All "Must NOT Have" absent (no signature changes, no broken imports)
- [ ] All typecheck passes
- [ ] All lint passes
- [ ] All 38 usages continue to work
- [ ] Dead code removed
- [ ] Private methods properly scoped

---

## After Plan Completion

Plan saved to: `.sisyphus/plans/wallet-service-split.md`

To begin execution, run:
```
/start-work wallet-service-split
```

This will:
1. Register the plan as your active boulder
2. Track progress across sessions
3. Enable automatic continuation if interrupted

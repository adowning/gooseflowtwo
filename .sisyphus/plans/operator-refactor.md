# Operator Service Refactor — Domain-Based Extraction

## TL;DR
> **Quick Summary**: Extract `operator.service.ts` (1134 lines) into a thin facade + 2 domain services (core + reports). Preserve exact public API for backward compatibility.

> **Deliverables**:
> - `operator.service.ts` — Facade (~50 lines, delegates to specialized services)
> - `operator-core.ts` — Core operations: entity lookups, products, batch processing (~260 lines)
> - `operator-reports.ts` — All reports: financial summary, dashboard overview, activity queries + helpers (~910 lines)

> **Estimated Effort**: Medium
> **Parallel Execution**: YES — 2 files can be created in parallel
> **Critical Path**: Task 1 → Task 2 → Task 3 → Verification

---

## Context

### Original Request
User wants to break up `packages/api/modules/operators/operator.service.ts` (1134 lines) into smaller files, following the pattern used in `packages/api/modules/wallet/`. Constraint: main service + max 4 additional files (5 total).

### Interview Summary
**Key Discussions**:
- Wallet module uses facade pattern: `wallet.service.ts` (179 lines) delegates to specialized services
- Operator service has 10 public methods consumed by: operators.routes.ts (11 endpoints), cashier.routes.ts (1 endpoint), logging.ts (hot path)
- User prefers domain-based split: Core (entity ops + batch) + Reports (all queries including dashboard)
- `products` will eventually be a field in operator (not a separate table) — so upsertProduct goes in core
- `getOverview()` (534 lines) goes in reports with other dashboard/query methods

**Research Findings**:
- Wallet pattern: `private constructor()` + `static getInstance()` + named singleton export
- Wallet barrel (`index.ts`) exports only `walletRouter` + `walletService` — NOT specialized services
- Domain clusters identified:
  - **Core**: getOperator, getOperatorInfo, upsertProduct, processBatchOutcome (~260 lines)
  - **Reports**: getFinancialSummary, getOverview, getWithdrawals, getDeposits, getBiggestWins, getLuckiestWins + helpers (~910 lines)

### Metis Review
**Identified Gaps** (addressed):
- **Helper placement**: `resolveOperatorIds()` and `getAvatarUrl()` will live in `operator-reports.ts` since they're used by report methods
- **Naming convention**: Files will use `-` separator (e.g., `operator-core.ts`) matching wallet's `wallet-core.ts` pattern
- **getOverview**: Goes in reports file (not separate dashboard file) — all query/report methods together
- **Singleton pattern**: Match wallet's `getInstance()` pattern for consistency

---

## Work Objectives

### Core Objective
Refactor `operator.service.ts` from monolith (1134 lines) to facade pattern with 2 domain services, maintaining exact public API for backward compatibility.

### Concrete Deliverables
- 3 files in `packages/api/modules/operators/`:
  - `operator.service.ts` — Thin facade (~50 lines)
  - `operator-core.ts` — Entity operations, products, batch processing (~260 lines)
  - `operator-reports.ts` — All reports + dashboard + helpers (~910 lines)

### Definition of Done
- [ ] TypeScript compiles across all 6 packages: `bun run typecheck`
- [ ] `operator.service.ts` is under 60 lines
- [ ] All domain services compile without errors
- [ ] `operatorService` export unchanged from consumer perspective
- [ ] No new external dependencies introduced
- [ ] No behavior changes — pure extraction

### Must Have
- Facade pattern matching wallet module
- Exact same public API on `operatorService` (10 methods)
- `index.ts` barrel re-exports only `operatorService` (no specialized services)
- Singleton pattern: `private constructor()` + `static getInstance()`
- Domain separation: Core (writes + entity ops) vs Reports (reads + queries)

### Must NOT Have (Guardrails)
- No method signature changes
- No behavior changes (same DB queries, same logic)
- No decomposition of `getOverview()` — defer to follow-up
- No changes to `operators.routes.ts`, `cashier.routes.ts`, or `daily-login-config.ts`
- No new external dependencies
- No specialized services exported from barrel

---

## Verification Strategy

> **ZERO HUMAN INTERVENTION** — ALL verification is agent-executed. No exceptions.

### Test Decision
- **Infrastructure exists**: YES (bun test)
- **Automated tests**: NO — Pure refactoring, existing tests should pass
- **Framework**: bun test
- **Agent-Executed QA**: YES — TypeScript compilation + line count verification

### QA Policy
Every task MUST include agent-executed QA scenarios. Evidence saved to `.sisyphus/evidence/task-{N}-{scenario-slug}.{ext}`.
- **Backend**: Use Bash (bun typecheck) — Compile, verify no type errors
- **Line counts**: Use Bash (wc -l) — Verify file size constraints

---

## Execution Strategy

### Parallel Execution Waves
> Maximize throughput — core and reports can be created in parallel.

```
Wave 1 (Foundation — create specialized service shells):
├── Task 1: Create operator-core.ts shell [quick]
└── Task 2: Create operator-reports.ts shell [quick]

Wave 2 (Extraction — move methods to domain services):
├── Task 3: Extract core methods → operator-core.ts [quick]
└── Task 4: Extract report methods → operator-reports.ts [unspecified-high]

Wave 3 (Facade — update operator.service.ts to delegate):
└── Task 5: Update operator.service.ts to thin facade [quick]

Wave FINAL (Verification):
├── Task F1: TypeScript compilation check [quick]
├── Task F2: Line count verification [quick]
├── Task F3: Export verification [quick]
└── Task F4: Consumer import verification [quick]
```

### Dependency Matrix
- **1-2**: No dependencies — can run in parallel
- **3**: Depends on 1
- **4**: Depends on 2
- **5**: Depends on 3, 4
- **F1-F4**: Depends on 5

### Agent Dispatch Summary
- **Wave 1**: All `quick` — 2 parallel tasks
- **Wave 2**: 1 `quick` + 1 `unspecified-high` (reports extraction is large)
- **Wave 3**: 1 `quick` — facade update
- **FINAL**: 4 `quick` — verification tasks

---

## TODOs

- [x] 1. Create `operator-core.ts` shell

**What to do**:
- Create new file with singleton class pattern (private constructor + getInstance)
- Add placeholder for methods: `getOperator`, `getOperatorInfo`, `upsertProduct`, `processBatchOutcome`
- Import necessary types from `@cashflow/core`
- Export named singleton: `export const operatorCoreService = OperatorCoreService.getInstance()`

**Must NOT do**:
- Do NOT add any method implementations yet (shell only)
- Do NOT modify operator.service.ts yet

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Simple file creation with boilerplate pattern
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1 (with Task 2)
- **Blocks**: Task 3
- **Blocked By**: None

**References**:
- `packages/api/modules/wallet/wallet-core.ts` — Singleton pattern to follow
- `packages/api/modules/operators/operator.service.ts:34-327` — Core methods to extract later

**Acceptance Criteria**:
- [ ] File created at `packages/api/modules/operators/operator-core.ts`
- [ ] Class uses singleton pattern: `private constructor()` + `static getInstance()`
- [ ] Named export: `operatorCoreService`
- [ ] TypeScript compiles: `bun run typecheck`

**QA Scenarios**:
```
Scenario: Shell compiles without errors
Tool: Bash
Steps:
  1. Run `bun run typecheck` from repo root
Expected Result: Zero TypeScript errors
Evidence: .sisyphus/evidence/task-01-shell-compiles.txt
```

**Commit**: NO — Group with Task 2 in single commit

---

- [x] 2. Create `operator-reports.ts` shell

**What to do**:
- Create new file with singleton class pattern
- Add placeholder for methods: `getFinancialSummary`, `getOverview`, `getWithdrawals`, `getDeposits`, `getBiggestWins`, `getLuckiestWins`
- Add placeholder for helpers: `resolveOperatorIds`, `getAvatarUrl`
- Import ALL necessary types (betLogs, depositLogs, withdrawalLogs, games, users, wallets, operators, db, etc.)
- Export named singleton: `export const operatorReportsService = OperatorReportsService.getInstance()`

**Must NOT do**:
- Do NOT add any method implementations yet
- Do NOT modify operator.service.ts yet

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Simple file creation with boilerplate pattern
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1 (with Task 1)
- **Blocks**: Task 4
- **Blocked By**: None

**References**:
- `packages/api/modules/wallet/wallet-core.ts` — Singleton pattern
- `packages/api/modules/operators/operator.service.ts:329-1131` — All report methods + helpers

**Acceptance Criteria**:
- [ ] File created at `packages/api/modules/operators/operator-reports.ts`
- [ ] Singleton pattern implemented
- [ ] Named export: `operatorReportsService`
- [ ] TypeScript compiles

**QA Scenarios**:
```
Scenario: Shell compiles without errors
Tool: Bash
Steps:
  1. Run `bun run typecheck`
Expected Result: Zero TypeScript errors
Evidence: .sisyphus/evidence/task-02-shell-compiles.txt
```

**Commit**: YES — "refactor(operators): create domain service shells"
- Files: `operator-core.ts`, `operator-reports.ts`

---

- [x] 3. Extract core methods to `operator-core.ts`

**What to do**:
- Copy all core methods from operator.service.ts:
  - `processBatchOutcome` (lines 34-220)
  - `getOperator` (lines 225-227)
  - `getOperatorInfo` (lines 238-256)
  - `upsertProduct` (lines 261-327)
- Paste into `operator-core.ts` class
- Add all necessary imports: `db`, `type Database`, `operators`, `operatorDailyStats`, `products`, `repositories`, `logger`, `LogEntry`, drizzle functions

**Must NOT do**:
- Do NOT modify method logic
- Do NOT delete from operator.service.ts yet (that happens in Task 5)

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Straightforward code extraction
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES — With Task 4
- **Parallel Group**: Wave 2
- **Blocks**: Task 5
- **Blocked By**: Task 1

**References**:
- `packages/api/modules/operators/operator.service.ts:34-327` — Core methods to copy
- `packages/api/modules/operators/operator.service.ts:6-23` — Imports to copy

**Acceptance Criteria**:
- [ ] All 4 methods exist in `operator-core.ts`
- [ ] Method signatures identical to original
- [ ] All imports present
- [ ] TypeScript compiles: `bun run typecheck`

**QA Scenarios**:
```
Scenario: Extraction compiles without errors
Tool: Bash
Steps:
  1. Run `bun run typecheck`
Expected Result: Zero TypeScript errors
Evidence: .sisyphus/evidence/task-03-extract-core.txt
```

**Commit**: NO — Group with Task 4

---

- [x] 4. Extract report methods to `operator-reports.ts`

**What to do**:
- Copy all report methods from operator.service.ts:
  - `resolveOperatorIds` (lines 329-341) — PRIVATE helper
  - `getFinancialSummary` (lines 343-399)
  - `getOverview` (lines 411-945) — KEEP INTACT
  - `getWithdrawals` (lines 947-983)
  - `getDeposits` (lines 985-1021)
  - `getBiggestWins` (lines 1023-1071)
  - `getLuckiestWins` (lines 1073-1124)
  - `getAvatarUrl` (lines 1126-1131) — PRIVATE helper
- Paste all into `operator-reports.ts` class
- Add ALL necessary imports: `betLogs`, `depositLogs`, `withdrawalLogs`, `games`, `users`, `wallets`, `operators`, `db`, drizzle functions, `logger`
- Keep `resolveOperatorIds` and `getAvatarUrl` as private methods

**Must NOT do**:
- Do NOT decompose `getOverview` — extract it whole
- Do NOT modify any method logic
- Do NOT delete from operator.service.ts yet

**Recommended Agent Profile**:
- **Category**: `unspecified-high`
- Reason: Large extraction with many methods, careful import management needed
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES — With Task 3
- **Parallel Group**: Wave 2
- **Blocks**: Task 5
- **Blocked By**: Task 2

**References**:
- `packages/api/modules/operators/operator.service.ts:329-1131` — All report methods to copy
- `packages/api/modules/operators/operator.service.ts:6-23` — All imports

**Acceptance Criteria**:
- [ ] All 7 methods exist in `operator-reports.ts`
- [ ] `resolveOperatorIds` and `getAvatarUrl` are private
- [ ] `getOverview` is intact (534 lines)
- [ ] All imports present
- [ ] TypeScript compiles

**QA Scenarios**:
```
Scenario: Extraction compiles without errors
Tool: Bash
Steps:
  1. Run `bun run typecheck`
Expected Result: Zero TypeScript errors
Evidence: .sisyphus/evidence/task-04-extract-reports.txt
```

**Commit**: YES — "refactor(operators): extract methods to domain services"
- Files: `operator-core.ts`, `operator-reports.ts`

---

- [x] 5. Update `operator.service.ts` to thin facade

**What to do**:
Replace the entire content of `operator.service.ts` with this thin facade:

```typescript
// =============================================================================
// OPERATOR SERVICE — FACADE
// Delegates to specialized domain services (core + reports)
// =============================================================================

import { operatorCoreService } from './operator-core';
import { operatorReportsService } from './operator-reports';

// =============================================================================
// OPERATOR SERVICE — FACADE
// =============================================================================

/**
 * Thin facade that delegates to specialized domain services.
 * - Core operations: processBatchOutcome, getOperator, getOperatorInfo, upsertProduct
 * - Report operations: getFinancialSummary, getOverview, getWithdrawals, getDeposits, getBiggestWins, getLuckiestWins
 */
export class OperatorService {
	// Core operations (delegate to operator-core)
	processBatchOutcome = operatorCoreService.processBatchOutcome.bind(operatorCoreService);
	getOperator = operatorCoreService.getOperator.bind(operatorCoreService);
	getOperatorInfo = operatorCoreService.getOperatorInfo.bind(operatorCoreService);
	upsertProduct = operatorCoreService.upsertProduct.bind(operatorCoreService);

	// Report operations (delegate to operator-reports)
	getFinancialSummary = operatorReportsService.getFinancialSummary.bind(operatorReportsService);
	getOverview = operatorReportsService.getOverview.bind(operatorReportsService);
	getWithdrawals = operatorReportsService.getWithdrawals.bind(operatorReportsService);
	getDeposits = operatorReportsService.getDeposits.bind(operatorReportsService);
	getBiggestWins = operatorReportsService.getBiggestWins.bind(operatorReportsService);
	getLuckiestWins = operatorReportsService.getLuckiestWins.bind(operatorReportsService);
}

export const operatorService = new OperatorService();
```

Key points:
- All 10 public methods delegate via `.bind()` to preserve `this` context
- No method signatures changed
- No additional imports needed (types flow through the domain services)

**Must NOT do**:
- Do NOT change method signatures
- Do NOT add new methods
- Do NOT remove any of the 10 public methods

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Straightforward facade transformation
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: NO
- **Parallel Group**: Sequential
- **Blocks**: F1-F4
- **Blocked By**: Tasks 3, 4

**References**:
- `packages/api/modules/wallet/wallet.service.ts` — Facade pattern to follow
- `packages/api/modules/operators/operator.service.ts` — Current file to transform

**Acceptance Criteria**:
- [ ] All 10 public methods remain on `OperatorService`
- [ ] Each method delegates to appropriate domain service
- [ ] File is under 60 lines
- [ ] TypeScript compiles
- [ ] `operatorService` export unchanged

**QA Scenarios**:
```
Scenario: Facade compiles and is under 60 lines
Tool: Bash
Steps:
  1. Run `bun run typecheck`
  2. Run `wc -l packages/api/modules/operators/operator.service.ts`
Expected Result: Zero TypeScript errors, line count ≤ 60
Evidence: .sisyphus/evidence/task-05-facade.txt
```

**Commit**: YES — "refactor(operators): transform operator.service.ts to facade"
- Files: `operator.service.ts`

---

## Final Verification Wave

- [ ] F1. TypeScript compilation check

**What to do**:
- Run full TypeScript compilation across all packages
- Capture output as evidence
- Verify zero errors

**Recommended Agent Profile**:
- **Category**: `quick`
- **Skills**: []

**QA Scenarios**:
```
Scenario: All packages compile without errors
Tool: Bash
Steps:
  1. Run `bun run typecheck` from repo root
Expected Result: Zero TypeScript errors
Evidence: .sisyphus/evidence/final-01-typecheck.txt
```

---

- [ ] F2. Line count verification

**What to do**:
- Verify `operator.service.ts` is under 60 lines
- Verify domain services exist
- Capture output

**Recommended Agent Profile**:
- **Category**: `quick`
- **Skills**: []

**QA Scenarios**:
```
Scenario: All files meet size constraints
Tool: Bash
Steps:
  1. Run `wc -l packages/api/modules/operators/operator.service.ts`
  2. Run `wc -l packages/api/modules/operators/operator-core.ts`
  3. Run `wc -l packages/api/modules/operators/operator-reports.ts`
Expected Result: operator.service.ts ≤ 60, others reasonable
Evidence: .sisyphus/evidence/final-02-linecounts.txt
```

---

- [ ] F3. Export verification

**What to do**:
- Verify `index.ts` exports `operatorService` (facade only)
- Verify domain services are NOT exported from barrel
- Capture `index.ts` content

**Recommended Agent Profile**:
- **Category**: `quick`
- **Skills**: []

**QA Scenarios**:
```
Scenario: Only facade is exported from barrel
Tool: Bash
Steps:
  1. Run `cat packages/api/modules/operators/index.ts`
Expected Result: Exports only `operatorService` (not domain services)
Evidence: .sisyphus/evidence/final-03-exports.txt
```

---

- [ ] F4. Consumer import verification

**What to do**:
- Verify `operators.routes.ts` still imports `operatorService`
- Verify `cashier.routes.ts` still imports `operatorService`
- Verify `logging.ts` still imports `operatorService`
- Run typecheck to confirm no broken imports

**Recommended Agent Profile**:
- **Category**: `quick`
- **Skills**: []

**QA Scenarios**:
```
Scenario: All consumers still import facade
Tool: Bash
Steps:
  1. Run `grep -n "operatorService" packages/api/modules/operators/operators.routes.ts`
  2. Run `grep -n "operatorService" packages/api/modules/operators/cashier.routes.ts`
  3. Run `grep -n "operatorService" packages/api/utils/logging.ts`
  4. Run `bun run typecheck`
Expected Result: All consumers import operatorService, typecheck passes
Evidence: .sisyphus/evidence/final-04-consumers.txt
```

---

## Commit Strategy

1. **Commit 1**: "refactor(operators): create domain service shells"
   - Files: `operator-core.ts`, `operator-reports.ts`
   - Pre-commit: `bun run typecheck`

2. **Commit 2**: "refactor(operators): extract methods to domain services"
   - Files: `operator-core.ts`, `operator-reports.ts` (with implementations)
   - Pre-commit: `bun run typecheck`

3. **Commit 3**: "refactor(operators): transform operator.service.ts to facade"
   - Files: `operator.service.ts`
   - Pre-commit: `bun run typecheck`

---

## Success Criteria

### Verification Commands
```bash
# TypeScript compiles across all packages
bun run typecheck
# Expected: Zero errors

# Facade is thin
wc -l packages/api/modules/operators/operator.service.ts
# Expected: ≤ 60 lines

# Domain services exist
ls packages/api/modules/operators/operator-*.ts
# Expected: 2 files listed (operator-core.ts, operator-reports.ts)

# Barrel exports facade only
cat packages/api/modules/operators/index.ts
# Expected: exports operatorService only

# Consumers still work
bun run typecheck
# Expected: Zero errors
```

### Final Checklist
- [ ] All "Must Have" present
- [ ] All "Must NOT Have" absent
- [ ] TypeScript compiles
- [ ] Facade under 60 lines
- [ ] Domain services exist
- [ ] Exports correct
- [ ] Consumers unchanged

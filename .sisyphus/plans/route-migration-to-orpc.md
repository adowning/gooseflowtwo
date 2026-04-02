# Route Migration to oRPC

## TL;DR

> **Quick Summary**: Move 3 routes from the monolithic `main.ts` fetch handler into existing oRPC procedures — CashApp webhook, R2 proxy, and health check (which already exists as a duplicate).
>
> **Deliverables**:
> - `cashAppWebhook` procedure added to `walletRouter`
> - Duplicate `/health` route removed from `main.ts` (uses existing `healthCheck`)
> - E2E tests updated to use `/rpc/healthCheck` instead of `/health`
> - R2 proxy kept as raw Bun route (binary asset proxying — oRPC serializes JSON, wrong fit)
> - `main.ts` fetch handler reduced by ~80 lines
>
> **Estimated Effort**: Short
> **Parallel Execution**: YES — 2 waves
> **Critical Path**: T1 (schemas + procedures) → T2 (main.ts cleanup) → T3 (verify)

---

## Context

### Original Request
User identified that routes in `apps/server/src/main.ts` "smell" — too many handled directly in Bun's fetch handler instead of through oRPC. Specifically: CashApp webhook (70+ lines of business logic), R2 proxy, and health check.

### Interview Summary
**Key Discussions**:
- Scope: Webhook + R2 proxy + health check (user selected from options)
- No new modules — use existing wallet and providers routers
- Health check already exists as `healthCheck` in `orpc.router.ts` but main.ts has a duplicate `/health` route
- Webhook belongs under wallet module (uses walletService.confirmCashAppDeposit)
- R2 proxy belongs under providers module (serves provider game assets)

**Research Findings**:
- `packages/api/orpc.router.ts` — main appRouter with 16 sub-routers, already has `healthCheck` procedure (line 40-42)
- `packages/api/modules/wallet/wallet.routes.ts` — walletRouter pattern established (all 10 procedures use `authed`)
- `packages/api/modules/providers/providers.router.ts` — merges 9 provider routers
- `apps/server/src/server.handlers/r2-proxy.ts` — 88 lines, proxies `/r2/{provider}/...` to R2 buckets
- oRPC pattern: `publicProcedure.input(Schema).handler(async ({ input, context }) => {...})`
- oRPC serializes responses as JSON — R2 proxy returns binary streams (images, fonts) with custom headers — NOT a fit for oRPC

### Metis Review
**Identified Gaps** (addressed):
- Health check is already defined in appRouter — plan uses existing procedure, no new code needed
- R2 proxy returns raw Response objects with binary streams — oRPC serializes JSON, NOT compatible. R2 proxy stays in main.ts.
- Webhook parses raw text from body — needs Zod schema for the raw text input format
- E2E tests hit `/health` directly — must update to `/rpc/healthCheck`

---

## Work Objectives

### Core Objective
Migrate 2 routes from `main.ts` Bun fetch handler into oRPC procedures (webhook + health dedup), reducing main.ts complexity and centralizing business logic in the API package. R2 proxy stays as raw Bun route — binary asset proxying is incompatible with oRPC's JSON serialization.

### Concrete Deliverables
- `packages/api/modules/wallet/wallet.routes.ts` — new `cashAppWebhook` procedure
- `apps/server/src/main.ts` — remove webhook and `/health` route blocks, update e2e tests
- `main.ts` fetch handler reduced by ~80 lines

### Definition of Done
- [ ] `bun run typecheck` passes with zero errors
- [ ] `bun run test` passes (existing tests unaffected, new webhook tests pass)
- [ ] `main.ts` no longer contains `/webhooks/cashapp` or `/health` route handling
- [ ] Webhook callable via `/rpc/wallet/cashAppWebhook`
- [ ] Health check accessible via `/rpc/healthCheck`
- [ ] E2E tests updated to use `/rpc/healthCheck` instead of `/health`

### Must Have
- Zod input schemas for all new procedures
- ORPCError for error handling (not raw Error)
- Identical behavior to current implementation (no functional changes)
- CORS headers preserved for R2 proxy responses

### Must NOT Have (Guardrails)
- No new modules/directories created
- No changes to existing oRPC procedures (only additions)
- No changes to `/auth/*`, `/public/*`, `/ws/*`, static, or SPA fallback routes
- No RedTiger body wrapping changes (out of scope, defer)
- No `as any` or `@ts-ignore`
- No `console.log` — use `logger`
- R2 proxy stays as raw Bun route — do NOT migrate to oRPC (binary asset proxying incompatible with JSON serialization)

---

## Verification Strategy (MANDATORY)

> **ZERO HUMAN INTERVENTION** — ALL verification is agent-executed. No exceptions.

### Test Decision
- **Infrastructure exists**: YES (bun:test)
- **Automated tests**: TDD
- **Framework**: bun:test
- **If TDD**: Each task follows RED (failing test) → GREEN (minimal impl) → REFACTOR

### QA Policy
Every task MUST include agent-executed QA scenarios.

- **API/Backend**: Use Bash (curl) — Send requests, assert status + response fields
- **Library/Module**: Use Bash (bun/node REPL) — Import, call functions, compare output
- **Typecheck**: `bun run typecheck` — zero errors required

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Start Immediately — oRPC procedures + schemas):
├── Task 1: CashApp webhook oRPC procedure [deep]
└── Task 2: Health check deduplication + e2e test updates [quick]

Wave 2 (After Wave 1 — main.ts cleanup):
└── Task 3: Remove migrated routes from main.ts [deep]

Wave FINAL (After ALL tasks — parallel verification):
├── Task F1: Plan compliance audit (oracle)
├── Task F2: Code quality review (unspecified-high)
├── Task F3: Real manual QA (unspecified-high)
└── Task F4: Scope fidelity check (deep)
-> Present results -> Get explicit user okay

Critical Path: T1 → T3 → F1-F4 → user okay
                 T2 → T3
Parallel Speedup: ~50% faster than sequential
Max Concurrent: 2 (Wave 1)
```

### Dependency Matrix
- **T1**: — — T3
- **T2**: — — T3
- **T3**: T1, T2 — F1-F4

### Agent Dispatch Summary
- **Wave 1**: **2** — T1 → `deep`, T2 → `quick`
- **Wave 2**: **1** — T3 → `deep`
- **FINAL**: **4** — F1 → `oracle`, F2 → `unspecified-high`, F3 → `unspecified-high`, F4 → `deep`

---

## TODOs

> Implementation + Test = ONE Task. Never separate.
> EVERY task MUST have: Recommended Agent Profile + Parallelization info + QA Scenarios.

- [x] 1. CashApp Webhook oRPC Procedure — DONE (f8c8fb6 fix also applied)

  **What to do**:
  - Add `CashAppWebhookSchema` to `packages/api/modules/wallet/wallet.routes.ts` — Zod schema for `{ raw: { raw: { text: string } } }` input
  - Add `cashAppWebhook` procedure to `walletRouter` using `publicProcedure` (webhooks are unauthenticated)
    - **NOTE**: All existing 10 wallet procedures use `authed`. This one uses `publicProcedure` intentionally — webhooks receive external callbacks without auth headers. The procedure-level middleware is independent; `/rpc/wallet/cashAppWebhook` will NOT inherit auth from other wallet procedures.
  - Migrate the text parsing logic from `main.ts` lines 466-539:
    - Parse `text` field for "From" line → `cashtagName`
    - Parse "You received" line → `amountCents`
    - Call `walletService.confirmCashAppDeposit(cashtagName, amountCents)`
    - Return `{ success: true }` or throw `ORPCError('NOT_FOUND', { message: 'Deposit not found or already processed' })`
    - Throw `ORPCError('BAD_REQUEST', { message: 'Missing cashtag or amountCents' })` for invalid input
  - Write TDD tests first: `packages/api/modules/wallet/wallet.webhook.test.ts`
    - Test: valid raw text parsing → success
    - Test: missing cashtag → BAD_REQUEST error
    - Test: missing amount → BAD_REQUEST error
    - Test: deposit not found → NOT_FOUND error
    - Test: already processed → NOT_FOUND error

  **Must NOT do**:
  - Change `walletService.confirmCashAppDeposit()` implementation
  - Add authentication to this procedure (webhooks are unauthenticated)
  - Modify any other wallet procedures

  **Recommended Agent Profile**:
  - **Category**: `deep`
    - Reason: Requires understanding oRPC patterns, Zod schemas, text parsing logic, and migrating behavior from main.ts
  - **Skills**: `[]`
  - **Skills Evaluated but Omitted**:
    - `bun-development`: Not needed — standard Bun patterns already in use

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (with Task 2)
  - **Blocks**: Task 3
  - **Blocked By**: None (can start immediately)

  **References**:
  - `apps/server/src/main.ts:466-539` — Current webhook implementation (text parsing, walletService call, response handling)
  - `packages/api/modules/wallet/wallet.routes.ts` — Existing walletRouter pattern to follow for procedure structure
  - `packages/api/modules/wallet/wallet.service.ts:confirmCashAppDeposit` — Method being called, understand its return type
  - `packages/api/libs/context.ts:publicProcedure` — Use publicProcedure since webhooks are unauthenticated
  - `packages/api/orpc.router.ts:52-53` — How walletRouter is already imported and added to appRouter

  **Acceptance Criteria**:
  - [ ] Test file created: `packages/api/modules/wallet/wallet.webhook.test.ts`
  - [ ] `bun test packages/api/modules/wallet/wallet.webhook.test.ts` → PASS (5 tests, 0 failures)
  - [ ] `wallet.routes.ts` exports `cashAppWebhook` procedure in `walletRouter`
  - [ ] Procedure accepts `{ raw: { raw: { text: string } } }` input via Zod schema
  - [ ] Procedure calls `walletService.confirmCashAppDeposit()` with parsed values
  - [ ] `bun run typecheck` passes with zero errors

  **QA Scenarios**:

  ```
  Scenario: Valid webhook text parsing → success
    Tool: Bash (bun test)
    Preconditions: Test with mock walletService
    Steps:
      1. Call cashAppWebhook handler with input: { raw: { raw: { text: "From\n$cashtag123\nYou received\n$50.00" } } }
      2. Assert response equals { success: true }
    Expected Result: Returns { success: true }
    Failure Indicators: ORPCError thrown, or cashtag/amount not parsed correctly
    Evidence: .sisyphus/evidence/task-1-webhook-valid.txt

  Scenario: Missing cashtag → BAD_REQUEST error
    Tool: Bash (bun test)
    Preconditions: Test with text missing "From" line
    Steps:
      1. Call handler with input: { raw: { raw: { text: "You received\n$50.00" } } }
      2. Assert ORPCError thrown with code 'BAD_REQUEST'
    Expected Result: ORPCError('BAD_REQUEST', { message: 'Missing cashtag or amountCents' })
    Evidence: .sisyphus/evidence/task-1-webhook-missing-cashtag.txt

  Scenario: Deposit not found → NOT_FOUND error
    Tool: Bash (bun test)
    Preconditions: Mock walletService.confirmCashAppDeposit to return false
    Steps:
      1. Call handler with valid text input
      2. Assert ORPCError thrown with code 'NOT_FOUND'
    Expected Result: ORPCError('NOT_FOUND', { message: 'Deposit not found or already processed' })
    Evidence: .sisyphus/evidence/task-1-webhook-not-found.txt
  ```

  **Evidence to Capture**:
  - [ ] Test output saved to `.sisyphus/evidence/task-1-*.txt`
  - [ ] `bun run typecheck` output showing zero errors

  **Commit**: YES (groups with 2, 3)
  - Message: `refactor(api): migrate cashapp webhook to orpc procedure`
  - Files: `packages/api/modules/wallet/wallet.routes.ts`, `packages/api/modules/wallet/wallet.webhook.test.ts`
  - Pre-commit: `bun test packages/api/modules/wallet/wallet.webhook.test.ts && bun run typecheck`

---

- [x] 2. Health Check Deduplication + E2E Test Updates — DONE (a891780)

  **What to do**:
  - Verify `healthCheck` procedure in `packages/api/orpc.router.ts` (line 40-42) returns `'OK'` as expected
  - Update 3 e2e test files to use `/rpc/healthCheck` instead of `/health`:
    - `packages/api/e2e/arcade.e2e.test.ts:138-140` — change `fetch(\`${API_URL}/health\`)` to `fetch(\`${API_URL}/rpc/healthCheck\`)`
    - `packages/api/e2e/arcade-token.e2e.test.ts:92-94` — same change
    - `packages/api/e2e/game-flow.e2e.test.ts:80-82` — same change
  - Run e2e tests to confirm they pass with the new endpoint

  **Must NOT do**:
  - Modify the existing `healthCheck` procedure
  - Change any other e2e test logic

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Trivial verification + 3 simple string replacements in test files
  - **Skills**: `[]`

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (with Task 1)
  - **Blocks**: Task 3
  - **Blocked By**: None (can start immediately)

  **References**:
  - `packages/api/orpc.router.ts:40-42` — Existing healthCheck procedure
  - `apps/server/src/main.ts:81-94` — Current /health route to be removed
  - `packages/api/e2e/arcade.e2e.test.ts:138-140` — E2E test hitting `/health`
  - `packages/api/e2e/arcade-token.e2e.test.ts:92-94` — E2E test hitting `/health`
  - `packages/api/e2e/game-flow.e2e.test.ts:80-82` — E2E test hitting `/health`

  **Acceptance Criteria**:
  - [ ] `healthCheck` procedure confirmed to return `'OK'` (read orpc.router.ts)
  - [ ] All 3 e2e test files updated to use `/rpc/healthCheck`
  - [ ] `bun test packages/api/e2e/` passes with updated endpoints
  - [ ] No changes needed to healthCheck procedure itself

  **QA Scenarios**:

  ```
  Scenario: Health check procedure returns OK
    Tool: Bash (bun REPL)
    Preconditions: None
    Steps:
      1. Import healthCheck from orpc.router.ts
      2. Call healthCheck.handler()
      3. Assert result equals 'OK'
    Expected Result: Returns 'OK' as const
    Evidence: .sisyphus/evidence/task-2-health-ok.txt

  Scenario: E2E tests pass with updated endpoint
    Tool: Bash (bun test)
    Preconditions: E2E tests updated to use /rpc/healthCheck
    Steps:
      1. Run bun test packages/api/e2e/arcade.e2e.test.ts
      2. Run bun test packages/api/e2e/arcade-token.e2e.test.ts
      3. Run bun test packages/api/e2e/game-flow.e2e.test.ts
      4. Assert all pass
    Expected Result: All 3 e2e test files pass
    Evidence: .sisyphus/evidence/task-2-e2e-tests.txt
  ```

  **Evidence to Capture**:
  - [ ] REPL output saved to `.sisyphus/evidence/task-2-health-ok.txt`
  - [ ] E2E test output saved to `.sisyphus/evidence/task-2-e2e-tests.txt`

  **Commit**: YES (groups with 1)
  - Message: `refactor(api): verify health check deduplication and update e2e tests`
  - Files: `packages/api/e2e/arcade.e2e.test.ts`, `packages/api/e2e/arcade-token.e2e.test.ts`, `packages/api/e2e/game-flow.e2e.test.ts`
  - Pre-commit: `bun run typecheck`

---

- [ ] 3. Remove Migrated Routes from main.ts

  **What to do**:
  - Remove the following route blocks from `apps/server/src/main.ts`:
    - `/health` route (lines 81-94) — replaced by existing `healthCheck` oRPC procedure
    - CashApp webhook route (lines 466-539) — replaced by new `cashAppWebhook` oRPC procedure
  - Remove unused imports after removal:
    - Any imports only used by removed routes
  - Verify `main.ts` still compiles and all remaining routes work
  - Verify `bun run typecheck` passes

  **Must NOT do**:
  - Touch `/auth/*`, `/public/*`, `/ws/*`, static, SPA, CORS preflight routes
  - Touch `/rpc/*`, game paths, or updater paths (already oRPC)
  - Touch R2 proxy route (lines 97-107) — stays as raw Bun route (binary proxying incompatible with oRPC)
  - Modify RedTiger body wrapping logic (out of scope)
  - Change any remaining route behavior

  **Recommended Agent Profile**:
  - **Category**: `deep`
    - Reason: Requires careful surgical removal of code blocks while preserving all remaining routes and imports
  - **Skills**: `[]`

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Wave 2 (sequential, after Wave 1)
  - **Blocks**: Final verification wave
  - **Blocked By**: Tasks 1, 2

  **References**:
  - `apps/server/src/main.ts:81-94` — /health route block to remove
  - `apps/server/src/main.ts:466-539` — CashApp webhook route block to remove
  - `apps/server/src/main.ts:97-107` — R2 proxy route — DO NOT TOUCH
  - `packages/api/orpc.router.ts:52-53` — Confirms healthCheck already in appRouter

  **Acceptance Criteria**:
  - [ ] `main.ts` no longer contains `/health` route handling
  - [ ] `main.ts` no longer contains `/webhooks/cashapp` route handling
  - [ ] `main.ts` still contains R2 proxy route (lines 97-107)
  - [ ] `bun run typecheck` passes with zero errors
  - [ ] `main.ts` line count reduced by ~80 lines

  **QA Scenarios**:

  ```
  Scenario: main.ts compiles without removed routes
    Tool: Bash (bun run typecheck)
    Preconditions: Tasks 1-2 completed
    Steps:
      1. Run bun run typecheck
      2. Assert zero errors
    Expected Result: typecheck passes with zero errors
    Failure Indicators: Any type errors, especially missing imports
    Evidence: .sisyphus/evidence/task-3-typecheck.txt

  Scenario: main.ts no longer contains removed route patterns
    Tool: Bash (grep)
    Preconditions: Route blocks removed
    Steps:
      1. grep for '/health' in main.ts (should only find comments, not route handling)
      2. grep for '/webhooks/cashapp' in main.ts (should find nothing)
      3. grep for 'handleR2Proxy' in main.ts (should still exist — R2 proxy stays)
    Expected Result: /health and /webhooks/cashapp absent from route handling; handleR2Proxy still present
    Evidence: .sisyphus/evidence/task-3-grep-cleanup.txt
  ```

  **Evidence to Capture**:
  - [ ] typecheck output saved to `.sisyphus/evidence/task-3-typecheck.txt`
  - [ ] grep results saved to `.sisyphus/evidence/task-3-grep-cleanup.txt`

  **Commit**: YES
  - Message: `refactor(server): remove migrated routes from main.ts`
  - Files: `apps/server/src/main.ts`
  - Pre-commit: `bun run typecheck`

---

## Final Verification Wave (MANDATORY — after ALL implementation tasks)

> 4 review agents run in PARALLEL. ALL must APPROVE. Present consolidated results to user and get explicit "okay" before completing.

- [ ] F1. **Plan Compliance Audit** — `oracle`
  Read the plan end-to-end. For each "Must Have": verify implementation exists (read file, curl endpoint, run command). For each "Must NOT Have": search codebase for forbidden patterns — reject with file:line if found. Check evidence files exist in .sisyphus/evidence/. Compare deliverables against plan.
  Output: `Must Have [N/N] | Must NOT Have [N/N] | Tasks [N/N] | VERDICT: APPROVE/REJECT`

- [ ] F2. **Code Quality Review** — `unspecified-high`
  Run `tsc --noEmit` + linter + `bun test`. Review all changed files for: `as any`/`@ts-ignore`, empty catches, console.log in prod, commented-out code, unused imports. Check AI slop: excessive comments, over-abstraction, generic names (data/result/item/temp).
  Output: `Build [PASS/FAIL] | Lint [PASS/FAIL] | Tests [N pass/N fail] | Files [N clean/N issues] | VERDICT`

- [ ] F3. **Real Manual QA** — `unspecified-high`
  Start from clean state. Execute EVERY QA scenario from EVERY task — follow exact steps, capture evidence. Test cross-task integration (features working together, not isolation). Test edge cases: empty state, invalid input, rapid actions. Save to `.sisyphus/evidence/final-qa/`.
  Output: `Scenarios [N/N pass] | Integration [N/N] | Edge Cases [N tested] | VERDICT`

- [ ] F4. **Scope Fidelity Check** — `deep`
  For each task: read "What to do", read actual diff (git log/diff). Verify 1:1 — everything in spec was built (no missing), nothing beyond spec was built (no creep). Check "Must NOT do" compliance. Detect cross-task contamination: Task N touching Task M's files. Flag unaccounted changes.
  Output: `Tasks [N/N compliant] | Contamination [CLEAN/N issues] | Unaccounted [CLEAN/N files] | VERDICT`

---

## Commit Strategy

- **1-2**: `refactor(api): migrate webhook to orpc + update e2e tests` — wallet.routes.ts, wallet.webhook.test.ts, e2e/*.test.ts, bun test && bun run typecheck
- **3**: `refactor(server): remove migrated routes from main.ts` — main.ts, bun run typecheck && bun run build

---

## Success Criteria

### Verification Commands
```bash
bun run typecheck          # Expected: zero errors
bun test                   # Expected: all tests pass (including new webhook tests)
bun run build              # Expected: clean build to dist/
grep -c '/health' apps/server/src/main.ts    # Expected: 0 (route handling removed)
grep -c '/webhooks/cashapp' apps/server/src/main.ts  # Expected: 0 (route removed)
grep -c 'handleR2Proxy' apps/server/src/main.ts  # Expected: >0 (R2 proxy stays)
```

### Final Checklist
- [ ] All "Must Have" present
- [ ] All "Must NOT Have" absent
- [ ] All tests pass
- [ ] main.ts reduced by ~80 lines
- [ ] R2 proxy route preserved in main.ts
- [ ] Zero type errors
- [ ] Build succeeds
- [ ] E2E tests updated to use /rpc/healthCheck

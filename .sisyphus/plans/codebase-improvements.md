# Codebase Quality Improvements Plan

## TL;DR

> **Quick Summary**: Address 5 critical non-testing issues: type safety violations (219 instances), inconsistent logging, WebSocket type casting, hardcoded secrets, and event bus validation gaps.
>
> **Deliverables**:
> - Type-safe codebase with zero `as any` across ALL files (not just critical paths)
> - Structured logging with environment-based level control
> - Typed WebSocket message interfaces
> - Secure environment configuration (secrets removed from defaults)
> - Runtime-validated event bus payloads
>
> **Estimated Effort**: XL (8 parallel waves, ~35 tasks)
> **Parallel Execution**: YES - 8 waves with 4-7 tasks each
> **Critical Path**: Wave 1 (critical types) → Wave 1B-1D (remaining types) → Wave 2 (logging) → Wave 3 (WebSocket) → Wave 4 (secrets) → Wave 5 (events)

---

## Context

### Original Request

User requested Oracle analysis of the entire project for non-testing-related improvement suggestions. Analysis identified 5 priority issues addressing type safety, logging, WebSocket handling, secrets management, and event validation.

### Interview Summary

**Key Discussions**:
- **Type Safety**: 219 instances of `as any`/`@ts-expect-error` found (not 101 as initially reported) — worst offender is `packages/core/db/tables/types.ts` with ~50 `any` fields in provider response types
- **Logging**: `console.*` used throughout despite existing `logger` utility; logger hardcoded to debug level with no env var control
- **WebSocket**: Duplicate `WebSocketData` interfaces in `ws.router.ts` and elsewhere; unsafe type casts on critical message handling
- **Secrets**: Hardcoded credentials in `server.env.ts` lines 67-78; 7 `.env` files scattered across monorepo; files may not be in `.gitignore`
- **Events**: EventPayloads interface exists but almost zero runtime validation; events could accept malformed payloads

**Research Findings**:
- `spin.handler.ts` — type casts on lines 99, 172, 225-226, 233 affect bet processing flow
- `ws.router.ts` — WebSocket message passing lacks type guards (lines 85, 339, 342-365)
- `logging.ts` — exists but underutilized; needs env-based level control
- `EventPayloads` — comprehensive TypeScript definitions (lines 277-372 in `events/types.ts`) but no Zod schemas

### Metis Review

**Identified Gaps** (addressed):
- **Undercounted violations**: 219 total, not 101 — adjusted scope to include all files
- **Duplicate interfaces**: WebSocketData defined in multiple locations — consolidation task added
- **Logger configuration**: No LOG_LEVEL env var — added to logging infrastructure task
- **.gitignore risk**: .env files may be tracked — added verification task
- **Runtime validation**: Event bus has almost zero validation — added Zod schema generation task
- **Priority reconsideration**: Secrets management should be HIGH priority — reordered execution waves

**Scope Boundaries Locked Down**:
- Focus on top 5 issues only — no scope expansion
- Prioritize critical paths: gameplay, wallet, WebSocket
- Each issue addresses specific files with line numbers

---

## Work Objectives

### Core Objective

Improve codebase quality across 5 dimensions: type safety, logging consistency, WebSocket type safety, secrets management, and event bus validation. Target zero `as any` in critical gameplay/wallet paths, structured logging with env control, typed WebSocket messages, secure configuration, and runtime-validated events.

### Concrete Deliverables

1. **Type Safety**: All `as any` removed from `spin.handler.ts`, `ws.router.ts`, `orpc.router.ts`, client stores, and core auth
2. **Logging**: `logger` extended with levels, env-based control, replaces all `console.*` in packages/api
3. **WebSocket**: Proper `WebSocketMessage` types and guards for each game type
4. **Secrets**: All credentials removed from default values, `.env.example` files created, `.gitignore` verified
5. **Events**: Zod schemas mirroring `EventPayloads` interface, `emitValidated` wrapper

### Definition of Done

- [ ] `bun run typecheck` passes with zero type errors (currently masked by `as any`)
- [ ] Zero `as any` in ALL source files (not just critical paths) — excluding test files and auto-generated files
- [ ] All `console.*` replaced with `logger.*` in packages/api and packages/core
- [ ] WebSocket messages have type guards and proper interfaces
- [ ] No hardcoded secrets in source code defaults
- [ ] Event bus emits through validated wrapper

### Must Have

- Zero type casts in gameplay flow (spin.handler.ts, bet-processing.service.ts)
- Zero type casts in auth module (auth/index.ts)
- Zero type casts in Vue stores (user.store.ts, auth.store.ts, game.store.ts, etc.)
- Zero type casts in simulator/seeder.ts
- Structured logging with JSON format option for production
- WebSocket type guards that catch malformed messages before they reach game engines
- Required secrets fail fast in production (no silent defaults)
- Runtime validation for financial events (wallet.balance_updated, deposit.completed)

### Must NOT Have (Guardrails)

- NO changes to database schema or migrations (out of scope)
- NO refactoring of business logic — only type safety improvements
- NO changes to API contracts (oRPC procedure signatures remain stable)
- NO new dependencies without explicit approval
- NO breaking changes to event payload structures (backward compatible only)
- NO removal of existing functionality — type fixes only

---

## Verification Strategy

> **ZERO HUMAN INTERVENTION** — ALL verification is agent-executed.

### Test Decision

- **Infrastructure exists**: YES (bun:test)
- **Automated tests**: YES (Tests-after — existing tests must pass after each fix)
- **Framework**: bun:test
- **If TDD**: Not applicable — refactoring existing code, not new features

### QA Policy

Every task MUST include agent-executed QA scenarios. Evidence saved to `.sisyphus/evidence/task-{N}-{scenario-slug}.{ext}`.

- **Type Safety**: Use `grep` to verify zero `as any` in target files
- **Logging**: Use `grep` to verify zero `console.*` in packages/api; verify logger output format
- **WebSocket**: Use LSP to verify type coverage; compile-time check
- **Secrets**: Use `grep` to verify no hardcoded values; verify `.gitignore` entries
- **Events**: Use TypeScript compiler to verify Zod schema inference matches interfaces

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Start Immediately — critical gameplay/wallet types):
├── Task 1: Audit all type violations [quick] ✅ COMPLETE
├── Task 2: Fix spin.handler.ts types [deep] ✅ COMPLETE
├── Task 3: Fix ws.router.ts types [deep] ✅ COMPLETE
├── Task 4: Fix orpc.router.ts types [quick] ✅ COMPLETE
├── Task 5: Consolidate WebSocketData interface [quick] ✅ COMPLETE
└── Task 6: Fix provider response types in tables/types.ts [deep] ✅ COMPLETE

Wave 1B (After Wave 1 — auth + core type fixes):
├── Task 27: Fix auth/index.ts types [deep]
├── Task 28: Fix core/db/cache/shutdown.ts [quick]
└── Task 29: Fix server/src/main.ts types [quick]

Wave 1C (After Wave 1B — Vue stores type fixes):
├── Task 30: Fix user.store.ts types [deep]
├── Task 31: Fix auth.store.ts types [quick]
├── Task 32: Fix game.store.ts types [quick]
├── Task 33: Fix transaction.store.ts types [quick]
├── Task 34: Fix stream.store.ts types [quick]
└── Task 35: Fix vite.config.ts types [quick]

Wave 1D (After Wave 1C — simulator + seed scripts):
├── Task 36: Fix simulator/seeder.ts types [deep]
├── Task 37: Fix seed/bot.ts types [quick]
└── Task 38: Fix seed/validation.ts types [quick]

Wave 2 (After Wave 1D — logging infrastructure):
├── Task 7: Extend logger with levels and env control [unspecified-high]
├── Task 8: Replace console.* in packages/api [unspecified-high]
├── Task 9: Replace console.* in packages/core [unspecified-high]
├── Task 10: Replace console.* in apps/server/scripts [unspecified-low]
└── Task 11: Add request context middleware [quick]

Wave 3 (After Wave 2 — WebSocket message types):
├── Task 12: Define WebSocket message interfaces [unspecified-high]
├── Task 13: Add type guards for inbound messages [unspecified-high]
├── Task 14: Add type guards for outbound messages [unspecified-high]
├── Task 15: Apply guards to nolimit handler [quick]
└── Task 16: Apply guards to netgame handler [quick]

Wave 4 (After Wave 3 — secrets management):
├── Task 17: Remove hardcoded secrets from server.env.ts [quick]
├── Task 18: Create .env.example files [quick]
├── Task 19: Verify .gitignore includes .env [quick]
├── Task 20: Add production env validation [unspecified-high]
└── Task 21: Update AGENTS.md with secrets policy [quick]

Wave 5 (After Wave 4 — event validation):
├── Task 22: Generate Zod schemas from EventPayloads [unspecified-high]
├── Task 23: Create emitValidated wrapper [unspecified-high]
├── Task 24: Apply to financial events [deep]
├── Task 25: Apply to gameplay events [deep]
└── Task 26: Apply to session events [quick]

Wave FINAL (After ALL tasks — verification):
├── Task F1: Plan compliance audit (oracle)
├── Task F2: Code quality review (unspecified-high)
├── Task F3: Real manual QA (unspecified-high)
└── Task F4: Scope fidelity check (deep)

Critical Path: Wave 1 → Wave 1B → Wave 1C → Wave 1D → Wave 2 → Wave 3 → Wave 4 → Wave 5 → F1-F4 → user okay
Parallel Speedup: ~60% faster than sequential
Max Concurrent: 6 (Wave 1, 1C)
```

### Dependency Matrix

- **1**: — → 2-6, 1
- **2**: 1 → 15-16, 2
- **3**: 1 → 12-14, 3
- **4**: 1 → — , 1
- **5**: 1, 3 → 12-14, 3
- **6**: 1 → — , 1
- **7**: — → 8-11, 2
- **8-11**: 7 → — , 3
- **12**: 1, 5 → 13-14, 2
- **13-14**: 12 → 15-16, 2
- **15-16**: 2, 13-14 → — , 2
- **17**: — → 18-21, 2
- **18-21**: 17 → — , 2
- **22**: — → 23-26, 2
- **23**: 22 → 24-26, 2
- **24-26**: 23 → — , 2
- **F1-F4**: ALL → — , 4

### Agent Dispatch Summary

- **Wave 1**: 6 tasks — T1, T4, T5 → `quick`; T2, T3, T6 → `deep` ✅ COMPLETE
- **Wave 1B**: 3 tasks — T28-29 → `quick`; T27 → `deep`
- **Wave 1C**: 6 tasks — T31-35 → `quick`; T30 → `deep`
- **Wave 1D**: 3 tasks — T37-38 → `quick`; T36 → `deep`
- **Wave 2**: 5 tasks — T7-T9 → `unspecified-high`; T10 → `unspecified-low`; T11 → `quick`
- **Wave 3**: 5 tasks — T12-T14 → `unspecified-high`; T15-T16 → `quick`
- **Wave 4**: 5 tasks — T17-T19, T21 → `quick`; T20 → `unspecified-high`
- **Wave 5**: 5 tasks — T22-T23 → `unspecified-high`; T24-T25 → `deep`; T26 → `quick`
- **FINAL**: 4 tasks — F1 → `oracle`; F2-F3 → `unspecified-high`; F4 → `deep`

**Total**: 38 implementation tasks + 4 verification tasks = 42 tasks

---

## TODOs

> Implementation + Test = ONE Task. Never separate.
> EVERY task MUST have: Recommended Agent Profile + Parallelization info + QA Scenarios.

- [x] 1. Audit All Type Violations ✅ COMPLETE

**What to do**:
- Run comprehensive grep for `as any`, `@ts-expect-error`, `@ts-ignore` across entire codebase
- Create inventory: file path, line number, severity (critical/high/medium/low)
- Classify by impact: critical (gameplay/wallet), high (WebSocket/auth), medium (stores), low (config)
- Output: `.sisyphus/drafts/type-violations-inventory.md`

**Must NOT do**:
- DO NOT fix violations yet — only inventory
- DO NOT modify any files
- DO NOT skip test files (they need fixing too, but lower priority)

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Search and documentation task, no code changes
- **Skills**: []
- **Skills Evaluated but Omitted**: `git-master` — no git operations needed

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1 (with Tasks 2-6)
- **Blocks**: Tasks 2-6 (they need the inventory)
- **Blocked By**: None (can start immediately)

**References**:
- `packages/core/db/tables/types.ts` — Provider response types (~50 any fields)
- `packages/api/modules/gameplay/spin.handler.ts` — Lines 99, 172, 225-226, 233
- `packages/api/ws.router.ts` — Lines 85, 339, 342-365
- `packages/api/orpc.router.ts` — Line 32
- `apps/client/src/stores/*.ts` — Multiple stores

**Acceptance Criteria**:
- [ ] Inventory file created at `.sisyphus/drafts/type-violations-inventory.md`
- [ ] All violations cataloged with file:line and severity
- [ ] Total count matches or exceeds Metis finding (219+)

**QA Scenarios**:
```
Scenario: Verify inventory completeness
Tool: Bash (grep)
Preconditions: Inventory file exists
Steps:
  1. grep -r "as any" --include="*.ts" | wc -l
  2. Compare count to inventory total
Expected Result: grep count >= inventory total
Failure Indicators: Inventory count > grep count (missed files)
Evidence: .sisyphus/evidence/task-01-inventory-complete.txt

Scenario: Verify severity classification
Tool: Bash (grep)
Preconditions: Inventory file exists
Steps:
  1. grep -c "severity: critical" inventory.md
  2. Verify gameplay/wallet files marked critical
Expected Result: Critical violations in spin.handler.ts, wallet.service.ts
Failure Indicators: Critical files marked medium/low
Evidence: .sisyphus/evidence/task-01-severity-check.txt
```

**Commit**: NO — draft file only

---

- [x] 2. Fix spin.handler.ts Types ✅ COMPLETE

**What to do**:
- Define proper union types for spin request bodies (RedTigerSpinRequest | RelaxSpinRequest | HacksawBetRequest)
- Replace `as any` casts on lines 99, 172, 225-226, 233 with proper type guards
- Add discriminated union for provider-specific response handling
- Ensure wager extraction is type-safe

**Must NOT do**:
- DO NOT change spin processing logic — only type annotations
- DO NOT add new validation (use existing Zod schemas)
- DO NOT break existing tests

**Recommended Agent Profile**:
- **Category**: `deep`
- Reason: Complex type inference, requires understanding of provider protocols
- **Skills**: [`typescript-expert`]
- `typescript-expert`: Advanced type-level programming for union types and guards
- **Skills Evaluated but Omitted**: `git-master` — will be used in commit phase

**Parallelization**:
- **Can Run In Parallel**: NO — depends on Task 1 inventory
- **Parallel Group**: Wave 1 (sequential after Task 1)
- **Blocks**: Tasks 15-16 (WebSocket handlers that call spin handler)
- **Blocked By**: Task 1 (inventory)

**References**:
- `packages/api/modules/gameplay/spin.handler.ts:1-317` — Full file
- `packages/api/modules/providers/hacksaw/schema.ts` — HacksawBetRequest type
- `packages/api/modules/providers/relax/schema.ts` — RelaxSpinRequest type
- `packages/api/modules/providers/redtiger/schema.ts` — RedTigerSpinRequest, RedTigerSettingsRequest types

**Implementation Details** (from analysis):

**Fix 1 - Line 87-104 (getWagerAmount function)**:
```typescript
// BEFORE: function getWagerAmount(body: any, provider: string): number
// AFTER:
function getWagerAmount(
  body: RedTigerSpinRequest | RelaxSpinRequest | HacksawBetRequest,
  provider: string
): number {
  if (provider === "hacksaw") {
    const bets = (body as HacksawBetRequest).bets;
    return (Array.isArray(bets) && bets[0]) ? Number(bets[0].betAmount || 0) : 0;
  }

  if (provider === "relax") {
    return Number((body as RelaxSpinRequest).ba || 0);
  }

  if (provider === "redtiger") {
    // Handle both flat RedTigerSpinRequest.stake and wrapped RedTigerSettingsRequest.data.stake
    const redTigerBody = body as RedTigerSpinRequest | RedTigerSettingsRequest;
    const stake = "data" in redTigerBody && redTigerBody.data
      ? redTigerBody.data.stake
      : (redTigerBody as RedTigerSpinRequest).stake;
    return Number(stake || 0);
  }

  return Number((body as Record<string, unknown>).wagerAmount || 0);
}
```

**Fix 2 - Line 170-173 (getFallback in callProviderApi)**:
CRITICAL BUG: The code accesses `.response` but the DB row has `.responseData`.
```typescript
// BEFORE:
const getFallback = async () => {
  const zw = await getZeroWinFallback();
  return (zw as any)?.response || null;
};

// AFTER:
const getFallback = async () => {
  const zw = await getZeroWinFallback();
  if (!zw) return null;
  // DB row has responseData field (jsonb), not response
  return (zw as typeof providerResponses.$inferSelect).responseData ?? null;
};
```

**Fix 3 - Lines 218-226 (relax branch in processResponseOutcome)**:
```typescript
// BEFORE:
const res = result as RelaxGamingResponse;
(res as any).sessionid = req.sid;
(res as any).sid = req.sid;

// AFTER:
const res = result as RelaxGamingResponse & { sessionid?: string; sid?: string };
res.sessionid = req.sid;
res.sid = req.sid;
```

**Fix 4 - Lines 231-235 (redtiger branch)**:
```typescript
// BEFORE:
const req = body as any;
let gameName = req.gameId || req.data?.gameId || "";
if (gameName && !gameName.endsWith("RTG")) gameName += "RTG";

// AFTER:
const req = body as RedTigerSpinRequest | RedTigerSettingsRequest;
const gameName = "data" in req && req.data
  ? (req.data.gameId || "")
  : ((body as RedTigerSpinRequest).gameId || "");
let normalizedGameName = gameName;
if (normalizedGameName && !normalizedGameName.endsWith("RTG")) normalizedGameName += "RTG";
// Then use normalizedGameName throughout the rest of the block
```

**Acceptance Criteria**:
- [ ] Zero `as any` in spin.handler.ts
- [ ] `bun run typecheck` passes
- [ ] All existing tests pass: `bun test packages/api/modules/gameplay/`

**QA Scenarios**:
```
Scenario: Verify type safety in spin handler
Tool: Bash (grep + typecheck)
Preconditions: Changes applied
Steps:
1. grep -n "as any" packages/api/modules/gameplay/spin.handler.ts
2. bun run typecheck 2>&1 | grep -c "error"
Expected Result: grep returns 0 matches; typecheck returns 0 errors
Failure Indicators: Any remaining `as any` or type errors
Evidence: .sisyphus/evidence/task-02-spin-types.txt

Scenario: Verify wager extraction correctness
Tool: Bash (bun test)
Preconditions: Changes applied
Steps:
1. bun test packages/api/modules/gameplay/
2. Check test output for failures
Expected Result: All tests pass
Failure Indicators: Any test failures related to spin processing
Evidence: .sisyphus/evidence/task-02-spin-tests.txt
```

**Commit**: YES
- Message: `fix(gameplay): replace as any casts with proper types in spin.handler`
- Files: `packages/api/modules/gameplay/spin.handler.ts`
- Pre-commit: `bun run typecheck && bun test packages/api/modules/gameplay/`

---

- [x] 3. Fix ws.router.ts Types ✅ COMPLETE

**What to do**:
- Replace `(req as any).raw` on line 72 with proper Request handling
- Remove unnecessary `ws as any` casts (ws is already `ServerWebSocket<WebSocketData>`)
- Cast `message` to `string | Buffer` for handler compatibility
- Remove commented-out dead code with `as any` casts (lines 183, 330, 352)

**Must NOT do**:
- DO NOT change WebSocket upgrade logic
- DO NOT modify message handling behavior
- DO NOT break existing WebSocket connections

**Recommended Agent Profile**:
- **Category**: `deep`
- Reason: WebSocket type safety requires understanding of Bun's WS API and game protocols
- **Skills**: [`typescript-expert`]
- `typescript-expert`: Complex union types for WebSocket message discrimination
- **Skills Evaluated but Omitted**: `git-master` — commit phase only

**Parallelization**:
- **Can Run In Parallel**: NO — depends on Task 1
- **Parallel Group**: Wave 1 (sequential after Task 1)
- **Blocks**: Tasks 12-14 (WebSocket message type definitions)
- **Blocked By**: Task 1 (inventory)

**References**:
- `packages/api/ws.router.ts:1-380` — Full file
- `packages/api/types/websocket.ts` — Consolidated WebSocketData type (from Task 5)
- `packages/api/modules/providers/nolimit/nolimit.handler.ts` — Message handling patterns
- `packages/api/modules/providers/netgame/netgame.handler.ts` — Message handling patterns

**Implementation Details** (from analysis):

**Fix 1 - Line 72 (upgrade method)**:
Bun's `Server.upgrade()` accepts `Request` directly. The `.raw` property is non-standard.
```typescript
// BEFORE:
const rawReq = (req as any).raw || req;
const success = server.upgrade(rawReq, { ... });

// AFTER:
// Bun's server.upgrade() accepts standard Request directly
const success = server.upgrade(req, { ... });
```

**Fix 2 - Line 183 (commented code)**:
Remove the commented-out line entirely:
```typescript
// DELETE THIS LINE:
// const rawReq = (req as any).raw || req;
```

**Fix 3 - Line 326 (nolimitService.message)**:
The handler's `message` is `string | ArrayBuffer | Uint8Array`, but nolimitService expects `string | Buffer`.
```typescript
// BEFORE:
nolimitService.message(ws, message as any);

// AFTER:
nolimitService.message(ws, message as string | Buffer);
```

**Fix 4 - Lines 329-330 (netgameHandler.message)**:
`ws` is already `ServerWebSocket<WebSocketData>` — no cast needed.
```typescript
// BEFORE:
netgameHandler.message(ws as any, message as any);
//netgameLocalHandler.message(ws as any, message as any);

// AFTER:
netgameHandler.message(ws, message as string | Buffer);
// Remove the commented line entirely
```

**Fix 5 - Lines 351-352 (netgameHandler.close)**:
`ws` is already `ServerWebSocket<WebSocketData>` — no cast needed.
```typescript
// BEFORE:
netgameHandler.close(ws as any);
//netgameLocalHandler.close(ws as any);

// AFTER:
netgameHandler.close(ws);
// Remove the commented line entirely
```

**Type Compatibility Note**:
Bun's `Buffer` extends `Uint8Array`, so `ArrayBuffer | Uint8Array` is compatible with `Buffer` at runtime. The `as string | Buffer` cast is safe.

**Acceptance Criteria**:
- [ ] Zero `as any` in ws.router.ts (including commented lines)
- [ ] Proper WebSocketData type from Task 5 used
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Verify WebSocket type safety
Tool: Bash (grep + typecheck)
Preconditions: Changes applied
Steps:
1. grep -n "as any" packages/api/ws.router.ts
2. bun run typecheck 2>&1 | grep "ws.router"
Expected Result: grep returns 0 matches; no type errors in ws.router
Failure Indicators: Any remaining `as any`
Evidence: .sisyphus/evidence/task-03-ws-types.txt

Scenario: Verify WebSocket upgrade still works
Tool: Bash (bun test)
Preconditions: Changes applied
Steps:
1. bun test packages/api/e2e/game-flow.e2e.test.ts
Expected Result: WebSocket tests pass
Failure Indicators: Connection failures or type errors in upgrade path
Evidence: .sisyphus/evidence/task-03-ws-upgrade.txt
```

**Commit**: YES
- Message: `fix(ws): replace as any casts with proper WebSocket types`
- Files: `packages/api/ws.router.ts`
- Pre-commit: `bun run typecheck`

---

- [x] 4. Fix orpc.router.ts Types ✅ COMPLETE

**What to do**:
- Replace `(err as any).status` on line 32 with proper ORPCError status access
- Verify error handling middleware has correct types

**Must NOT do**:
- DO NOT change error response format
- DO NOT modify procedure definitions

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Single-line fix, straightforward type correction
- **Skills**: []
- **Skills Evaluated but Omitted**: `typescript-expert` — overkill for single line

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1 (with Tasks 1-3, 5-6)
- **Blocks**: None
- **Blocked By**: None

**References**:
- `packages/api/orpc.router.ts:29-35` — Error handler
- `@orpc/server` — ORPCError type definition

**Acceptance Criteria**:
- [ ] Zero `as any` in orpc.router.ts
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Verify error handler type safety
Tool: Bash (grep + typecheck)
Preconditions: Changes applied
Steps:
  1. grep -n "as any" packages/api/orpc.router.ts
  2. bun run typecheck
Expected Result: grep returns 0 matches; typecheck passes
Failure Indicators: Any remaining `as any`
Evidence: .sisyphus/evidence/task-04-orpc-types.txt
```

**Commit**: YES (groups with Task 2)
- Message: `fix(api): replace as any cast in error handler`
- Files: `packages/api/orpc.router.ts`
- Pre-commit: `bun run typecheck`

---

- [x] 5. Consolidate WebSocketData Interface ✅ COMPLETE

**What to do**:
- Search for all `WebSocketData` interface definitions
- Create single source of truth in `packages/api/types/websocket.ts`
- Update all imports to use consolidated interface
- Ensure interface matches actual ws.router.ts usage

**Must NOT do**:
- DO NOT change interface structure (backward compatible only)
- DO NOT break existing WebSocket connections

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Interface consolidation, no complex logic
- **Skills**: [`typescript-expert`]
- `typescript-expert`: Proper module augmentation and type exports
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1 (with Tasks 1-4, 6)
- **Blocks**: Task 3 (ws.router.ts needs consolidated type)
- **Blocked By**: None

**References**:
- `packages/api/ws.router.ts:19-32` — Current WebSocketData definition
- Use grep to find all other definitions

**Acceptance Criteria**:
- [ ] Single `WebSocketData` interface in `packages/api/types/websocket.ts`
- [ ] All files import from consolidated location
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Verify interface consolidation
Tool: Bash (grep)
Preconditions: Changes applied
Steps:
  1. grep -r "interface WebSocketData" packages/ apps/
  2. Verify single result
Expected Result: Only 1 interface definition found
Failure Indicators: Multiple interface definitions
Evidence: .sisyphus/evidence/task-05-interface-consolidated.txt

Scenario: Verify imports updated
Tool: Bash (grep)
Preconditions: Changes applied
Steps:
  1. grep -r "from.*websocket" packages/api/
  2. Verify all WebSocketData imports use new location
Expected Result: All imports from packages/api/types/websocket.ts
Failure Indicators: Imports from old locations
Evidence: .sisyphus/evidence/task-05-imports-updated.txt
```

**Commit**: YES
- Message: `refactor(api): consolidate WebSocketData interface`
- Files: `packages/api/types/websocket.ts`, updated imports
- Pre-commit: `bun run typecheck`

---

- [x] 6. Fix Provider Response Types in tables/types.ts ✅ COMPLETE

**What to do**:
- Replace ~50 `any` fields in provider response type definitions
- Create proper interfaces for HacksawSpinResponse, RedtigerSpinResponse, RelaxGamingResponse, etc.
- Ensure types match actual API responses from providers
- Add JSDoc comments for field descriptions

**Must NOT do**:
- DO NOT change database schema — these are response types, not table types
- DO NOT break existing logging service mappings
- DO NOT add fields not present in actual responses

**Recommended Agent Profile**:
- **Category**: `deep`
- Reason: Requires understanding of multiple provider API responses
- **Skills**: [`typescript-expert`]
- `typescript-expert`: Complex nested type definitions
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1 (with Tasks 1-5)
- **Blocks**: None (types used by logging, but logging will be updated in Wave 2)
- **Blocked By**: None

**References**:
- `packages/core/db/tables/types.ts` — Provider response types
- `packages/api/utils/logging.ts:14-49` — Raw response type comments
- Provider API documentation (external)

**Acceptance Criteria**:
- [ ] Zero `any` in provider response type definitions
- [ ] All response fields properly typed
- [ ] `bun run typecheck` passes
- [ ] Logging service still compiles

**QA Scenarios**:
```
Scenario: Verify provider response type safety
Tool: Bash (grep + typecheck)
Preconditions: Changes applied
Steps:
  1. grep -n ": any" packages/core/db/tables/types.ts
  2. bun run typecheck
Expected Result: grep returns 0 matches; typecheck passes
Failure Indicators: Any remaining `: any` in types
Evidence: .sisyphus/evidence/task-06-provider-types.txt

Scenario: Verify logging service compatibility
Tool: Bash (typecheck)
Preconditions: Changes applied
Steps:
  1. bun run typecheck packages/api/utils/logging.ts
Expected Result: No type errors in logging service
Failure Indicators: Type mismatches in logging methods
Evidence: .sisyphus/evidence/task-06-logging-compat.txt
```

**Commit**: YES
- Message: `fix(core): replace any with proper types in provider response types`
- Files: `packages/core/db/tables/types.ts`
- Pre-commit: `bun run typecheck`

---

## Wave 1B: Auth + Core Type Fixes

- [ ] 27. Fix auth/index.ts Types

**What to do**:
- Fix `(newUser as any).referralCode` on line 109 — use proper type assertion
- Fix `hookResults.vipInfo as any` on line 370 — define proper VIP info type

**Must NOT do**:
- DO NOT change auth logic — only type annotations
- DO NOT break existing auth flows

**Recommended Agent Profile**:
- **Category**: `deep`
- Reason: Auth module is security-critical, requires careful type handling
- **Skills**: [`typescript-expert`, `better-auth-best-practices`]
- `typescript-expert`: Type assertions and proper typing
- `better-auth-best-practices`: Auth-specific type patterns

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1B (with Tasks 28-29)
- **Blocks**: None
- **Blocked By**: Wave 1 complete

**References**:
- `packages/core/auth/index.ts:109` — referralCode access
- `packages/core/auth/index.ts:370` — vipInfo cast

**Acceptance Criteria**:
- [ ] Zero `as any` in auth/index.ts
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Verify auth type safety
Tool: Bash (grep)
Steps:
1. grep -n "as any" packages/core/auth/index.ts
Expected Result: 0 matches
Evidence: .sisyphus/evidence/task-27-auth-types.txt
```

**Commit**: YES
- Message: `fix(auth): replace as any casts with proper types`
- Files: `packages/core/auth/index.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 28. Fix core/db/cache/shutdown.ts Types

**What to do**:
- Fix `useDatabase() as any` on line 145 — use proper database type

**Must NOT do**:
- DO NOT change shutdown logic

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Single-line fix
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1B (with Tasks 27, 29)
- **Blocks**: None
- **Blocked By**: Wave 1 complete

**References**:
- `packages/core/db/cache/shutdown.ts:145`

**Acceptance Criteria**:
- [ ] Zero `as any` in shutdown.ts
- [ ] `bun run typecheck` passes

**Commit**: YES
- Message: `fix(cache): replace as any cast with proper database type`
- Files: `packages/core/db/cache/shutdown.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 29. Fix server/src/main.ts Types

**What to do**:
- Fix `(session.user.activeWallet as any).creditBalance` on line 174
- Use proper wallet type with optional creditBalance

**Must NOT do**:
- DO NOT change server startup logic

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Single-line fix
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1B (with Tasks 27-28)
- **Blocks**: None
- **Blocked By**: Wave 1 complete

**References**:
- `apps/server/src/main.ts:174`

**Acceptance Criteria**:
- [ ] Zero `as any` in main.ts
- [ ] `bun run typecheck` passes

**Commit**: YES
- Message: `fix(server): replace as any cast with proper wallet type`
- Files: `apps/server/src/main.ts`
- Pre-commit: `bun run typecheck`

---

## Wave 1C: Vue Stores Type Fixes

- [ ] 30. Fix user.store.ts Types

**What to do**:
- Fix `(response as any).avatar` on line 146
- Fix `(e as any).code` and `(e as any).details` on lines 292-293
- Fix `{ cashtag } as any` and `{ cashtagName } as any` on lines 306, 312

**Must NOT do**:
- DO NOT change store logic — only type annotations
- DO NOT break existing user operations

**Recommended Agent Profile**:
- **Category**: `deep`
- Reason: Multiple type assertions in user store
- **Skills**: [`typescript-expert`, `vue-best-practices`]
- `typescript-expert`: Type guards for error handling
- `vue-best-practices`: Vue 3 store patterns

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1C (with Tasks 31-35)
- **Blocks**: None
- **Blocked By**: Wave 1B complete

**References**:
- `apps/client/src/stores/user.store.ts:146, 292-293, 306, 312`

**Acceptance Criteria**:
- [ ] Zero `as any` in user.store.ts
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Verify user store type safety
Tool: Bash (grep)
Steps:
1. grep -n "as any" apps/client/src/stores/user.store.ts
Expected Result: 0 matches
Evidence: .sisyphus/evidence/task-30-user-store-types.txt
```

**Commit**: YES
- Message: `fix(client): replace as any casts in user.store`
- Files: `apps/client/src/stores/user.store.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 31. Fix auth.store.ts Types

**What to do**:
- Fix `user as any as UserWithRelations` on line 160 — use proper type assertion
- Fix `operator as any` on line 161 — use proper operator type

**Must NOT do**:
- DO NOT change auth store logic

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Two type assertions
- **Skills**: [`vue-best-practices`]

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1C (with Tasks 30, 32-35)
- **Blocks**: None
- **Blocked By**: Wave 1B complete

**References**:
- `apps/client/src/stores/auth.store.ts:160-161`

**Acceptance Criteria**:
- [ ] Zero `as any` in auth.store.ts
- [ ] `bun run typecheck` passes

**Commit**: YES
- Message: `fix(client): replace as any casts in auth.store`
- Files: `apps/client/src/stores/auth.store.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 32. Fix game.store.ts Types

**What to do**:
- Fix `response as any as BetLog[]` on line 312 — use proper type assertion

**Must NOT do**:
- DO NOT change game store logic

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Single type assertion
- **Skills**: [`vue-best-practices`]

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1C (with Tasks 30-31, 33-35)
- **Blocks**: None
- **Blocked By**: Wave 1B complete

**References**:
- `apps/client/src/stores/game.store.ts:312`

**Acceptance Criteria**:
- [ ] Zero `as any` in game.store.ts
- [ ] `bun run typecheck` passes

**Commit**: YES
- Message: `fix(client): replace as any cast in game.store`
- Files: `apps/client/src/stores/game.store.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 33. Fix transaction.store.ts Types

**What to do**:
- Fix `response.data as any` on line 305 — use proper type assertion

**Must NOT do**:
- DO NOT change transaction store logic

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Single type assertion
- **Skills**: [`vue-best-practices`]

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1C (with Tasks 30-32, 34-35)
- **Blocks**: None
- **Blocked By**: Wave 1B complete

**References**:
- `apps/client/src/stores/transaction.store.ts:305`

**Acceptance Criteria**:
- [ ] Zero `as any` in transaction.store.ts
- [ ] `bun run typecheck` passes

**Commit**: YES
- Message: `fix(client): replace as any cast in transaction.store`
- Files: `apps/client/src/stores/transaction.store.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 34. Fix stream.store.ts Types

**What to do**:
- Fix `event.type as any` on line 51 — use proper event type union
- Fix `typedEvent.data as any` on line 186 — use proper data type

**Must NOT do**:
- DO NOT change stream store logic

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Two type assertions
- **Skills**: [`vue-best-practices`]

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1C (with Tasks 30-33, 35)
- **Blocks**: None
- **Blocked By**: Wave 1B complete

**References**:
- `apps/client/src/stores/stream.store.ts:51, 186`

**Acceptance Criteria**:
- [ ] Zero `as any` in stream.store.ts
- [ ] `bun run typecheck` passes

**Commit**: YES
- Message: `fix(client): replace as any casts in stream.store`
- Files: `apps/client/src/stores/stream.store.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 35. Fix vite.config.ts Types

**What to do**:
- Fix 5 `as any` casts for plugin configurations (lines 12, 19, 20, 48, 61)
- Use proper Vite plugin type assertions

**Must NOT do**:
- DO NOT change build configuration behavior

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Configuration file, straightforward type fixes
- **Skills**: [`typescript-expert`]

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1C (with Tasks 30-34)
- **Blocks**: None
- **Blocked By**: Wave 1B complete

**References**:
- `apps/client/vite.config.ts:12, 19, 20, 48, 61`

**Acceptance Criteria**:
- [ ] Zero `as any` in vite.config.ts
- [ ] `bun run typecheck` passes
- [ ] Build still works: `bun run build`

**Commit**: YES
- Message: `fix(client): replace as any casts in vite.config`
- Files: `apps/client/vite.config.ts`
- Pre-commit: `bun run typecheck && bun run build`

---

## Wave 1D: Simulator + Seed Scripts

- [ ] 36. Fix simulator/seeder.ts Types

**What to do**:
- Fix 13 `as any` casts for batch insert and buffer operations (lines 213, 236, 249, 288-292, 352, 369, 393-394, 415)
- Use proper Drizzle table types and BatchBuffer generics

**Must NOT do**:
- DO NOT change seeder logic
- DO NOT break historical simulation

**Recommended Agent Profile**:
- **Category**: `deep`
- Reason: Multiple complex type assertions in batch operations
- **Skills**: [`typescript-expert`, `drizzle-orm`]
- `typescript-expert`: Generic type parameters
- `drizzle-orm`: Drizzle table type inference

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1D (with Tasks 37-38)
- **Blocks**: None
- **Blocked By**: Wave 1C complete

**References**:
- `apps/simulator/src/historical/seeder.ts` — Multiple lines

**Acceptance Criteria**:
- [ ] Zero `as any` in seeder.ts
- [ ] `bun run typecheck` passes

**Commit**: YES
- Message: `fix(simulator): replace as any casts with proper Drizzle types`
- Files: `apps/simulator/src/historical/seeder.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 37. Fix seed/bot.ts Types

**What to do**:
- Fix `.filter((b: any) => ...)` on line 185 — use proper bot type

**Must NOT do**:
- DO NOT change bot logic

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Single type assertion
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1D (with Tasks 36, 38)
- **Blocks**: None
- **Blocked By**: Wave 1C complete

**References**:
- `apps/server/scripts/seed/bot.ts:185`

**Acceptance Criteria**:
- [ ] Zero `as any` in bot.ts
- [ ] `bun run typecheck` passes

**Commit**: YES
- Message: `fix(seed): replace as any cast in bot.ts`
- Files: `apps/server/scripts/seed/bot.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 38. Fix seed/validation.ts Types

**What to do**:
- Fix `})) as any[]` on line 79 — use proper validation type

**Must NOT do**:
- DO NOT change validation logic

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Single type assertion
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1D (with Tasks 36-37)
- **Blocks**: None
- **Blocked By**: Wave 1C complete

**References**:
- `apps/server/scripts/seed/validation.ts:79`

**Acceptance Criteria**:
- [ ] Zero `as any` in validation.ts
- [ ] `bun run typecheck` passes

**Commit**: YES
- Message: `fix(seed): replace as any cast in validation.ts`
- Files: `apps/server/scripts/seed/validation.ts`
- Pre-commit: `bun run typecheck`

---

## Wave 2: Logging Infrastructure

- [ ] 7. Extend Logger with Levels and Environment Control

**What to do**:
- Add log levels: debug, info, warn, error (with proper severity)
- Add `LOG_LEVEL` environment variable support
- Add JSON format option for production (`LOG_FORMAT=json`)
- Create logger middleware for request context (requestId, userId, operation)
- Update logger initialization in server startup

**Must NOT do**:
- DO NOT change existing log method signatures (backward compatible)
- DO NOT remove current logging functionality
- DO NOT add external dependencies (use Bun-native approaches)

**Recommended Agent Profile**:
- **Category**: `unspecified-high`
- Reason: Infrastructure change affecting entire codebase
- **Skills**: [`bun-development`]
- `bun-development`: Bun-native environment variable handling and server integration
- **Skills Evaluated but Omitted**: `typescript-expert` — straightforward typing

**Parallelization**:
- **Can Run In Parallel**: NO — foundation for Wave 2
- **Parallel Group**: Wave 2 (first task)
- **Blocks**: Tasks 8-11 (all logging replacements)
- **Blocked By**: Wave 1 complete

**References**:
- `packages/api/utils/logger.ts` — Current logger (if exists, or create)
- `packages/core/config/server.env.ts` — Add LOG_LEVEL and LOG_FORMAT
- `apps/server/src/main.ts` — Logger initialization

**Acceptance Criteria**:
- [ ] Logger has debug/info/warn/error methods
- [ ] LOG_LEVEL env var controls output
- [ ] LOG_FORMAT=json produces structured logs
- [ ] Request context middleware captures userId/requestId
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Verify log level filtering
Tool: Bash (env + run)
Preconditions: Logger extended
Steps:
  1. LOG_LEVEL=warn bun run dev:server &
  2. Make API request
  3. Check logs for debug/info messages
Expected Result: Only warn/error logs appear
Failure Indicators: Debug logs visible when LOG_LEVEL=warn
Evidence: .sisyphus/evidence/task-07-log-level.txt

Scenario: Verify JSON format output
Tool: Bash (env + run)
Preconditions: Logger extended
Steps:
  1. LOG_FORMAT=json bun run dev:server &
  2. Make API request
  3. Check log output format
Expected Result: Logs are valid JSON with level, message, timestamp fields
Failure Indicators: Logs are plain text when LOG_FORMAT=json
Evidence: .sisyphus/evidence/task-07-json-format.txt
```

**Commit**: YES
- Message: `feat(logging): add log levels and environment control`
- Files: `packages/api/utils/logger.ts`, `packages/core/config/server.env.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 8. Replace console.* in packages/api

**What to do**:
- Replace all `console.log`, `console.error`, `console.warn`, `console.info` in packages/api
- Use appropriate log levels (error for errors, warn for warnings, info for general, debug for development)
- Preserve log message content and context
- Update spin.handler.ts logging calls

**Must NOT do**:
- DO NOT change log message content
- DO NOT remove logs entirely
- DO NOT break error tracking

**Recommended Agent Profile**:
- **Category**: `unspecified-high`
- Reason: Large-scale replacement across many files
- **Skills**: []
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 2 (with Tasks 9-11)
- **Blocks**: None
- **Blocked By**: Task 7 (logger must be ready)

**References**:
- `packages/api/modules/gameplay/spin.handler.ts:124, 156, 176, 186` — Console calls
- `packages/api/utils/logging.ts` — Already uses logger, but check for console

**Acceptance Criteria**:
- [ ] Zero `console.*` in packages/api (except test files)
- [ ] All logs use appropriate levels
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Verify console removal in packages/api
Tool: Bash (grep)
Preconditions: Changes applied
Steps:
  1. grep -r "console\.\(log\|error\|warn\|info\)" packages/api --include="*.ts" --exclude-dir=e2e
Expected Result: grep returns 0 matches (excluding test files)
Failure Indicators: Any remaining console.* calls
Evidence: .sisyphus/evidence/task-08-api-console-removed.txt

Scenario: Verify log output still appears
Tool: Bash (run + grep)
Preconditions: Changes applied
Steps:
  1. bun run dev:server &
  2. Make gameplay request
  3. Check logs for provider API call message
Expected Result: "[Gameplay] Calling ..." message appears in logs
Failure Indicators: No gameplay logs visible
Evidence: .sisyphus/evidence/task-08-logs-visible.txt
```

**Commit**: YES
- Message: `refactor(api): replace console with structured logger`
- Files: All packages/api files with console.*
- Pre-commit: `bun run typecheck`

---

- [ ] 9. Replace console.* in packages/core

**What to do**:
- Replace all `console.*` in packages/core
- Focus on config/server.env.ts error logging (lines 90-93)
- Use logger from packages/api (import properly)

**Must NOT do**:
- DO NOT change error handling behavior
- DO NOT suppress validation errors

**Recommended Agent Profile**:
- **Category**: `unspecified-high`
- Reason: Core package logging standardization
- **Skills**: []
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 2 (with Tasks 8, 10-11)
- **Blocks**: None
- **Blocked By**: Task 7

**References**:
- `packages/core/config/server.env.ts:90-93` — Console.error in validation
- `packages/core/db/cache/shutdown.ts:145` — Console usage

**Acceptance Criteria**:
- [ ] Zero `console.*` in packages/core (excluding test files)
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Verify console removal in packages/core
Tool: Bash (grep)
Preconditions: Changes applied
Steps:
  1. grep -r "console\.\(log\|error\|warn\)" packages/core --include="*.ts"
Expected Result: grep returns 0 matches
Failure Indicators: Any remaining console.* calls
Evidence: .sisyphus/evidence/task-09-core-console-removed.txt

Scenario: Verify env validation errors still logged
Tool: Bash (run)
Preconditions: Changes applied
Steps:
  1. Set invalid DATABASE_URL
  2. Run server startup
  3. Check for error message
Expected Result: Validation error appears in logs
Failure Indicators: No error message when env invalid
Evidence: .sisyphus/evidence/task-09-env-error.txt
```

**Commit**: YES (groups with Task 8)
- Message: `refactor(core): replace console with structured logger`
- Files: `packages/core/config/server.env.ts`, others
- Pre-commit: `bun run typecheck`

---

- [ ] 10. Replace console.* in apps/server/scripts

**What to do**:
- Replace `console.*` in seed scripts and simulator
- Use appropriate log levels for simulation progress messages
- Preserve verbose output for development

**Must NOT do**:
- DO NOT remove progress reporting
- DO NOT change simulation output format drastically

**Recommended Agent Profile**:
- **Category**: `unspecified-low`
- Reason: Scripts are development/seed tools, not production code
- **Skills**: []
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 2 (with Tasks 8-9, 11)
- **Blocks**: None
- **Blocked By**: Task 7

**References**:
- `apps/server/scripts/seed/main.ts` — Multiple console calls
- `apps/server/scripts/seed/error.ts` — Error logging
- `apps/server/scripts/seed/validation.ts` — Validation output

**Acceptance Criteria**:
- [ ] Zero `console.*` in apps/server/scripts
- [ ] Simulation progress still visible
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Verify console removal in scripts
Tool: Bash (grep)
Preconditions: Changes applied
Steps:
  1. grep -r "console\.\(log\|error\|warn\)" apps/server/scripts --include="*.ts"
Expected Result: grep returns 0 matches
Failure Indicators: Any remaining console.* calls
Evidence: .sisyphus/evidence/task-10-scripts-console-removed.txt

Scenario: Verify simulation output preserved
Tool: Bash (run)
Preconditions: Changes applied
Steps:
  1. Run seed script briefly
  2. Check for progress messages
Expected Result: "Simulation Complete" or similar message appears
Failure Indicators: No output from simulation
Evidence: .sisyphus/evidence/task-10-simulation-output.txt
```

**Commit**: YES (groups with Tasks 8-9)
- Message: `refactor(scripts): replace console with structured logger`
- Files: `apps/server/scripts/seed/*.ts`, `apps/simulator/src/**/*.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 11. Add Request Context Middleware

**What to do**:
- Create Hono middleware that captures requestId, userId, operation
- Attach context to logger for structured logging
- Apply middleware to all API routes

**Must NOT do**:
- DO NOT change existing request handling
- DO NOT add performance overhead

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Standard Hono middleware pattern
- **Skills**: [`hono`]
- `hono`: Hono middleware best practices and context management
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 2 (with Tasks 8-10)
- **Blocks**: None
- **Blocked By**: Task 7

**References**:
- `apps/server/src/main.ts` — Middleware registration
- `packages/api/libs/context.ts` — Existing context handling

**Acceptance Criteria**:
- [ ] Middleware captures requestId (from header or generated)
- [ ] userId attached when authenticated
- [ ] Logger context includes request info
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Verify request ID in logs
Tool: Bash (run + grep)
Preconditions: Middleware applied
Steps:
  1. bun run dev:server &
  2. Make API request without requestId header
  3. Check logs for requestId
Expected Result: Each request has unique requestId in logs
Failure Indicators: No requestId in log output
Evidence: .sisyphus/evidence/task-11-request-id.txt

Scenario: Verify userId context when authenticated
Tool: Bash (run + grep)
Preconditions: Middleware applied
Steps:
  1. Make authenticated request
  2. Check logs for userId
Expected Result: userId appears in log context
Failure Indicators: No userId in logs for authenticated requests
Evidence: .sisyphus/evidence/task-11-user-context.txt
```

**Commit**: YES
- Message: `feat(api): add request context logging middleware`
- Files: `packages/api/middleware/request-context.ts`, `apps/server/src/main.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 12. Define WebSocket Message Interfaces

**What to do**:
- Create typed interfaces for all WebSocket message types
- Separate by game: fish game, blackjack, nolimit, netgame
- Define inbound (client → server) and outbound (server → client) message shapes
- Include all fields from existing message handling

**Must NOT do**:
- DO NOT change message format (backward compatible only)
- DO NOT omit fields that exist in current implementation

**Recommended Agent Profile**:
- **Category**: `unspecified-high`
- Reason: Critical for WebSocket type safety, many message types
- **Skills**: [`typescript-expert`]
- `typescript-expert`: Complex discriminated unions for message types
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: NO — foundation for type guards
- **Parallel Group**: Wave 3 (first task)
- **Blocks**: Tasks 13-16
- **Blocked By**: Task 5 (WebSocketData consolidated), Task 3 (ws.router types)

**References**:
- `packages/api/ws.router.ts` — Current message handling
- `packages/api/modules/providers/netgame/netgame.types.ts` — Existing types
- `packages/core/events/types.ts:346-371` — Fish game event payloads

**Acceptance Criteria**:
- [ ] All message types defined with TypeScript interfaces
- [ ] Inbound/outbound separated
- [ ] Discriminated union with `type` field
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Verify message type coverage
Tool: Bash (grep + typecheck)
Preconditions: Interfaces defined
Steps:
  1. grep -r "message.type" packages/api/modules/ --include="*.ts"
  2. Verify all message types have corresponding interface
Expected Result: All message.type values have interface definitions
Failure Indicators: Message types without interfaces
Evidence: .sisyphus/evidence/task-12-message-interfaces.txt

Scenario: Verify TypeScript inference
Tool: Bash (typecheck)
Preconditions: Interfaces defined
Steps:
  1. Create test file with message type narrowing
  2. Run typecheck
Expected Result: TypeScript correctly narrows types based on discriminator
Failure Indicators: Type 'any' or union not narrowing
Evidence: .sisyphus/evidence/task-12-type-narrowing.txt
```

**Commit**: YES
- Message: `feat(ws): define typed WebSocket message interfaces`
- Files: `packages/api/types/websocket-messages.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 13. Add Type Guards for Inbound Messages

**What to do**:
- Create type guard functions for each inbound message type
- Use Zod schemas for runtime validation where appropriate
- Integrate with existing message parsing
- Return typed result or validation error

**Must NOT do**:
- DO NOT change message handling logic
- DO NOT add overhead without benefit (skip validation for trusted paths)

**Recommended Agent Profile**:
- **Category**: `unspecified-high`
- Reason: Runtime validation layer for security
- **Skills**: [`typescript-expert`]
- `typescript-expert`: Type guard patterns and Zod integration
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: NO — depends on Task 12
- **Parallel Group**: Wave 3 (after Task 12)
- **Blocks**: Tasks 15-16
- **Blocked By**: Task 12

**References**:
- `packages/api/types/websocket-messages.ts` — Message interfaces
- `packages/api/ws.router.ts:message()` — Message handling entry point

**Acceptance Criteria**:
- [ ] Type guard for each inbound message type
- [ ] Zod schemas for complex validation
- [ ] Guards return `result is InboundMessage` pattern
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Verify type guard narrowing
Tool: Bash (typecheck)
Preconditions: Guards implemented
Steps:
  1. Create test using guard in conditional
  2. Verify TypeScript narrows type
Expected Result: No type errors when using narrowed type
Failure Indicators: 'any' or 'unknown' after guard
Evidence: .sisyphus/evidence/task-13-guard-narrowing.txt

Scenario: Verify invalid message rejection
Tool: Bash (test)
Preconditions: Guards implemented
Steps:
  1. Send malformed WebSocket message
  2. Check for validation error response
Expected Result: Invalid messages rejected with error
Failure Indicators: Malformed messages accepted
Evidence: .sisyphus/evidence/task-13-validation.txt
```

**Commit**: YES
- Message: `feat(ws): add type guards for inbound WebSocket messages`
- Files: `packages/api/utils/websocket-guards.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 14. Add Type Guards for Outbound Messages

**What to do**:
- Create type guards for outbound (server → client) messages
- Ensure messages sent to clients are type-safe
- Validate before sending over WebSocket

**Must NOT do**:
- DO NOT change message format
- DO NOT add latency

**Recommended Agent Profile**:
- **Category**: `unspecified-high`
- Reason: Outbound message validation for client compatibility
- **Skills**: [`typescript-expert`]
- `typescript-expert`: Symmetric type guard patterns
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: NO — depends on Task 12
- **Parallel Group**: Wave 3 (after Task 12, with Task 13)
- **Blocks**: Tasks 15-16
- **Blocked By**: Task 12

**References**:
- `packages/api/types/websocket-messages.ts` — Message interfaces
- Fish game outbound events in handlers

**Acceptance Criteria**:
- [ ] Type guard for each outbound message type
- [ ] Guards used before ws.send()
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Verify outbound message validation
Tool: Bash (grep + typecheck)
Preconditions: Guards implemented
Steps:
  1. grep -r "ws\.send" packages/api/modules/
  2. Verify guards used before send
Expected Result: All ws.send calls use validated messages
Failure Indicators: Unvalidated messages sent to clients
Evidence: .sisyphus/evidence/task-14-outbound-guards.txt
```

**Commit**: YES (groups with Task 13)
- Message: `feat(ws): add type guards for outbound WebSocket messages`
- Files: `packages/api/utils/websocket-guards.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 15. Apply Guards to Nolimit Handler

**What to do**:
- Integrate type guards into nolimit handler message processing
- Replace `message as any` with validated message
- Ensure proper error handling for invalid messages

**Must NOT do**:
- DO NOT change nolimit message handling logic
- DO NOT break existing nolimit game sessions

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Applying existing guards to specific handler
- **Skills**: []
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 3 (with Task 16)
- **Blocks**: None
- **Blocked By**: Tasks 2, 13-14

**References**:
- `packages/api/modules/providers/nolimit/nolimit.handler.ts`
- `packages/api/ws.router.ts:339`

**Acceptance Criteria**:
- [ ] Type guards applied to nolimit message handling
- [ ] `as any` removed from nolimit calls
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Verify nolimit message type safety
Tool: Bash (grep + typecheck)
Preconditions: Guards applied
Steps:
  1. grep -n "as any" packages/api/modules/providers/nolimit/
  2. bun run typecheck
Expected Result: grep returns 0 matches; typecheck passes
Failure Indicators: Any remaining `as any`
Evidence: .sisyphus/evidence/task-15-nolimit-types.txt
```

**Commit**: YES
- Message: `fix(nolimit): apply type guards to WebSocket message handling`
- Files: `packages/api/modules/providers/nolimit/nolimit.handler.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 16. Apply Guards to Netgame Handler

**What to do**:
- Integrate type guards into netgame handler message processing
- Replace `ws as any`, `message as any` with validated types
- Ensure proper error handling for invalid messages

**Must NOT do**:
- DO NOT change netgame message handling logic
- DO NOT break existing netgame game sessions

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Applying existing guards to specific handler
- **Skills**: []
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 3 (with Task 15)
- **Blocks**: None
- **Blocked By**: Tasks 2, 13-14

**References**:
- `packages/api/modules/providers/netgame/netgame.handler.ts`
- `packages/api/ws.router.ts:342-343, 364-365`

**Acceptance Criteria**:
- [ ] Type guards applied to netgame message handling
- [ ] `as any` removed from netgame calls in ws.router.ts
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Verify netgame message type safety
Tool: Bash (grep + typecheck)
Preconditions: Guards applied
Steps:
  1. grep -n "as any" packages/api/modules/providers/netgame/
  2. bun run typecheck
Expected Result: grep returns 0 matches; typecheck passes
Failure Indicators: Any remaining `as any`
Evidence: .sisyphus/evidence/task-16-netgame-types.txt
```

**Commit**: YES (groups with Task 15)
- Message: `fix(netgame): apply type guards to WebSocket message handling`
- Files: `packages/api/modules/providers/netgame/netgame.handler.ts`, `packages/api/ws.router.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 17. Remove Hardcoded Secrets from server.env.ts

**What to do**:
- Remove default values for R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, RESEND_API_KEY, SMTP settings
- Make secrets required in production (NODE_ENV=production)
- Keep development-friendly error messages for missing secrets
- Update schema validation

**Must NOT do**:
- DO NOT break development environment (allow missing in dev with warning)
- DO NOT commit actual secrets to git

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Straightforward schema update
- **Skills**: []
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 4 (with Tasks 18-21)
- **Blocks**: None
- **Blocked By**: None (Wave 4 starts fresh)

**References**:
- `packages/core/config/server.env.ts:67-78` — Lines with hardcoded secrets

**Acceptance Criteria**:
- [ ] No hardcoded credentials in default values
- [ ] Production validation fails without secrets
- [ ] Development allows missing secrets with warning
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Verify secrets removed
Tool: Bash (grep)
Preconditions: Changes applied
Steps:
  1. grep -n "default.*[a-zA-Z0-9]{20,}" packages/core/config/server.env.ts
Expected Result: grep returns 0 matches (no long strings in defaults)
Failure Indicators: Hardcoded values remaining
Evidence: .sisyphus/evidence/task-17-secrets-removed.txt

Scenario: Verify production validation
Tool: Bash (env + run)
Preconditions: Changes applied
Steps:
  1. NODE_ENV=production bun run dev:server
  2. Check for validation error
Expected Result: Server fails to start with clear error about missing secrets
Failure Indicators: Server starts without secrets in production
Evidence: .sisyphus/evidence/task-17-prod-validation.txt
```

**Commit**: YES
- Message: `security(config): remove hardcoded secrets from environment defaults`
- Files: `packages/core/config/server.env.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 18. Create .env.example Files

**What to do**:
- Create `.env.example` in root, apps/server/, apps/client/, infra/
- Include all required environment variables with placeholder values
- Add comments explaining each variable
- Document required vs optional variables

**Must NOT do**:
- DO NOT include actual credentials
- DO NOT omit variables from existing .env files

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Documentation task, no code changes
- **Skills**: []
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 4 (with Tasks 17, 19-21)
- **Blocks**: None
- **Blocked By**: None

**References**:
- Existing `.env` files (7 total across monorepo)
- `packages/core/config/server.env.ts` — All env vars

**Acceptance Criteria**:
- [ ] `.env.example` created in all required locations
- [ ] All variables documented with comments
- [ ] Required vs optional clearly marked
- [ ] No actual credentials included

**QA Scenarios**:
```
Scenario: Verify .env.example completeness
Tool: Bash (grep + diff)
Preconditions: Files created
Steps:
  1. Compare .env.example variables to server.env.ts schema
  2. Check all schema fields represented
Expected Result: All env vars in schema appear in .env.example
Failure Indicators: Missing variables in .env.example
Evidence: .sisyphus/evidence/task-18-env-example-complete.txt

Scenario: Verify no credentials
Tool: Bash (grep)
Preconditions: Files created
Steps:
  1. grep -r "key\|secret\|password" .env.example files
  2. Verify all are placeholders like "your-key-here"
Expected Result: No actual credential values
Failure Indicators: Real values in .env.example
Evidence: .sisyphus/evidence/task-18-no-credentials.txt
```

**Commit**: YES
- Message: `docs: add .env.example files for all environments`
- Files: `.env.example`, `apps/server/.env.example`, `apps/client/.env.example`, `infra/.env.example`
- Pre-commit: None (documentation)

---

- [ ] 19. Verify .gitignore Includes .env

**What to do**:
- Check root .gitignore for `.env` patterns
- Add `.env` and `.env.*` to .gitignore if missing
- Verify `.env.example` is NOT ignored
- Document policy in AGENTS.md

**Must NOT do**:
- DO NOT ignore `.env.example` files
- DO NOT change existing git history

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Security verification task
- **Skills**: [`git-master`]
- `git-master`: Gitignore patterns and verification
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 4 (with Tasks 17-18, 20-21)
- **Blocks**: None
- **Blocked By**: None

**References**:
- `.gitignore` — Root gitignore file
- All `.env` files — Verify they're not tracked

**Acceptance Criteria**:
- [ ] `.gitignore` includes `.env` patterns
- [ ] `.env.example` is NOT ignored
- [ ] No `.env` files tracked in git

**QA Scenarios**:
```
Scenario: Verify .env files ignored
Tool: Bash (git)
Preconditions: .gitignore updated
Steps:
  1. git check-ignore .env apps/server/.env apps/client/.env infra/.env
Expected Result: All .env files are ignored by git
Failure Indicators: Any .env file not ignored
Evidence: .sisyphus/evidence/task-19-env-ignored.txt

Scenario: Verify .env.example NOT ignored
Tool: Bash (git)
Preconditions: .gitignore updated
Steps:
  1. git check-ignore .env.example
  2. Expect non-zero exit (not ignored)
Expected Result: .env.example is tracked by git
Failure Indicators: .env.example is ignored
Evidence: .sisyphus/evidence/task-19-example-tracked.txt
```

**Commit**: YES
- Message: `security: ensure .env files are gitignored`
- Files: `.gitignore`
- Pre-commit: None

---

- [ ] 20. Add Production Environment Validation

**What to do**:
- Create production-specific validation that requires all secrets
- Fail fast on missing required variables
- Log clear error messages indicating which variables are missing
- Add startup check in apps/server/src/main.ts

**Must NOT do**:
- DO NOT slow down development startup
- DO NOT expose which variables are missing in production logs (security)

**Recommended Agent Profile**:
- **Category**: `unspecified-high`
- Reason: Critical security feature for production
- **Skills**: [`bun-development`]
- `bun-development`: Bun-native environment handling
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 4 (with Tasks 17-19, 21)
- **Blocks**: None
- **Blocked By**: Task 17 (secrets removed)

**References**:
- `packages/core/config/server.env.ts` — Validation logic
- `apps/server/src/main.ts` — Startup checks

**Acceptance Criteria**:
- [ ] Production startup fails without required secrets
- [ ] Clear error message in logs
- [ ] No credential exposure in error messages
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Verify production validation strict
Tool: Bash (env + run)
Preconditions: Validation implemented
Steps:
  1. NODE_ENV=production DATABASE_URL="test" bun run dev:server
  2. Verify startup fails
Expected Result: Server exits with clear validation error
Failure Indicators: Server starts without required secrets
Evidence: .sisyphus/evidence/task-20-prod-validation.txt

Scenario: Verify development lenient
Tool: Bash (env + run)
Preconditions: Validation implemented
Steps:
  1. NODE_ENV=development bun run dev:server
  2. Verify startup succeeds with warnings
Expected Result: Server starts, warnings logged for missing optional vars
Failure Indicators: Development startup fails for missing vars
Evidence: .sisyphus/evidence/task-20-dev-lenient.txt
```

**Commit**: YES
- Message: `feat(config): add strict production environment validation`
- Files: `packages/core/config/server.env.ts`, `apps/server/src/main.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 21. Update AGENTS.md with Secrets Policy

**What to do**:
- Add section on secrets management to AGENTS.md
- Document policy: no hardcoded credentials, use .env files, .gitignore enforcement
- Reference .env.example as template
- Add to anti-patterns section

**Must NOT do**:
- DO NOT change existing AGENTS.md structure significantly
- DO NOT remove existing anti-patterns

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Documentation update
- **Skills**: []
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 4 (with Tasks 17-20)
- **Blocks**: None
- **Blocked By**: None

**References**:
- `AGENTS.md` — Current documentation
- `AGENTS.md:108` — Anti-patterns section

**Acceptance Criteria**:
- [ ] Secrets policy documented in AGENTS.md
- [ ] Added to anti-patterns section
- [ ] Clear guidance on .env file handling

**QA Scenarios**:
```
Scenario: Verify policy documentation
Tool: Bash (grep)
Preconditions: AGENTS.md updated
Steps:
  1. grep -n "secrets\|SECRET\|\.env" AGENTS.md
Expected Result: Multiple matches with policy details
Failure Indicators: No secrets policy mentioned
Evidence: .sisyphus/evidence/task-21-policy-documented.txt
```

**Commit**: YES
- Message: `docs: add secrets management policy to AGENTS.md`
- Files: `AGENTS.md`
- Pre-commit: None

---

- [ ] 22. Generate Zod Schemas from EventPayloads

**What to do**:
- Create Zod schemas mirroring all interfaces in EventPayloads
- Organize by event category (session, wallet, gameplay, fish, etc.)
- Export schemas alongside TypeScript types
- Ensure schema inference matches TypeScript types

**Must NOT do**:
- DO NOT change existing EventPayloads interface
- DO NOT duplicate type definitions (Zod should infer from schema)

**Recommended Agent Profile**:
- **Category**: `unspecified-high`
- Reason: Large schema generation task, many event types
- **Skills**: [`typescript-expert`]
- `typescript-expert`: Zod schema patterns and type inference
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: NO — foundation for event validation
- **Parallel Group**: Wave 5 (first task)
- **Blocks**: Tasks 23-26
- **Blocked By**: None (Wave 5 starts fresh)

**References**:
- `packages/core/events/types.ts:277-372` — EventPayloads interface
- `packages/core/events/bus.ts` — EventBus implementation

**Acceptance Criteria**:
- [ ] Zod schema for each event payload type
- [ ] Schema inference matches TypeScript interface
- [ ] `bun run typecheck` passes
- [ ] Schemas exported from events module

**QA Scenarios**:
```
Scenario: Verify schema coverage
Tool: Bash (grep)
Preconditions: Schemas created
Steps:
  1. grep -c "z.object\|z.string\|z.number" packages/core/events/schemas.ts
  2. grep -c "interface.*Payload" packages/core/events/types.ts
Expected Result: Schema count >= interface count
Failure Indicators: Missing schemas for interfaces
Evidence: .sisyphus/evidence/task-22-schema-coverage.txt

Scenario: Verify type inference
Tool: Bash (typecheck)
Preconditions: Schemas created
Steps:
  1. Add type assertion: type Inferred = z.infer<typeof schema>
  2. Verify matches original interface
Expected Result: No type errors
Failure Indicators: Inference mismatch
Evidence: .sisyphus/evidence/task-22-type-inference.txt
```

**Commit**: YES
- Message: `feat(events): add Zod schemas for event payloads`
- Files: `packages/core/events/schemas.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 23. Create emitValidated Wrapper

**What to do**:
- Create `emitValidated` function that validates payload before emission
- Use Zod schemas from Task 22
- Throw validation error with clear message on failure
- Log validation failures for debugging

**Must NOT do**:
- DO NOT change existing `eventBus.emit` signature
- DO NOT add significant overhead to emission path

**Recommended Agent Profile**:
- **Category**: `unspecified-high`
- Reason: Critical runtime validation layer
- **Skills**: [`typescript-expert`]
- `typescript-expert`: Generic wrapper patterns with Zod
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: NO — depends on Task 22
- **Parallel Group**: Wave 5 (after Task 22)
- **Blocks**: Tasks 24-26
- **Blocked By**: Task 22

**References**:
- `packages/core/events/bus.ts` — EventBus class
- Zod schemas from Task 22

**Acceptance Criteria**:
- [ ] `emitValidated<K extends keyof EventPayloads>(type: K, payload: EventPayloads[K])`
- [ ] Validates payload against Zod schema
- [ ] Throws on validation failure
- [ ] Type-safe with proper generics

**QA Scenarios**:
```
Scenario: Verify validation rejects invalid payload
Tool: Bash (test)
Preconditions: Wrapper implemented
Steps:
  1. Call emitValidated with malformed payload
  2. Verify error thrown
Expected Result: Validation error with clear message
Failure Indicators: Invalid payload accepted
Evidence: .sisyphus/evidence/task-23-validation-rejects.txt

Scenario: Verify valid payload passes
Tool: Bash (test)
Preconditions: Wrapper implemented
Steps:
  1. Call emitValidated with correct payload
  2. Verify emission succeeds
Expected Result: No error, event emitted
Failure Indicators: Valid payload rejected
Evidence: .sisyphus/evidence/task-23-validation-passes.txt
```

**Commit**: YES
- Message: `feat(events): add emitValidated wrapper with Zod validation`
- Files: `packages/core/events/bus.ts`, `packages/core/events/index.ts`
- Pre-commit: `bun run typecheck`

---

- [ ] 24. Apply Validation to Financial Events

**What to do**:
- Replace `eventBus.emit` with `emitValidated` for all financial events
- Focus on: wallet.balance_updated, deposit.completed, withdrawal.completed
- Update emission sites in wallet.service.ts, spin.handler.ts
- Add validation logging

**Must NOT do**:
- DO NOT change event payload structure
- DO NOT break existing event handlers

**Recommended Agent Profile**:
- **Category**: `deep`
- Reason: Financial events are critical path, requires careful testing
- **Skills**: []
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: NO — depends on Task 23
- **Parallel Group**: Wave 5 (after Task 23, with Tasks 25-26)
- **Blocks**: None
- **Blocked By**: Task 23

**References**:
- `packages/api/modules/wallet/wallet.service.ts:353, 364, 566` — Financial event emissions
- `packages/api/modules/gameplay/spin.handler.ts:133, 137, 142` — Gameplay financial events

**Acceptance Criteria**:
- [ ] All financial events use `emitValidated`
- [ ] Zero `eventBus.emit` for wallet/deposit/withdrawal events
- [ ] `bun run typecheck` passes
- [ ] Existing tests pass

**QA Scenarios**:
```
Scenario: Verify financial event validation
Tool: Bash (grep + test)
Preconditions: Changes applied
Steps:
  1. grep -n "eventBus.emit.*wallet\|deposit\|withdrawal" packages/api/
  2. bun test packages/api/modules/wallet/
Expected Result: grep returns 0 matches; tests pass
Failure Indicators: Direct emit calls remaining
Evidence: .sisyphus/evidence/task-24-financial-validation.txt
```

**Commit**: YES
- Message: `fix(wallet): apply validated emission to financial events`
- Files: `packages/api/modules/wallet/wallet.service.ts`, `packages/api/modules/gameplay/spin.handler.ts`
- Pre-commit: `bun run typecheck && bun test packages/api/modules/wallet/`

---

- [ ] 25. Apply Validation to Gameplay Events

**What to do**:
- Replace `eventBus.emit` with `emitValidated` for gameplay events
- Focus on: gameplay.bet, gameplay.collect, gameplay.nsf, gameplay.lower_bet
- Update emission sites in bet-processing.service.ts, spin.handler.ts
- Ensure game session events validated

**Must NOT do**:
- DO NOT change gameplay event structure
- DO NOT break existing gameplay handlers

**Recommended Agent Profile**:
- **Category**: `deep`
- Reason: Gameplay is critical path, high-frequency events
- **Skills**: []
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 5 (with Tasks 24, 26)
- **Blocks**: None
- **Blocked By**: Task 23

**References**:
- `packages/api/modules/gameplay/bet-processing.service.ts:23, 183`
- `packages/api/modules/gameplay/provider-integration.service.ts:93`

**Acceptance Criteria**:
- [ ] All gameplay events use `emitValidated`
- [ ] Zero direct `eventBus.emit` for gameplay events
- [ ] `bun run typecheck` passes
- [ ] Gameplay tests pass

**QA Scenarios**:
```
Scenario: Verify gameplay event validation
Tool: Bash (grep + test)
Preconditions: Changes applied
Steps:
  1. grep -n "eventBus.emit.*gameplay" packages/api/modules/gameplay/
  2. bun test packages/api/modules/gameplay/
Expected Result: grep returns 0 matches; tests pass
Failure Indicators: Direct emit calls remaining
Evidence: .sisyphus/evidence/task-25-gameplay-validation.txt
```

**Commit**: YES (groups with Task 24)
- Message: `fix(gameplay): apply validated emission to gameplay events`
- Files: `packages/api/modules/gameplay/bet-processing.service.ts`, `packages/api/modules/gameplay/provider-integration.service.ts`
- Pre-commit: `bun run typecheck && bun test packages/api/modules/gameplay/`

---

- [ ] 26. Apply Validation to Session Events

**What to do**:
- Replace `eventBus.emit` with `emitValidated` for session events
- Focus on: session.invalidated, user.online, user.offline, session.update
- Update emission sites in session services, auth handlers
- Validate user presence events

**Must NOT do**:
- DO NOT change session event structure
- DO NOT break session management

**Recommended Agent Profile**:
- **Category**: `quick`
- Reason: Fewer emission sites than financial/gameplay
- **Skills**: []
- **Skills Evaluated but Omitted**: None

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 5 (with Tasks 24-25)
- **Blocks**: None
- **Blocked By**: Task 23

**References**:
- `packages/api/modules/users/presence.service.ts`
- `packages/api/libs/init.ts:68`

**Acceptance Criteria**:
- [ ] All session events use `emitValidated`
- [ ] `bun run typecheck` passes

**QA Scenarios**:
```
Scenario: Verify session event validation
Tool: Bash (grep)
Preconditions: Changes applied
Steps:
  1. grep -n "eventBus.emit.*session\|user\.online\|user\.offline" packages/api/
Expected Result: grep returns 0 matches (all use emitValidated)
Failure Indicators: Direct emit calls remaining
Evidence: .sisyphus/evidence/task-26-session-validation.txt
```

**Commit**: YES (groups with Tasks 24-25)
- Message: `fix(session): apply validated emission to session events`
- Files: `packages/api/modules/users/presence.service.ts`, `packages/api/libs/init.ts`
- Pre-commit: `bun run typecheck`

---

## Final Verification Wave (MANDATORY)

> 4 review agents run in PARALLEL. ALL must APPROVE. Present consolidated results to user and get explicit "okay" before completing.

- [ ] F1. **Plan Compliance Audit** — `oracle`

Read the plan end-to-end. For each "Must Have": verify implementation exists (read file, curl endpoint, run command). For each "Must NOT Have": search codebase for forbidden patterns — reject with file:line if found. Check evidence files exist in .sisyphus/evidence/. Compare deliverables against plan. Output: `Must Have [N/N] | Must NOT Have [N/N] | Tasks [N/N] | VERDICT: APPROVE/REJECT`

- [ ] F2. **Code Quality Review** — `unspecified-high`

Run `tsc --noEmit` + linter + `bun test`. Review all changed files for: `as any`/`@ts-ignore`, empty catches, console.log in prod, commented-out code, unused imports. Check AI slop: excessive comments, over-abstraction, generic names (data/result/item/temp). Output: `Build [PASS/FAIL] | Lint [PASS/FAIL] | Tests [N pass/N fail] | Files [N clean/N issues] | VERDICT`

- [ ] F3. **Real Manual QA** — `unspecified-high` (+ `playwright` skill if UI)

Start from clean state. Execute EVERY QA scenario from EVERY task — follow exact steps, capture evidence. Test cross-task integration (features working together, not isolation). Test edge cases: empty state, invalid input, rapid actions. Save to `.sisyphus/evidence/final-qa/`. Output: `Scenarios [N/N pass] | Integration [N/N] | Edge Cases [N tested] | VERDICT`

- [ ] F4. **Scope Fidelity Check** — `deep`

For each task: read "What to do", read actual diff (git log/diff). Verify 1:1 — everything in spec was built (no missing), nothing beyond spec was built (no creep). Check "Must NOT do" compliance. Detect cross-task contamination: Task N touching Task M's files. Flag unaccounted changes. Output: `Tasks [N/N compliant] | Contamination [CLEAN/N issues] | Unaccounted [CLEAN/N files] | VERDICT`

---

## Commit Strategy

- **Wave 1**: `fix(types): replace as any with proper types` — spin.handler.ts, ws.router.ts, orpc.router.ts, tables/types.ts
- **Wave 2**: `refactor(logging): replace console with structured logger` — All console.* replacements
- **Wave 3**: `feat(ws): add WebSocket message type safety` — Message interfaces and guards
- **Wave 4**: `security(config): remove hardcoded secrets and add validation` — Env config updates
- **Wave 5**: `feat(events): add runtime validation to event bus` — Zod schemas and emitValidated

---

## Success Criteria

### Verification Commands

```bash
# Type safety
bun run typecheck
# Expected: 0 errors

# No type casts in critical paths
grep -r "as any" packages/api/modules/gameplay/ packages/api/modules/wallet/ packages/api/ws.router.ts
# Expected: 0 matches

# No console.* in production code
grep -r "console\.\(log\|error\|warn\)" packages/api packages/core --include="*.ts" --exclude-dir=e2e
# Expected: 0 matches

# No hardcoded secrets
grep -E "default.*[a-zA-Z0-9]{20,}" packages/core/config/server.env.ts
# Expected: 0 matches

# Event validation applied
grep -r "emitValidated" packages/api/modules/
# Expected: Multiple matches in wallet, gameplay, session modules
```

### Final Checklist

- [ ] All "Must Have" present
- [ ] All "Must NOT Have" absent
- [ ] All tests pass
- [ ] `bun run typecheck` passes with zero errors
- [ ] No `as any` in critical paths (gameplay, wallet, WebSocket)
- [ ] No hardcoded secrets in source code
- [ ] All financial/gameplay events validated through Zod schemas

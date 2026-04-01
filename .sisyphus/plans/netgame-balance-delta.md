# NetGame Balance Delta Tracking

## TL;DR
> **Objective**: Modify NetGame handler to track server-reported balance deltas instead of sending raw wallet balance. Calculate `(walletStartBalance + serverDelta)` and send to client.
>
> **Deliverables**: Modified `netgame.handler.ts` with ServerBalanceState tracking, delta calculation, and proper cleanup.
>
> **Estimated Effort**: Short (2-3 hours)
> **Parallel Execution**: NO — single file, sequential tasks
> **Critical Path**: Task 1 → Task 2 → Task 3 → Task 4 → Task 5

---

## Context

### Original Request
User needs the NetGame WebSocket handler to:
1. Track the **NetGame server's reported balance** per game session
2. Calculate the **delta** between initial server balance and current server balance
3. Send `(wallet.creditBalance + delta)` to the client instead of raw wallet balance
4. Clean up state when the socket disconnects or partner server disconnects

### Current Behavior (NetGame Handler)
```typescript
// Current: Overwrites with wallet balance directly
handleBalanceResponse(ws, response) {
  const balance = ws.data.activeWallet.creditBalance;
  response.data.balance = balance;  // ← Ignores server balance entirely
  ws.send(JSON.stringify(response));
}
```

### Desired Behavior
```typescript
// New: Calculate delta from server changes
handleBalanceResponse(ws, response) {
  const serverBalance = response.data.balance;  // From NetGame server
  const delta = serverBalance - initialServerBalance;  // Change since start
  const clientBalance = walletBalance + delta;  // Apply to our wallet
  response.data.balance = clientBalance;
  ws.send(JSON.stringify(response));
}
```

### Metis Review Findings
**Critical Gaps Identified:**
1. ⚠️ **Memory leak**: Existing `pendingBets` Map is never cleaned up in `close()` method
2. ⚠️ **Missing null-safety**: Need to handle missing balance data in AuthResponse
3. ⚠️ **Type safety**: New `ServerBalanceState` interface needed
4. ⚠️ **Cleanup required**: New `serverBalanceStates` Map needs cleanup on disconnect

**Validation**: Pattern is sound — follows existing `pendingBets` Map pattern, `userId` key is appropriate for per-user delta tracking.

---

## Work Objectives

### Core Objective
Implement server balance delta tracking in NetGame handler to accurately reflect balance changes from NetGame server while maintaining our wallet as the source of truth.

### Concrete Deliverables
- `ServerBalanceState` interface added to `netgame.handler.ts`
- `serverBalanceStates: Map<string, ServerBalanceState>` class property
- Capture initial server balance from `AuthResponse`
- Calculate and apply delta in `BalanceResponse` and `FishGameResponse` handlers
- Update `modifyAuthResponse` to use delta calculation
- Update `modifyBalanceResponse` to use delta calculation
- Update `handlePlayerInfoResponse` to use delta calculation
- Update `handleJoinTableResponse` to use delta calculation
- Fix existing `pendingBets` cleanup bug in `close()` method
- Add `serverBalanceStates` cleanup in `close()` method

### Definition of Done
- [ ] NetGame handler compiles without TypeScript errors
- [ ] Balance responses include calculated delta
- [ ] State is properly cleaned up on disconnect
- [ ] Existing `pendingBets` memory leak is fixed

### Must Have
- Server balance tracking from AuthResponse
- Delta calculation: `currentServerBalance - initialServerBalance`
- Client balance: `walletBalance + delta`
- State cleanup on WebSocket close
- TypeScript interfaces for new state

### Must NOT Have (Guardrails)
- Do NOT change WebSocketData interface (use class-level Map instead)
- Do NOT modify wallet balance directly (only calculate client-facing value)
- Do NOT persist state beyond WebSocket session lifetime
- Do NOT add external dependencies
- Do NOT change NetGame types (use existing response structures)

---

## Verification Strategy

### Test Decision
- **Infrastructure exists**: YES (`bun:test` available)
- **Automated tests**: Tests-after (integration testing recommended)
- **Framework**: `bun:test`

### QA Policy
Every task includes agent-executed QA scenarios. Evidence saved to `.sisyphus/evidence/`.

---

## Execution Strategy

### Parallel Execution Waves
```
Wave 1 (Sequential — single file):
├── Task 1: Add ServerBalanceState interface and Map
├── Task 2: Capture initial balance in AuthResponse
├── Task 3: Modify balance calculation with delta
├── Task 4: Fix pendingBets cleanup (existing bug)
├── Task 5: Add serverBalanceStates cleanup
└── Task 6: Final verification and type check

Critical Path: Task 1 → Task 2 → Task 3 → Task 4 → Task 5 → Task 6
```

### Dependency Matrix
- **Task 1**: None — can start immediately
- **Task 2**: Depends on Task 1 (interface needed)
- **Task 3**: Depends on Task 2 (initial balance capture)
- **Task 4**: None — independent bug fix
- **Task 5**: Depends on Task 1 (Map exists)
- **Task 6**: Depends on all previous tasks

### Agent Dispatch Summary
- **Task 1-6**: `quick` category — single file changes, TypeScript focused

---

## TODOs

- [x] 1. **Add ServerBalanceState Interface and Map**

  **What to do**:
  - Add `ServerBalanceState` interface to `netgame.handler.ts`
  - Add `private serverBalanceStates` Map class property
  - Add helper method `getOrCreateServerBalanceState(userId: string, initialBalance?: number): ServerBalanceState`

  **Must NOT do**:
  - Do NOT modify WebSocketData interface
  - Do NOT add to ws.data
  - Do NOT make the Map public

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Reason**: Simple TypeScript interface and Map addition
  - **Skills**: [`typescript-expert`]
  - `typescript-expert`: Type safety and interface design

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Blocks**: Task 2, Task 3, Task 5
  - **Blocked By**: None

  **References**:
  - Pattern: `netgame.handler.ts:38` — existing `pendingBets` Map
  - Type location: `netgame.handler.ts:32-37` — add interface after local types

  **Acceptance Criteria**:
  - [ ] `ServerBalanceState` interface exists with `initialServerBalance`, `lastServerBalance` fields
  - [ ] `serverBalanceStates` Map declared as class property
  - [ ] `getOrCreateServerBalanceState` helper method exists

  **QA Scenarios**:
  ```
  Scenario: Interface compilation
  Tool: Bash
  Preconditions: Task completed
  Steps:
    1. Run: bun run typecheck
  Expected Result: No TypeScript errors in netgame.handler.ts
  Evidence: .sisyphus/evidence/task-1-typecheck.log
  ```

  **Commit**: YES
  - Message: `feat(netgame): add ServerBalanceState tracking infrastructure`
  - Files: `packages/api/modules/providers/netgame/netgame.handler.ts`
  - Pre-commit: `bun run typecheck`

---

- [x] 2. **Capture Initial Balance from AuthResponse**

  **What to do**:
  - In `handleAuthResponse`, extract `response.data.accountData.balance` (server-reported)
  - Call `getOrCreateServerBalanceState(ws.data.userId, serverBalance)`
  - Store both `initialServerBalance` and `lastServerBalance` as the same value

  **Must NOT do**:
  - Do NOT send server balance to client (still send calculated balance)
  - Do NOT modify the AuthResponse before storing balance

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Reason**: Simple state capture
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Blocks**: Task 3
  - **Blocked By**: Task 1

  **References**:
  - Handler: `netgame.handler.ts:249-285` — handleAuthResponse method
  - Type: `netgame.types.ts:140-156` — AccountData with balance field

  **Acceptance Criteria**:
  - [ ] Server balance captured from AuthResponse
  - [ ] State stored in `serverBalanceStates` Map
  - [ ] Balance value logged for debugging (optional)

  **QA Scenarios**:
  ```
  Scenario: AuthResponse balance capture
  Tool: Bash (curl + websocat)
  Preconditions: Task 1 complete, NetGame backend available
  Steps:
    1. Connect to /ws/netgame endpoint
    2. Send AuthRequest
    3. Receive AuthResponse
    4. Check logs for "[NETGAME_WS] Server balance initialized: {value}"
  Expected Result: Log shows server balance value
  Evidence: .sisyphus/evidence/task-2-auth-capture.log

  Scenario: Missing balance handling
  Tool: Bash
  Preconditions: Task complete
  Steps:
    1. Run: bun run typecheck
  Expected Result: No errors, handles undefined balance gracefully
  Evidence: .sisyphus/evidence/task-2-typecheck.log
  ```

  **Commit**: YES
  - Message: `feat(netgame): capture initial server balance from AuthResponse`
  - Files: `packages/api/modules/providers/netgame/netgame.handler.ts`
  - Pre-commit: `bun run typecheck`

---

- [x] 3. **Modify Balance Calculation with Delta**

  **What to do**:
  - Update `modifyAuthResponse` to calculate: `clientBalance = walletBalance + (serverBalance - initialServerBalance)`
  - Update `modifyBalanceResponse` with same calculation
  - Update `handlePlayerInfoResponse` to calculate and set player balance
  - Update `handleJoinTableResponse` to calculate and set player balance
  - Update `handleHitResponse` to update lastServerBalance if response contains balance

  **Must NOT do**:
  - Do NOT modify wallet creditBalance directly
  - Do NOT skip delta calculation for any balance response

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
  - **Reason**: Multiple method modifications, requires careful logic
  - **Skills**: [`typescript-expert`]
  - `typescript-expert`: Complex balance calculations and type safety

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Blocks**: Task 6
  - **Blocked By**: Task 2

  **References**:
  - Methods to modify:
    - `netgame.handler.ts:53-58` — modifyAuthResponse
    - `netgame.handler.ts:63-68` — modifyBalanceResponse
    - `netgame.handler.ts:153-167` — handlePlayerInfoResponse
    - `netgame.handler.ts:219-233` — handleJoinTableResponse
    - `netgame.handler.ts:183-218` — handleHitResponse (may include balance)
  - Balance access: `ws.data.activeWallet.creditBalance`
  - State access: `this.serverBalanceStates.get(ws.data.userId)`

  **Acceptance Criteria**:
  - [ ] All balance responses use delta calculation
  - [ ] Client receives `(walletBalance + serverDelta)`
  - [ ] Server balance changes are reflected in client balance

  **QA Scenarios**:
  ```
  Scenario: Balance delta calculation
  Tool: Bash (curl + websocat)
  Preconditions: All tasks complete, connected to NetGame
  Steps:
    1. Connect and authenticate (captures initial server balance)
    2. Note wallet balance (e.g., 5000 cents = $50.00)
    3. Trigger BalanceRequest/Response
    4. Verify client receives calculated balance
  Expected Result: Client balance = wallet + (serverCurrent - serverInitial)
  Evidence: .sisyphus/evidence/task-3-balance-calc.log

  Scenario: Delta tracking
  Tool: Bash (curl + websocat)
  Preconditions: Authenticated session active
  Steps:
    1. Server reports balance 100 (initial)
    2. Server reports balance 98 (later)
    3. Verify client sees walletBalance - 2
  Expected Result: Delta of -2 applied to wallet balance
  Evidence: .sisyphus/evidence/task-3-delta-tracking.log
  ```

  **Commit**: YES
  - Message: `feat(netgame): calculate and apply server balance delta`
  - Files: `packages/api/modules/providers/netgame/netgame.handler.ts`
  - Pre-commit: `bun run typecheck`

---

- [x] 4. **Fix pendingBets Cleanup (Existing Bug)**

  **What to do**:
  - In `close()` method, add `this.pendingBets.delete(ws.data.userId)`
  - This fixes the existing memory leak where pending bets accumulate

  **Must NOT do**:
  - Do NOT change any other cleanup logic
  - Do NOT add new Maps here (that's Task 5)

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Reason**: Single line bug fix
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES with Task 1
  - **Blocks**: None
  - **Blocked By**: None

  **References**:
  - Bug location: `netgame.handler.ts:534-547` — close() method
  - Current cleanup: `backendSocket.close()` only

  **Acceptance Criteria**:
  - [ ] `this.pendingBets.delete(ws.data.userId)` added to close()
  - [ ] No TypeScript errors

  **QA Scenarios**:
  ```
  Scenario: Pending bets cleanup
  Tool: Bash
  Preconditions: Task complete
  Steps:
    1. Run: bun run typecheck
  Expected Result: No errors
  Evidence: .sisyphus/evidence/task-4-typecheck.log
  ```

  **Commit**: YES
  - Message: `fix(netgame): cleanup pendingBets Map on disconnect`
  - Files: `packages/api/modules/providers/netgame/netgame.handler.ts`
  - Pre-commit: `bun run typecheck`

---

- [x] 5. **Add serverBalanceStates Cleanup**

  **What to do**:
  - In `close()` method, add `this.serverBalanceStates.delete(ws.data.userId)`
  - This prevents memory leaks for the new state tracking

  **Must NOT do**:
  - Do NOT clean up in other methods
  - Do NOT use different key format

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Reason**: Single line addition
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: NO (depends on Task 1)
  - **Blocks**: Task 6
  - **Blocked By**: Task 1

  **References**:
  - Location: `netgame.handler.ts:534-547` — close() method
  - Same pattern as Task 4

  **Acceptance Criteria**:
  - [ ] `this.serverBalanceStates.delete(ws.data.userId)` added to close()
  - [ ] No TypeScript errors

  **QA Scenarios**:
  ```
  Scenario: Server balance state cleanup
  Tool: Bash
  Preconditions: Task complete
  Steps:
    1. Run: bun run typecheck
  Expected Result: No errors
  Evidence: .sisyphus/evidence/task-5-typecheck.log
  ```

  **Commit**: YES
  - Message: `fix(netgame): cleanup serverBalanceStates on disconnect`
  - Files: `packages/api/modules/providers/netgame/netgame.handler.ts`
  - Pre-commit: `bun run typecheck`

---

- [x] 6. **Final Verification and Type Check**

  **What to do**:
  - Run full typecheck across packages/api
  - Verify no lint errors with Biome
  - Run any existing NetGame tests

  **Must NOT do**:
  - Do NOT skip typecheck
  - Do NOT ignore any errors

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Reason**: Verification only
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Blocks**: None (final task)
  - **Blocked By**: Tasks 1-5

  **Acceptance Criteria**:
  - [ ] `bun run typecheck` passes for packages/api
  - [ ] `bun run lint` passes
  - [ ] No console errors in modified file

  **QA Scenarios**:
  ```
  Scenario: Full typecheck
  Tool: Bash
  Preconditions: All tasks complete
  Steps:
    1. Run: bun run typecheck
    2. Run: bun run lint
  Expected Result: Both commands exit with code 0
  Evidence: .sisyphus/evidence/task-6-final-check.log
  ```

  **Commit**: NO (no code changes, verification only)

---

## Final Verification Wave

- [ ] F1. **Plan Compliance Audit** — `oracle`

  Read the plan end-to-end. For each "Must Have": verify implementation exists (read file, check handlers). For each "Must NOT Have": search codebase for forbidden patterns — reject with file:line if found. Check evidence files exist in .sisyphus/evidence/. Compare deliverables against plan.

  Output: `Must Have [5/5] | Must NOT Have [4/4] | Tasks [6/6] | VERDICT: APPROVE/REJECT`

- [ ] F2. **Code Quality Review** — `unspecified-high`

  Run `tsc --noEmit` + `bun run lint`. Review modified file for: `as any`/`@ts-ignore`, empty catches, console.log in prod, commented-out code, unused imports. Check AI slop: excessive comments, over-abstraction, generic names.

  Output: `Build [PASS/FAIL] | Lint [PASS/FAIL] | VERDICT`

- [ ] F3. **Real Manual QA** — `unspecified-high`

  Execute EVERY QA scenario from tasks 1-6. Test WebSocket connection, AuthResponse capture, BalanceResponse delta calculation, disconnect cleanup.

  Save to `.sisyphus/evidence/final-qa/`.

  Output: `Scenarios [6/6 pass] | VERDICT`

- [ ] F4. **Scope Fidelity Check** — `deep`

  Compare actual diff against plan: verify all handlers modified (Auth, Balance, PlayerInfo, JoinTable, Hit), cleanup added, type interface added, no scope creep.

  Output: `Tasks [6/6 compliant] | Contamination [CLEAN] | VERDICT`

---

## Commit Strategy

```
Commit 1: feat(netgame): add ServerBalanceState tracking infrastructure
Commit 2: feat(netgame): capture initial server balance from AuthResponse
Commit 3: feat(netgame): calculate and apply server balance delta
Commit 4: fix(netgame): cleanup pendingBets Map on disconnect
Commit 5: fix(netgame): cleanup serverBalanceStates on disconnect
```

---

## Success Criteria

### Verification Commands

```bash
# Type checking
bun run typecheck
# Expected: No errors

# Linting
bun run lint
# Expected: No errors

# Build
cd packages/api && bun run build
# Expected: Builds successfully
```

### Final Checklist
- [ ] `ServerBalanceState` interface exists
- [ ] `serverBalanceStates` Map initialized
- [ ] Initial balance captured from `AuthResponse`
- [ ] Delta calculation in `modifyAuthResponse`
- [ ] Delta calculation in `modifyBalanceResponse`
- [ ] Delta calculation in `handlePlayerInfoResponse`
- [ ] Delta calculation in `handleJoinTableResponse`
- [ ] `pendingBets` cleanup added to `close()`
- [ ] `serverBalanceStates` cleanup added to `close()`
- [ ] All QA scenarios pass
- [ ] Final verification wave passes

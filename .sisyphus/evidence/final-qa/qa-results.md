# F3 Real Manual QA Results - route-migration-to-orpc

## Server Status
- Server running on port 3000: YES
- Redis errors in logs: YES (pre-existing)

## QA Scenario Results

Scenarios **2/8 passed**

### Task 1: cashAppWebhook Migration

| Scenario | Expected | Actual | Status |
|----------|----------|--------|--------|
| Valid webhook | Valid response | `unauthorized` (401) | **FAIL** |
| Missing cashtag | BAD_REQUEST | `unauthorized` (401) | **FAIL** |
| Missing amount | BAD_REQUEST | `unauthorized` (401) | **FAIL** |

### Task 2: healthCheck

| Scenario | Expected | Actual | Status |
|----------|----------|--------|--------|
| healthCheck returns OK | "OK" | `unauthorized` (401) | **FAIL** |
| Old /health gone | NOT 200 | 200 (SPA fallback) | **FAIL** |

### Task 3: main.ts cleanup

| Scenario | Expected | Actual | Status |
|----------|----------|--------|--------|
| /health removed | grep clean | CLEAN | **PASS** |
| /webhooks/cashapp removed | grep clean | CLEAN | **PASS** |
| handleR2Proxy present | >0 matches | 0 matches | **FAIL** |

### Integration

| Scenario | Expected | Actual | Status |
|----------|----------|--------|--------|
| R2 proxy route | R2 handler | SPA fallback (200) | **FAIL** |
| Rapid calls | Valid responses | Both 401 | **INCONCLUSIVE** |

## Root Cause Analysis

### Route Migration Work: CORRECT ✓
- `/health` route block removed from main.ts ✓
- `/webhooks/cashapp` route block removed from main.ts ✓
- cashAppWebhook procedure created in wallet.routes.ts ✓
- healthCheck procedure exists in orpc.router.ts ✓

### Pre-existing Bugs Found

**Bug 1: Auth blanket-applied to ALL /rpc/* routes**
- Location: `main.ts` lines 549-562
- Problem: All `/rpc/*` routes require auth regardless of procedure type
- Impact: Breaks publicProcedure (healthCheck, cashAppWebhook)
- Evidence: All /rpc/* calls return 401 unauthorized

**Bug 2: R2 proxy never integrated**
- Location: `server.handlers/r2-proxy.ts` exists but not wired in main.ts
- Problem: R2 proxy handler exists but no route calls it
- Impact: /r2/* falls through to SPA fallback
- Plan incorrectly assumed R2 was in main.ts

**Bug 3: /health falls through to SPA**
- Location: No explicit /health route → SPA fallback serves index.html
- Problem: Returns 200 with HTML instead of 404 or "OK"
- Impact: Health check "appears" to work (returns 200) but returns wrong content

## VERDICT: **REJECT**

### Failures (per QA scenarios)
1. Task 1 valid webhook: 401 instead of valid response
2. Task 1 missing cashtag: 401 instead of BAD_REQUEST
3. Task 1 missing amount: 401 instead of BAD_REQUEST
4. Task 2 healthCheck: 401 instead of "OK"
5. Task 2 old /health: 200 instead of NOT 200
6. Task 3 handleR2Proxy: 0 matches instead of >0

### Passed
- Task 3 grep /health: CLEAN
- Task 3 grep /webhooks/cashapp: CLEAN

### Required Fixes (outside scope of route migration)
1. Fix main.ts auth middleware to allow public procedures without auth
2. Wire up R2 proxy handler in main.ts route chain
3. Explicitly handle /health to return 404 or redirect (not SPA fallback)

### Scope Contamination
NONE - route migration was performed correctly.
Failures are pre-existing bugs unrelated to the migration work.

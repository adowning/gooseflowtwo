# Route Migration to oRPC — Learnings

## Task 2 Complete

### What was done
- Confirmed `healthCheck` in `packages/api/orpc.router.ts:42-44` returns `'OK' as const`
- Updated 3 e2e test files to use `/rpc/healthCheck` instead of `/health`:
  - `packages/api/e2e/arcade.e2e.test.ts:138`
  - `packages/api/e2e/arcade-token.e2e.test.ts:92`
  - `packages/api/e2e/game-flow.e2e.test.ts:80`
- Committed as `a891780`

### Observations
- E2E tests require live server — fail with "Connection Refused" when server not running
- Error messages in failures confirm new `/rpc/healthCheck` URL is being used correctly
- oRPC RPC handler strips `/rpc` prefix, so `healthCheck` procedure is reachable at `/rpc/healthCheck`

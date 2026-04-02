# Plan: Refactor `apps/server/src/main.ts` into Modular Structure

## Context
The `main.ts` file (641 lines) has become a monolith that mixes HTTP infrastructure concerns with business logic and routing. This makes it harder to maintain and test.

## Goal
Break up `main.ts` into focused modules while following the established patterns in the codebase (similar to how `operator.service.ts` was split into `operator-core.ts` and `operator-reports.ts`).

## Decision Made: Where Middleware Lives

**Boundary decision:** `packages/api/middleware/` contains domain-aware middleware (knows about AppData, sessions, oRPC context). `apps/server/src/` contains pure HTTP infrastructure (CORS, logging, static serving).

## Changes Made

### 1. `apps/server/src/server.config.ts` (NEW)
- Exports: `GAME_PREFIXES`, `isGamePath()`, `STATIC_FILE_RE`, `CORS_HEADERS`, `getPublicDir()`
- Purpose: HTTP routing constants and configuration

### 2. `apps/server/src/server.middleware.ts` (NEW)
- Exports: `headersToObject()`, `logRequest()`, `corsResponse()`
- Purpose: HTTP infrastructure utilities

### 3. `apps/server/src/server.handlers/health.ts` (NEW)
- Exports: `handleHealthCheck()`
- Purpose: Health check endpoint handler

### 4. `apps/server/src/server.handlers/static.ts` (NEW)
- Exports: `serveStatic()`, `servePublicFile()`
- Purpose: Static file serving utilities

### 5. `packages/api/libs/server-context.ts` (NEW)
- Exports: `buildContext()`, `unauthedContext()`
- Purpose: Constructs `AppData` (oRPC context) from auth sessions
- Location chosen because `AppData` type lives in `packages/api/libs/context.ts`

### 6. `packages/api/index.ts` (MODIFIED)
- Added: `export * from './libs/server-context';`

### 7. `apps/server/src/main.ts` (REFACTORED)
- Removed inline constants/functions now in separate modules
- Imports from new modules: `server.config`, `server.middleware`, `server.handlers/static`
- Imports `buildContext`/`unauthedContext` from `@cashflow/api`
- Reduced from 641 lines to ~455 lines (~30% reduction)

## Verification

- `apps/server` typecheck: **PASSES**
- Pre-existing error in `packages/api/modules/operators/cashier.routes.ts:136` (unrelated to this refactor)

## Files Changed Summary

```
apps/server/src/
├── main.ts                    # REFACTORED (455 lines, down from 641)
├── server.config.ts           # NEW - HTTP routing constants
├── server.middleware.ts       # NEW - HTTP utilities
└── server.handlers/
    ├── health.ts              # NEW - health check handler
    └── static.ts              # NEW - static file serving

packages/api/libs/
└── server-context.ts          # NEW - AppData context builders
```

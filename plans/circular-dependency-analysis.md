# Circular Dependency Analysis: @cashflow/api ↔ @cashflow/core

**Generated:** 2026-03-22  
**Runtime:** Bun 1.2.10 • Monorepo (Turborepo v2)

---

## Executive Summary

This document identifies and analyzes circular dependency relationships between the `packages/api` and `packages/core` packages in the Cashflow monorepo.

### Key Finding: ONE ACTUAL CIRCULAR DEPENDENCY DETECTED

| Relationship | Status      | Severity |
| ------------ | ----------- | -------- |
| core → api   | ⚠️ Circular | **HIGH** |
| api → core   | One-way     | Normal   |

---

## Circular Dependency Chain

### Cycle #1: Provider Types Import (HIGH Severity)

```mermaid
graph LR
    subgraph packages/api
        API[packages/api/modules/providers/providers.ts]
    end

    subgraph packages/core
        TABLES[packages/core/db/tables/index.ts]
    end

    TABLES -->|"export * from "../../../api/modules/providers/providers""| API
```

**File Path:** [`packages/core/db/tables/index.ts:3`](packages/core/db/tables/index.ts:3)

```typescript
export * from "../../../api/modules/providers/providers";
```

**Import Chain:**

1. `packages/core/db/tables/index.ts` → exports all from `packages/api/modules/providers/providers.ts`
2. `packages/core/db/schema.ts` → exports from `db/tables/index.ts`
3. `packages/core/index.ts` → exports from `./db`
4. `@cashflow/core` package → barrel export
5. Any api file importing from `@cashflow/core` → creates cycle back to api

**Dependency Depth:** 4 levels

---

## Direct Dependencies: api → core (47 files)

### Analysis Results

| Category                            | Count |
| ----------------------------------- | ----- |
| Files importing from @cashflow/core | 47    |
| Unique import patterns              | 12    |

### Major Import Categories

1. **DB/Schema** (15 files)
   - [`packages/api/db.ts`](packages/api/db.ts)
   - [`packages/api/modules/games/games.ts`](packages/api/modules/games/games.ts)
   - [`packages/api/modules/vip/vip.routes.ts`](packages/api/modules/vip/vip.routes.ts)
   - [`packages/api/modules/operators/operators.routes.ts`](packages/api/modules/operators/operators.routes.ts)
   - And 11 more...

2. **Event Bus** (14 files)
   - [`packages/api/libs/init.ts`](packages/api/libs/init.ts)
   - [`packages/api/modules/gameSession/gameSession.service.ts`](packages/api/modules/gameSession/gameSession.service.ts)
   - [`packages/api/modules/gameplay/bet-processing.service.ts`](packages/api/modules/gameplay/bet-processing.service.ts)
   - And 11 more...

3. **Repositories** (6 files)
   - [`packages/api/modules/vip/vip.service.ts`](packages/api/modules/vip/vip.service.ts)
   - [`packages/api/modules/affiliates/affiliate.service.ts`](packages/api/modules/affiliates/affiliate.service.ts)
   - And 4 more...

4. **Auth** (5 files)
   - [`packages/api/modules/providers/shared/provider-shared.ts`](packages/api/modules/providers/shared/provider-shared.ts)
   - [`packages/api/modules/users/bots.routes.ts`](packages/api/modules/users/bots.routes.ts)
   - And 3 more...

5. **Config/Types** (7 files)
   - [`packages/api/modules/gameSession/session-types.ts`](packages/api/modules/gameSession/session-types.ts)
   - [`packages/api/types.ts`](packages/api/types.ts)
   - And 5 more...

---

## Indirect Dependencies: Related Issues

### Issue #1: Server-Only Code in Client Builds

**File:** [`packages/core/db/index.ts:1`](packages/core/db/index.ts:1)

```typescript
import { env } from "../config/server.env";
```

**Problem:** This import happens at module initialization time, which can cause issues in client builds where server.env is not available.

**Mitigation in Place:** The code uses proxy pattern for lazy initialization:

```typescript
export const db: ReturnType<typeof _useDatabase> = new Proxy(
  {} as ReturnType<typeof _useDatabase>,
  {
    get(_target, prop, receiver) {
      if (!_db) _db = _useDatabase();
      return Reflect.get(_db, prop, receiver);
    },
  },
);
```

---

### Issue #2: Event Types Importing Config

**File:** [`packages/core/events/types.ts:6`](packages/core/events/types.ts:6)

```typescript
import type { ActionResponse, TableUpdateResponse } from "../config/blackjack";
```

**Note:** This is a type-only import, so it doesn't create a runtime circular dependency.

---

## Runtime Issues from Circular Dependencies

### Potential Problems

1. **Undefined Exports at Module Initialization**
   - If api module is imported before core finishes loading, the provider types may be undefined
   - This manifests as runtime errors like "Cannot read properties of undefined"

2. **Module Initialization Order**
   - Bun/TypeScript may fail to resolve the cycle at build time
   - Hot module replacement may behave inconsistently

3. **TypeScript Compilation**
   - May work at compile time but fail at runtime
   - Tree-shaking may not work correctly

---

## Remediation Strategies

### Strategy 1: Extract Provider Types to Core (RECOMMENDED)

**Action:** Move type definitions from `packages/api/modules/providers/providers.ts` to a new file in `packages/core/db/tables/types/` or a dedicated types package.

**Benefits:**

- Completely breaks the circular dependency
- Types remain accessible to both packages
- Minimal refactoring required

**Steps:**

1. Create `packages/core/db/tables/types/providers.ts`
2. Move all interface/type definitions from `packages/api/modules/providers/providers.ts`
3. Update imports in api to use `@cashflow/core` path
4. Remove the `export * from "../../../api/modules/providers/providers"` from core

### Strategy 2: Lazy Loading / Dynamic Imports

**Action:** Use dynamic `import()` to break the cycle at runtime.

**Example:**

```typescript
// Instead of:
import { SomeType } from "@cashflow/core";

// Use:
const { SomeType } = await import("@cashflow/core");
```

**Benefits:**

- Works without refactoring
- Runtime-safe

**Drawbacks:**

- Loses some type safety
- More verbose code

### Strategy 3: Split Core Package

**Action:** Create `packages/core-types` package containing only types.

**Benefits:**

- Clean separation of concerns
- Both api and core can depend on types package
- No circular dependencies possible

**Drawbacks:**

- Larger refactoring effort
- More packages to maintain

---

## Metrics Summary

| Metric                      | Value               |
| --------------------------- | ------------------- |
| Total circular dependencies | 1                   |
| Max chain depth             | 4                   |
| Severity                    | HIGH                |
| Files affected (api)        | 47                  |
| Files affected (core)       | 1 (tables/index.ts) |
| Type-only cycles            | 0                   |

---

## Recommended Next Steps

1. **Immediate:** Move provider types from api to core to fix the circular dependency
2. **Short-term:** Audit all `export *` statements in core for similar issues
3. **Long-term:** Consider creating a `packages/types` package for shared type definitions

---

## Appendix: File Manifest

### Files That Would Need Changes

| File                                          | Change Type                                |
| --------------------------------------------- | ------------------------------------------ |
| `packages/core/db/tables/index.ts`            | Remove export, add new provider types file |
| `packages/api/modules/providers/providers.ts` | Update exports or deprecate                |
| `packages/core/db/tables/types.ts`            | Update re-exports                          |

### Test Files to Verify Fix

- `packages/api/e2e/*.test.ts`
- `packages/core/db/repositories/**/*.test.ts`
- Build verification: `bun run build`

## Code Analysis: [`apps/server/src/main.ts`](apps/server/src/main.ts)

### CRITICAL VIOLATIONS

**1. Using `node:` imports instead of Bun equivalents (ANTI-PATTERN)**

```typescript
// Line 1-2
import { existsSync } from 'node:fs';  // ❌ WRONG
import { join } from 'node:path';       // ❌ WRONG
```

Per project rules: **"Use `node:` imports" → "Use Bun equivalents"**

Should be using `Bun.file()` and its `.exists()` method, not `existsSync` from node:fs. This appears at lines 85, 157.

---

**2. Using `console.log` instead of imported `logger`**

```typescript
// Line 52
console.log(`[${id.slice(0, 8)}]${userInfo} ${method} ${path} ${status} (${duration.toFixed(1)}ms)`);
```

Yet `logger` is imported on line 10. The error handler on line 414 correctly uses `logger.error()`. **Inconsistent logging - use the logger everywhere or nothing.**

---

**3. CORS misconfiguration - `Access-Control-Allow-Credentials: 'true'` with `Access-Control-Allow-Origin: '*'`**

```typescript
// Lines 58-65
'Access-Control-Allow-Origin': '*',           // ❌ WILDCARD
'Access-Control-Allow-Credentials': 'true',   // ❌ INVALID COMBINATION
```

These two settings are **mutually exclusive** per CORS spec. If credentials are allowed, origin cannot be `*`. This will break credential-based auth for cross-origin requests.

---

**4. Token in URL query params (SECURITY ISSUE)**

```typescript
// Lines 186-191
if (pathname.startsWith('/ws/')) {
    const token = url.searchParams.get('token');  // ❌ TOKEN IN URL = LOGGED IN CLEAR TEXT
    if (token) {
        headers = new Headers(req.headers);
        headers.set('authorization', `Bearer ${token}`);
    }
```

Auth tokens in URLs get:
- Logged in server access logs
- Logged in browser history
- Leaked via Referer headers
- Visible in server-side request logs

This is a **significant security vulnerability** for a casino platform handling financial transactions.

---

**5. `shutdownManager.flushRepositories()` called at STARTUP, not shutdown**

```typescript
// Line 108
await shutdownManager.flushRepositories(10);  // ❌ WHY ON STARTUP?
```

This is backwards. The shutdown manager should flush on shutdown, not startup. This suggests either:
- A misunderstanding of the API
- Dead code
- A symptom of missing proper shutdown handlers

---

**6. Debug flag hardcoded as `true` in production code**

```typescript
// Line 107
initRepositories({ redisUrl: env.REDIS_URL, debug: true });  // ❌ SHOULD BE ENV-DRIVEN
```

This `debug: true` should come from `env.LOG_LEVEL === 'debug'` or similar, not hardcoded.

---

### ARCHITECTURAL CONCERNS

**7. `consoleCapture.start()` on line 102** - What is this? If it's a debugging utility, it shouldn't be enabled unconditionally in a server that may run in production.

**8. Monolithic `fetch` handler (~300 lines)** - This violates Single Responsibility Principle. The fetch handler handles:
- CORS preflight
- Auth routes  
- Public static files
- WebSocket upgrades
- oRPC routing
- API docs (Scalar)
- Static file serving
- SPA fallback

Should be broken into route-specific handlers or middleware chain.

---

### RACE CONDITIONS & BUGS

**9. `started` flag with no re-entry handling**

```typescript
// Lines 96, 113, 422-423
let started = false;
// ...
if (!started) {
    // ... server setup
    started = true;
}
```

If `startServer()` is called twice before `started = true` is executed, you get two servers. Also, subsequent calls silently do nothing - this is a anti-pattern for initialization.

---

**10. No graceful shutdown handlers**

No `process.on('SIGTERM', ...)` or `process.on('SIGINT', ...)` to properly shut down:
- Database connections
- Redis connections  
- Game session service
- `stopper` cleanup

---

### SUMMARY

| Severity | Issue |
|----------|-------|
| 🔴 CRITICAL | `node:` imports instead of Bun APIs |
| 🔴 CRITICAL | CORS credentials + wildcard origin = broken |
| 🔴 CRITICAL | Auth token in URL (security) |
| 🟠 HIGH | `console.log` vs `logger` inconsistency |
| 🟠 HIGH | `flushRepositories` called at wrong time |
| 🟠 HIGH | `debug: true` hardcoded |
| 🟡 MEDIUM | 300-line fetch handler needs decomposition |
| 🟡 MEDIUM | No graceful shutdown handlers |
| 🟡 MEDIUM | `started` flag race condition |
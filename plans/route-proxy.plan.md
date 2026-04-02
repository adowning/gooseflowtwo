## Solution: R2 Proxy Route for Game Assets

Based on your [`main.ts`](apps/server/src/main.ts:267) structure and existing patterns, here's how to serve R2 bucket files through your Hono server:

### Architecture Overview

```mermaid
flowchart LR
    subgraph Client
        A[Game iframe] --> B[api.cashflowcasino.com/r2/hacksaw/...]
    end
    subgraph Server
        B --> C[Hono fetch handler]
        C --> D[R2 Proxy Route]
        D --> E[Fetch from r2hacksaw.cashflowcasino.com]
        E --> F[Return file with CORS headers]
    end
    subgraph R2
        F --> G[Cloudflare R2 Bucket]
    end
```

### Implementation Approach

Add a new route handler in [`main.ts`](apps/server/src/main.ts:288) after the health check:

```typescript
// ─── R2 Proxy Routes ────────────────────────────────────────────────────────
if (pathname.startsWith("/r2/")) {
  const pathSegments = pathname.split("/").filter(Boolean);
  const provider = pathSegments[1]; // e.g., "hacksaw"
  const filePath = pathSegments.slice(2).join("/"); // everything after /r2/hacksaw/

  // Provider to R2 bucket URL mapping
  const R2_BUCKETS: Record<string, string> = {
    hacksaw: "https://r2hacksaw.cashflowcasino.com",
    relax: "https://r2relax.cashflowcasino.com",
    nolimit: "https://r2nolimit.cashflowcasino.com",
  };

  const bucketBaseUrl = R2_BUCKETS[provider];
  if (!bucketBaseUrl) {
    const res = corsResponse(404, JSON.stringify({ error: "Unknown provider" }), {
      "Content-Type": "application/json",
    });
    logRequest(req, 404, performance.now() - start, requestCtx.requestId, requestCtx.userId);
    return requestCtx.addHeadersToResponse(res);
  }

  const r2Url = `${bucketBaseUrl}/${filePath}${url.search}`;

  try {
    const r2Response = await fetch(r2Url);
    if (!r2Response.ok) {
      const res = corsResponse(r2Response.status, await r2Response.text());
      logRequest(req, r2Response.status, performance.now() - start, requestCtx.requestId, requestCtx.userId);
      return requestCtx.addHeadersToResponse(res);
    }

    const res = new Response(r2Response.body, {
      status: r2Response.status,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": r2Response.headers.get("Content-Type") || "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
    logRequest(req, 200, performance.now() - start, requestCtx.requestId, requestCtx.userId);
    return requestCtx.addHeadersToResponse(res);
  } catch (error) {
    console.error(`[R2Proxy] Error fetching ${r2Url}:`, error);
    const res = corsResponse(502, JSON.stringify({ error: "Bad Gateway" }), {
      "Content-Type": "application/json",
    });
    logRequest(req, 502, performance.now() - start, requestCtx.requestId, requestCtx.userId);
    return requestCtx.addHeadersToResponse(res);
  }
}
```

### Why This Solves CORS/iframe Issues

| Problem | Solution |
|---------|----------|
| Cross-origin iframe blocked | Same-origin (`api.cashflowcasino.com`) serves both game HTML and assets |
| CORS errors on asset requests | Your server adds `Access-Control-Allow-Origin: *` headers |
| Monkey patching complexity | No need to patch asset URLs - they're already same-origin |
| Cookie/auth issues | Requests go through your server, can inject auth headers |

### Configuration Updates

Add to [`packages/core/config/server.env.ts`](packages/core/config/server.env.ts:63):

```typescript
R2_HACKSAW_BUCKET_URL: z.string().url().optional().default("https://r2hacksaw.cashflowcasino.com"),
R2_RELAX_BUCKET_URL: z.string().url().optional().default("https://r2relax.cashflowcasino.com"),
```

### Updated Patch Files

Your [`hacksawPatch.js`](apps/server/public/hacksawPatch.js) would no longer need to redirect asset URLs - just API calls. The game HTML loaded from `/r2/hacksaw/...` would naturally reference assets at the same origin.

### Usage Example

- **Before**: `https://r2hacksaw.cashflowcasino.com/games/1067/index.html`
- **After**: `https://api.cashflowcasino.com/r2/hacksaw/games/1067/index.html`

This makes all assets appear to come from `api.cashflowcasino.com`, eliminating cross-origin issues with iframes.
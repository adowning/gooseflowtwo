# Server Routing Flow (Hono + Bun)

This diagram illustrates how incoming HTTP requests are processed by the Cashflow server, showing the flow through Bun's `fetch` handler and Hono's route matching system.

## Request Flow Diagram

```mermaid
flowchart TD
    subgraph BunServer["Bun.serve()"]
        Request["Incoming HTTP Request"]
        Request --> ParseURL["Parse URL & Pathname"]
    end

    subgraph WebSocketCheck["WebSocket Path Check"]
        ParseURL --> IsWSPath{Path starts with /ws ?}

        IsWSPath -->|Yes| BuildAuthCtx["buildAppData()<br/>Build auth context from request"]
        BuildAuthCtx --> HasUserCtx{userContext exists?}

        HasUserCtx -->|No| Unauthorized["401 Unauthorized"]
        HasUserCtx -->|Yes| CheckWSType{Check WebSocket Type}

        CheckWSType -->|/ws/proxy/nolimit| NolimitTopic["Set topic: 'nolimit'<br/>Extract session key"]
        CheckWSType -->|/ws/proxy/user| UserTopic["Set topic: 'user'"]
        CheckWSType -->|/ws/SpaceCatKA| KickassTopic["Set topic: 'kickass'"]
        CheckWSType -->|Other| DefaultWSTopic["Default topic handling"]

        NolimitTopic --> WSUpgrade["server.upgrade()"]
        UserTopic --> WSUpgrade
        KickassTopic --> WSUpgrade
        DefaultWSTopic --> WSUpgrade

        WSUpgrade --> UpgradeSuccess{Upgraded?}
        UpgradeSuccess -->|Yes| Response101["101 Switching Protocols"]
        UpgradeSuccess -->|No| Response400["400 Upgrade Failed"]
    end

    subgraph HonoApp["Hono App Routing"]
        IsWSPath -->|No| HonoEntry["Pass to Hono app.fetch(req)"]

        HonoEntry --> CORSMiddleware["CORS Middleware /*"]
        CORSMiddleware --> AuthRoutes["Auth Routes<br/>/api/auth/*"]

        AuthRoutes --> OpenAPIRoutes["OpenAPI Routes<br/>/api-reference"]
        OpenAPIRoutes --> StaticFiles["Static Files Middleware"]

        StaticFiles --> HealthCheck{Health Check?}
        HealthCheck -->|GET /| ResponseOK["200 OK"]
        HealthCheck -->|GET /ping| ResponsePing["200 {status: ok}"]

        HealthCheck -->|No| CasinoRedirect{Path starts with /casino ?}
        CasinoRedirect -->|Yes| CloudFrontRedirect["302 Redirect to CloudFront CDN"]
    end

    subgraph AuthMiddleware["Auth Middleware"]
        CasinoRedirect -->|No| SkipAuthCheck{Skip auth?<br/>/assets/* or contains '.'}
        SkipAuthCheck -->|Yes| NextRoute["Continue to next route"]
        SkipAuthCheck -->|No| CreateContext["createContext()"]

        CreateContext --> ContextResult{Context created?}
        ContextResult -->|No| Response401["401 Unauthorized"]
        ContextResult -->|Yes| StoreContext["Store currentContext"]
        StoreContext --> NextRoute
    end

    subgraph RouteHandlers["Route Handlers (in order)"]
        NextRoute --> ProxyRoute["Proxy Routes<br/>POST /proxy-errors"]

        ProxyRoute --> RPCMatch{RPC Route Match?<br/>/rpc/*}
        RPCMatch -->|Match| RPCHandler["RPCHandler.handle()<br/>oRPC with context"]
        RPCHandler --> RPCResponse{Matched?}
        RPCResponse -->|Yes| ReturnRPC["Return RPC Response"]
        RPCResponse -->|No| NextHandler1["Next Handler"]
        RPCMatch -->|No Match| NextHandler1

        NextHandler1 --> CasinoRoute["Casino Routes<br/>/casino/* redirect"]
        CasinoRoute --> ApiRouteMatch{API Route Match?<br/>/api/rtg/*}

        ApiRouteMatch -->|Match| ApiHandler["OpenAPIHandler.handle()<br/>RTG API"]
        ApiHandler --> ApiResponse{Matched?}
        ApiResponse -->|Yes| ReturnAPI["Return API Response"]
        ApiResponse -->|No| NextHandler2["Next Handler"]
        ApiRouteMatch -->|No Match| NextHandler2

        NextHandler2 --> RefRouteMatch{Reference Route?<br/>/api-reference}
        RefRouteMatch -->|Match| RefHandler["OpenAPIHandler.handle()<br/>API Docs"]
        RefRouteMatch -->|No| NextHandler3["Next Handler"]
        RefHandler --> NextHandler3

        NextHandler3 --> CdcRoutes["CDC Routes<br/>/cdc/stream, /cdc/health, /cdc/ws"]
        CdcRoutes --> SPAFallback["SPA Fallback<br/>Return index.html"]
    end

    subgraph Responses["Response Types"]
        ResponseOK
        ResponsePing
        Response101
        Response400
        Response401
        Unauthorized
        CloudFrontRedirect
        ReturnRPC
        ReturnAPI
        SPAFallback
    end

    style BunServer fill:#e1f5fe
    style WebSocketCheck fill:#fff3e0
    style HonoApp fill:#e8f5e9
    style AuthMiddleware fill:#fce4ec
    style RouteHandlers fill:#f3e5f5
    style Responses fill:#efebe9
```

## Route Registration Order

The order of route registration in [`apps/server/src/app.ts`](apps/server/src/app.ts) is critical for correct matching:

| Order | Route              | Path             | Auth Required | Handler                |
| ----- | ------------------ | ---------------- | ------------- | ---------------------- |
| 1     | CORS               | `/*`             | No            | `cors()` middleware    |
| 2     | Auth               | `/api/auth/*`    | No            | Better-Auth handler    |
| 3     | OpenAPI            | `/api-reference` | No            | Scalar docs            |
| 4     | Static             | `/*`             | No            | Static file middleware |
| 5     | Health             | `/`, `/ping`     | No            | Simple text/JSON       |
| 6     | Casino             | `/casino/*`      | No            | 302 redirect           |
| 7     | Auth Middleware    | `/*`             | Yes\*         | Context creation       |
| 8     | Proxy              | `/proxy-errors`  | No            | Error logging          |
| 9     | RPC                | `/rpc/*`         | Yes           | oRPC handler           |
| 10    | Casino (redundant) | `/casino/*`      | Yes           | Redirect               |
| 11    | API                | `/api/rtg/*`     | Yes           | OpenAPI handler        |
| 12    | Reference          | `/api-reference` | Yes           | OpenAPI docs           |
| 13    | CDC                | `/cdc/*`         | Yes           | SSE/WebSocket          |
| 14    | SPA Fallback       | `*`              | Yes           | index.html             |

\*Auth middleware skips static file paths

## Key Constants

From [`apps/server/src/config/constants.ts`](apps/server/src/config/constants.ts):

```typescript
SERVER_PORT = 3000;
WS_PATH = "/ws";
WS_PROXY_PATH = "/ws/proxy";
API_PREFIX_RTG = "/api/rtg/";
API_PREFIX_REFERENCE = "/api-reference";
API_PREFIX_RPC = "/rpc";
API_AUTH_PREFIX = "/api/auth";
CASINO_PATH_PREFIX = "/casino";
```

## WebSocket Topics

WebSocket connections are routed based on path patterns:

| Path Pattern                 | Topic     | Description           |
| ---------------------------- | --------- | --------------------- |
| `/ws/proxy/nolimit?data=...` | `nolimit` | Nolimit game provider |
| `/ws/proxy/user`             | `user`    | User updates (player) |
| `/ws/SpaceCatKA`             | `kickass` | Kickass arcade games  |
| `/ws` (default)              | varies    | General gameplay      |

## Handler Types

### RPCHandler (oRPC)

- Type-safe RPC calls
- Input validation with Zod
- Error handling with `ORPCError`
- Prefix: `/rpc`

### OpenAPIHandler

- REST API with OpenAPI spec
- Supports RTG game provider format
- Prefix: `/api/rtg/` and `/api-reference`

### Direct Handlers

- Better-Auth: `/api/auth/*`
- CDC SSE: `/cdc/stream`
- CDC Health: `/cdc/health`
- Proxy Errors: `/proxy-errors`

## Error Handling

All handlers use `toErrorResponse()` from `@cashflow/core/errors` for consistent error formatting:

```typescript
// Example error response
{
  code: "BAD_REQUEST",
  message: "Invalid input",
  details: { ... }
}
```

# Routes Report — Hacksaw, RedTiger, Relax

**Generated:** 2026-03-31  
**Scope:** Current routes only (no proposed architecture)  
**Providers:** Hacksaw, RedTiger, Relax

---

## Executive Summary

This report catalogs all current API routes for three game providers: **Hacksaw**, **RedTiger**, and **Relax**. Each route is classified as either:

- **PROXY** — Route forwards/relays to the external provider API without significant platform logic (no wallet checks, no bet tracking, no session management in the handler).
- **PLATFORM** — Route goes through our platform's `gameSessionService`, `processSpin()`, wallet logic, bet tracking, or other platform-specific business logic.

**Key Findings:**
- **Hacksaw** has 7 routes (2 PROXY, 5 PLATFORM)
- **RedTiger** has 3 routes (0 PROXY, 3 PLATFORM)
- **Relax** has 8 routes (1 PROXY, 7 PLATFORM)
- Total: **18 routes** — **3 PROXY (17%)**, **15 PLATFORM (83%)**

The majority of routes are PLATFORM type, indicating deep integration with our session management, wallet, and bet processing infrastructure. Only a few routes act as pure pass-through proxies to provider APIs.

---

## Hacksaw Routes

| # | Route Name | Method | Path | Purpose | Proposed Standard Name | Type |
|---|------------|--------|------|---------|------------------------|------|
| 1 | `authenticate` | POST | `/hacksaw/play/authenticate` | Initializes a Hacksaw game session by calling the provider's authenticate endpoint via `gameSessionService.initialize()`. Filters bet levels based on VIP max bet limits. | `hacksaw.session.init` | **PLATFORM** |
| 2 | `keepAlive` | POST | `/hacksaw/play/keepAlive` | Returns a static keep-alive response to maintain the game client connection. No provider call. | `hacksaw.session.keepAlive` | **PLATFORM** |
| 3 | `gameError` | POST | `/hacksaw/play/gameError` | Accepts game error reports from the client. Returns empty object. No provider call. | `hacksaw.game.error` | **PLATFORM** |
| 4 | `bet` | POST | `/hacksaw/play/bet` | Processes a Hacksaw bet/spin. Routes through `processSpin()` which validates funds, calls the provider API, processes the response, updates wallet, and logs the bet. Handles `win_presentation_complete` via `processGameFinished()`. | `hacksaw.game.bet` | **PLATFORM** |
| 5 | `gameInfo` | POST | `/hacksaw/play/gameInfo` | Fetches game metadata (RTP, rules, etc.) directly from Hacksaw's gameInfo API. Pure pass-through. | `hacksaw.game.info` | **PROXY** |
| 6 | `gameLaunch` | POST | `/hacksaw/play/gameLaunch` | Requests a game launch session from Hacksaw's gameLaunch API. Pure pass-through. | `hacksaw.game.launch` | **PROXY** |
| 7 | `enter` | POST | `/hacksaw/enter` | Creates a game session via `gameSessionService.createGameSession()` and returns a game URL with embedded token. Entry point for launching a Hacksaw game. | `hacksaw.session.enter` | **PLATFORM** |

### Hacksaw Analysis Notes

- **`authenticate`** is PLATFORM because it calls `gameSessionService.initialize()` which manages session state, then applies VIP-based bet level filtering logic before returning.
- **`bet`** is the core gameplay route — it uses `processSpin()` which performs: fund validation → provider API call → win/wager extraction → wallet settlement → bet logging. Full platform integration.
- **`gameInfo`** and **`gameLaunch`** are PROXY routes — they directly `fetch()` the Hacksaw API and return the response without any platform business logic.
- **`keepAlive`** and **`gameError`** are PLATFORM routes because they handle internal platform concerns (connection maintenance, error reporting) even though they don't call the provider.

---

## RedTiger Routes

| # | Route Name | Method | Path | Purpose | Proposed Standard Name | Type |
|---|------------|--------|------|---------|------------------------|------|
| 1 | `authenticate` | POST | `/redtiger/platform/game/settings` | Initializes a RedTiger game session by calling the provider's settings endpoint via `gameSessionService.initialize()`. | `redtiger.session.init` | **PLATFORM** |
| 2 | `spin` | POST | `/redtiger/platform/game/spin` | Processes a RedTiger spin. Routes through `processSpin()` which validates funds, calls the provider API, processes the response, updates wallet, and logs the bet. Includes DB fallback for failed RedTiger responses. | `redtiger.game.spin` | **PLATFORM** |
| 3 | `enter` | POST | `/redtiger/enter` | Creates a game session via `gameSessionService.createGameSession()` and returns a game URL with embedded token. Entry point for launching a RedTiger game. | `redtiger.session.enter` | **PLATFORM** |

### RedTiger Analysis Notes

- **All 3 routes are PLATFORM** — RedTiger has the deepest platform integration with no pure proxy routes.
- **`spin`** includes a unique DB fallback mechanism: if RedTiger returns `success: false`, it queries the `providerResponses` table for a cached response to use as fallback.
- **`enter`** constructs the game URL using a Cloudflare Worker CDN endpoint (`r2-workernew.cashflowcasino.com`).

---

## Relax Routes

| # | Route Name | Method | Path | Purpose | Proposed Standard Name | Type |
|---|------------|--------|------|---------|------------------------|------|
| 1 | `get` | GET | `/relax/get` | Retrieves the active game session and constructs a game URL with jurisdiction and channel parameters. | `relax.session.get` | **PLATFORM** |
| 2 | `funmoneylogin` | POST | `/relax/funmoneylogin` | Initializes a Relax fun-money game session by calling the provider's funmoneylogin endpoint via `gameSessionService.initialize()`. | `relax.session.init` | **PLATFORM** |
| 3 | `play` | POST | `/relax/play` | Processes a Relax game action/spin. Routes through `processSpin()` which validates funds, calls the provider API, processes the response, updates wallet, and logs the bet. Handles INSUFFICIENT_FUNDS errors. | `relax.game.play` | **PLATFORM** |
| 4 | `setsavedsettings` | POST | `/relax/setsavedsettings` | Forwards user settings/preferences directly to Relax's setsavedsettings API. Pure pass-through. | `relax.settings.save` | **PROXY** |
| 5 | `ping` | POST | `/relax/ping` | Returns a static ping response with fun-money balance and reality check data. No provider call. | `relax.session.ping` | **PLATFORM** |
| 6 | `getclientconfig` | GET | `/relax/getclientconfig` | Returns static client configuration (API URLs, autoplay settings, feature flags) for the Relax game client. | `relax.config.get` | **PLATFORM** |
| 7 | `setrealitychecklimits` | POST | `/relax/setrealitychecklimits` | Returns a static reality check response. No provider call. | `relax.limits.set` | **PLATFORM** |
| 8 | `enter` | POST | `/relax/enter` | Creates a game session via `gameSessionService.createGameSession()` and returns a game URL with embedded token and session ID. Entry point for launching a Relax game. | `relax.session.enter` | **PLATFORM** |

### Relax Analysis Notes

- **`setsavedsettings`** is the only PROXY route — it directly `fetch()` the Relax API and returns the response.
- **`ping`**, **`getclientconfig`**, and **`setrealitychecklimits`** return static/hardcoded responses. They are PLATFORM routes because they serve internal platform concerns (client configuration, health checks) even though they don't call the provider.
- **`play`** includes special handling for `INSUFFICIENT_FUNDS` errors, throwing an `ORPCError` with `PAYMENT_REQUIRED` code.
- **`funmoneylogin`** is the initialization route (similar to `authenticate` in other providers) — it uses `mapRelaxToUnified()` to convert Relax's request format to our unified schema.

---

## Summary: PROXY vs PLATFORM

| Provider | PROXY | PLATFORM | Total |
|----------|-------|----------|-------|
| Hacksaw | 2 | 5 | 7 |
| RedTiger | 0 | 3 | 3 |
| Relax | 1 | 7 | 8 |
| **Total** | **3 (17%)** | **15 (83%)** | **18** |

### PROXY Routes (3 total)

| Route | Path | Reason |
|-------|------|--------|
| Hacksaw `gameInfo` | `/hacksaw/play/gameInfo` | Direct fetch to Hacksaw gameInfo API |
| Hacksaw `gameLaunch` | `/hacksaw/play/gameLaunch` | Direct fetch to Hacksaw gameLaunch API |
| Relax `setsavedsettings` | `/relax/setsavedsettings` | Direct fetch to Relax setsavedsettings API |

### PLATFORM Routes (15 total)

All other routes use one or more of:
- `gameSessionService.initialize()` — Provider session initialization
- `gameSessionService.createGameSession()` — Session creation with DB persistence
- `gameSessionService.getActiveSessionByUserId()` — Session retrieval
- `processSpin()` — Full bet processing pipeline (fund validation → provider call → wallet settlement → logging)
- Static response generation for internal platform concerns

---

## Recommendations

1. **Standardize Route Naming:** Current route names are inconsistent across providers (e.g., `authenticate` vs `funmoneylogin` vs `settings`). Adopt a consistent pattern: `{provider}.{domain}.{action}` (e.g., `hacksaw.session.init`, `redtiger.game.spin`).

2. **Consolidate Enter Routes:** All three providers have an `enter` route that creates a session and returns a game URL. This could be unified into a single `gameSession.enter` route that accepts a provider parameter.

3. **Extract Static Response Routes:** Routes like `keepAlive`, `ping`, `getclientconfig`, and `setrealitychecklimits` return hardcoded data. Consider moving these to a static configuration service or CDN to reduce server load.

4. **PROXY Route Optimization:** The 3 PROXY routes could potentially be moved to edge functions (Cloudflare Workers) to reduce latency and server load, since they don't require platform business logic.

5. **Error Handling Consistency:** Hacksaw's `bet` route returns error objects (`{ error: "NSF" }`), while Relax's `play` route throws `ORPCError`. Standardize error response format across all providers.

6. **Session Initialization Pattern:** All `authenticate`/`funmoneylogin` routes follow the same pattern: call `gameSessionService.initialize()` → return provider response. This could be abstracted into a shared provider initialization middleware.

7. **Bet Processing Pipeline:** The `processSpin()` function is already well-abstracted and shared across all three providers. Consider extending this pattern to other common operations (session init, settings sync).

8. **Documentation Gap:** The `gameError` route in Hacksaw accepts errors but doesn't log or process them. Consider adding error logging/monitoring for production observability.

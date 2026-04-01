# Provider Route Analysis

Generated: 2026-03-30

---

## Hacksaw Gaming (`hacksaw.router.ts`)

| Route Name | Path | Method | Input Schema | Service Methods Called | Conditional? | Type |
|------------|------|--------|--------------|------------------------|--------------|------|
| `authenticate` | `/hacksaw/play/authenticate` | POST | `HacksawAuthenticateRequestSchema` | `gameSessionService.initialize()`, `vipService.getVipInfo()`, `gameSessionService.updateBetLevels()` | **Yes** - VIP max bet filtering (lines 68-99) | Service |
| `keepAlive` | `/hacksaw/play/keepAlive` | POST | `z.record(z.string(), z.unknown())` | None | No | **Hardcoded** |
| `gameError` | `/hacksaw/play/gameError` | POST | `z.record(z.string(), z.unknown())` | None | No | **Hardcoded** |
| `bet` | `/hacksaw/play/bet` | POST | `HacksawBetRequestSchema` | `gameSessionService.getActiveSessionByUserId()`, `providerIntegrationService.processGameFinished()`, `processSpin()` | **Yes** - If `continueInstructions.action === "win_presentation_complete"`, calls `processGameFinished()`, otherwise `processSpin()` | Service |
| `gameInfo` | `/hacksaw/play/gameInfo` | POST | `GameInfoQuerySchema` | None (direct fetch) | No | **Proxy** |
| `gameLaunch` | `/hacksaw/play/gameLaunch` | POST | `GameLaunchBodySchema` | None (direct fetch) | No | **Proxy** |
| `enter` | `/hacksaw/enter` | POST | `HacksawEnterSchema` | `gameSessionService.createGameSession()` | No | Service |

### Hacksaw Input Schemas (from `schema.ts`)

| Schema Name | Fields |
|-------------|--------|
| `HacksawAuthenticateRequestSchema` | `branding`, `channel`, `currency`, `gameId`, `gameVersion`, `languageCode`, `mode`, `partner`, `seq`, `token`, `userAgent` |
| `HacksawBetRequestSchema` | `autoplay?`, `bets?`, `offerId?`, `promotionId?`, `seq?`, `sessionUuid?`, `roundId?`, `continueInstructions?` |
| `HacksawWinRequestSchema` | `seq`, `sessionUuid`, `roundId`, `continueInstructions`, `bets?` |
| `HacksawEnterSchema` | `gameName`, `gameId`, `version?` |
| `GameInfoQuerySchema` (inline) | `gameId`, `currency`, `rm`, `jurisdiction`, `partner?` |
| `GameLaunchBodySchema` (inline) | `channel`, `gameId`, `loadTime`, `mode`, `packageName`, `resolution`, `sessionUuid`, `token`, `userAgent`, `version`, `partner?`, `playerId?` |

---

## Relax Gaming (`relax.router.ts`)

| Route Name | Path | Method | Input Schema | Service Methods Called | Conditional? | Type |
|------------|------|--------|--------------|------------------------|--------------|------|
| `get` | `/relax/get` | GET | None | `gameSessionService.getActiveSessionByUserId()` | No | Service |
| `funmoneylogin` | `/relax/funmoneylogin` | POST | `RelaxInitRequestSchema` | `gameSessionService.initialize()` | No | Service |
| `play` | `/relax/play` | POST | `RelaxInitRequestSchema` | `gameSessionService.getActiveSessionByUserId()`, `processSpin()` | **Yes** - Checks `input.ga` exists before proceeding; NSF error handling (lines 67-101) | Service |
| `setsavedsettings` | `/relax/setsavedsettings` | POST | `RelaxInitRequestSchema` | None (direct fetch to RELAXG_API) | No | **Proxy** |
| `ping` | `/relax/ping` | POST | None | None | No | **Hardcoded** |
| `getclientconfig` | `/relax/getclientconfig` | GET | `z.record(z.string(), z.unknown())` | None | No | **Hardcoded** |
| `setrealitychecklimits` | `/relax/setrealitychecklimits` | POST | None | None | No | **Hardcoded** |
| `enter` | `/relax/enter` | POST | `RelaxEnterSchema` | `gameSessionService.createGameSession()` | **Yes** - Validates `gameName` exists (lines 222-224) | Service |

### Relax Input Schemas (from `schema.ts`)

| Schema Name | Fields |
|-------------|--------|
| `RelaxInitRequestSchema` | `userid?`, `mode?`, `partnerid?`, `channel?`, `clientid?`, `g?`, `immediatePayouts?`, `clientversion?`, `jurisdiction?` (passthrough) |
| `RelaxSpinRequestSchema` | `g`, `sid`, `ba?`, `ga?`, `timestamp?` (passthrough) |
| `RelaxGameFinishedRequestSchema` | `g`, `sid`, `restoreVersion?` |
| `RelaxPingRequestSchema` | `sid` |
| `RelaxSettingsRequestSchema` | `sid`, `savedSettings?` (passthrough) |
| `RelaxSourceSchema` | `g`, `sid`, `ba?`, `ga?`, `timestamp?`, `win?` |
| `RedTigerRequestSchema` | `token?`, `sessionId`, `playMode`, `gameId`, `userData`, `custom`, `temporary?`, `stake?` (passthrough) |
| `RelaxEnterSchema` (inline) | `gameName?` |

---

## Red Tiger (`redtiger.router.ts`)

| Route Name | Path | Method | Input Schema | Service Methods Called | Conditional? | Type |
|------------|------|--------|--------------|------------------------|--------------|------|
| `authenticate` | `/redtiger/platform/game/settings` | POST | `RedTigerSettingsRequestSchema` | `gameSessionService.initialize()` | No | Service |
| `spin` | `/redtiger/platform/game/spin` | POST | `RedTigerSpinInputSchema` | `gameSessionService.getActiveSessionByUserId()`, `processSpin()` | **Yes** - Validates active session exists and `gameId` present (lines 44-56) | Service |
| `enter` | `/redtiger/enter` | POST | `RedTigerEnterSchema` | `gameSessionService.createGameSession()` | No | Service |

### Red Tiger Input Schemas (from `schema.ts`)

| Schema Name | Fields |
|-------------|--------|
| `RedTigerSettingsRequestSchema` | `data: { token?, sessionId, playMode, gameId, userData, custom, temporary? }` |
| `RedTigerSpinInputSchema` | `data: { token, sessionId, playMode, gameId, userData, custom, stake, bonusId?, extras?, gameMode }` |
| `RedTigerSpinRequestSchema` | `token`, `sessionId`, `playMode`, `gameId`, `userData`, `custom`, `stake`, `bonusId?`, `extras?`, `gameMode` |
| `RedTigerEnterSchema` (inline) | `gameName` |

---

## Summary

| Provider | Total Routes | Service Calls | Proxy Routes | Hardcoded Routes | Routes with Conditionals |
|----------|--------------|---------------|--------------|------------------|--------------------------|
| Hacksaw | 7 | 4 | 2 | 2 | 2 |
| Relax | 8 | 4 | 1 | 3 | 2 |
| Red Tiger | 3 | 3 | 0 | 0 | 1 |

### Key Observations

1. **Hacksaw** has the most complex conditional logic:
   - `authenticate` filters bet levels based on VIP `maxBetUnlock` benefit
   - `bet` routes to different service methods based on `continueInstructions.action`

2. **Relax** has multiple hardcoded routes for client configuration and reality check:
   - `ping`, `getclientconfig`, `setrealitychecklimits` all return static data
   - `setsavedsettings` is a pure proxy to Relax Gaming API

3. **Red Tiger** is the simplest with only 3 routes, all following a straightforward service pattern with minimal conditional validation.

4. **Common patterns**:
   - All providers have an `enter` route for session creation
   - All providers use `gameSessionService` for session management
   - All providers use `processSpin()` for gameplay (when applicable)

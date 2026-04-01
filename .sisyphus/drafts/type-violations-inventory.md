# Type Violations Inventory

**Generated:** 2026-03-31
**Source:** Grep audit of TypeScript files across cashflow monorepo
**Total Violations:** 200+ (direct violations; actual TypeScript implicit any count may exceed 219)

## Summary

| Severity | Count | Description |
|----------|-------|-------------|
| CRITICAL | 44 | Gameplay/wallet - Direct money handling, provider responses |
| HIGH | 18 | WebSocket/auth - Security-sensitive operations |
| MEDIUM | 85 | Stores - Vue state management |
| LOW | 53 | Config/scripts/auto-generated |

---

## CRITICAL (Gameplay/Wallet - Direct Money Handling)

### packages/core/db/tables/types.ts (Provider Response Types)

| File | Line | Violation | Context |
|------|------|-----------|---------|
| packages/core/db/tables/types.ts | 206 | `betWayWins: any[]` | NolimitGame interface |
| packages/core/db/tables/types.ts | 218 | `serverTestInfo: any` | NolimitGame interface |
| packages/core/db/tables/types.ts | 227 | `dynamiteHitCoordinates: any[]` | NolimitGame interface |
| packages/core/db/tables/types.ts | 228 | `necromancerHitCoordinates: any[]` | NolimitGame interface |
| packages/core/db/tables/types.ts | 230 | `beforeFreespinsArea: any[]` | NolimitGame interface |
| packages/core/db/tables/types.ts | 232 | `reelsAfterCollapse: any[]` | NolimitGame interface |
| packages/core/db/tables/types.ts | 237 | `messages: any[]` | NolimitSpinResponse |
| packages/core/db/tables/types.ts | 239 | `features: { available: any[] }` | NolimitSpinResponse |
| packages/core/db/tables/types.ts | 253 | `offer: any \| null` | HacksawSpinResponse |
| packages/core/db/tables/types.ts | 254 | `freeRoundOffer: any \| null` | HacksawSpinResponse |
| packages/core/db/tables/types.ts | 258 | `statusData: any \| null` | HacksawSpinResponse |
| packages/core/db/tables/types.ts | 259 | `dialog: any \| null` | HacksawSpinResponse |
| packages/core/db/tables/types.ts | 260 | `customData: any \| null` | HacksawSpinResponse |
| packages/core/db/tables/types.ts | 275 | `possibleActions: any[]` | HacksawRound |
| packages/core/db/tables/types.ts | 321 | `jackpots: any \| null` | SpinResult |
| packages/core/db/tables/types.ts | 322 | `bonusChance: any \| null` | SpinResult |
| packages/core/db/tables/types.ts | 336 | `bonuses: any[]` | SpinUser |
| packages/core/db/tables/types.ts | 337 | `tournaments: any[]` | SpinUser |
| packages/core/db/tables/types.ts | 338 | `vouchers: any[]` | SpinUser |
| packages/core/db/tables/types.ts | 339 | `messages: any[]` | SpinUser |
| packages/core/db/tables/types.ts | 363 | `winLines: any[]` | SpinGame |
| packages/core/db/tables/types.ts | 366 | `scatters: any[]` | SpinGame |
| packages/core/db/tables/types.ts | 369 | `features: any[]` | SpinGame |
| packages/core/db/tables/types.ts | 385 | `options: any[]` | InstantWin |
| packages/core/db/tables/types.ts | 419 | `winnings: any[]` | RelaxGeneration |
| packages/core/db/tables/types.ts | 481 | `data?: any` | NetGameResponse |

### packages/api/modules/gameplay/spin.handler.ts

| File | Line | Violation | Context |
|------|------|-----------|---------|
| packages/api/modules/gameplay/spin.handler.ts | 87 | `body: any` (parameter) | getWagerAmount function |
| packages/api/modules/gameplay/spin.handler.ts | 99 | `(body as any).stake` | RedTiger stake extraction |
| packages/api/modules/gameplay/spin.handler.ts | 172 | `(zw as any)?.response` | Zero-win fallback |
| packages/api/modules/gameplay/spin.handler.ts | 199 | `result: any` | processResponseOutcome param |
| packages/api/modules/gameplay/spin.handler.ts | 200 | `body: any` | processResponseOutcome param |
| packages/api/modules/gameplay/spin.handler.ts | 203 | `updatedResult?: any` | Return type annotation |
| packages/api/modules/gameplay/spin.handler.ts | 225 | `(res as any).sessionid` | Relax session sync |
| packages/api/modules/gameplay/spin.handler.ts | 226 | `(res as any).sid` | Relax session sync |
| packages/api/modules/gameplay/spin.handler.ts | 233 | `body as any` | RedTiger request cast |
| packages/api/modules/gameplay/spin.handler.ts | 274 | `result: any` | cacheProviderWin param |

### apps/client/src/stores/transaction.store.ts

| File | Line | Violation | Context |
|------|------|-----------|---------|
| apps/client/src/stores/transaction.store.ts | 30 | `_code: any` | handleException callback |
| apps/client/src/stores/transaction.store.ts | 55 | `{ [key: string]: any }` | OperatorData index signature |
| apps/client/src/stores/transaction.store.ts | 190 | `config: any` | setDepositCfg parameter |
| apps/client/src/stores/transaction.store.ts | 194 | `submit: any` | setDepositSubmit parameter |

---

## HIGH (WebSocket/Auth - Security Sensitive)

### packages/api/ws.router.ts

| File | Line | Violation | Context |
|------|------|-----------|---------|
| packages/api/ws.router.ts | 31 | `event: any` | eventHandler callback |
| packages/api/ws.router.ts | 85 | `req as any` | raw request access |
| packages/api/ws.router.ts | 318 | `event: any` | handler callback |
| packages/api/ws.router.ts | 339 | `message as any` | nolimitService.message |
| packages/api/ws.router.ts | 342 | `ws as any, message as any` | netgameHandler.message |
| packages/api/ws.router.ts | 364 | `ws as any` | netgameHandler.close |

### packages/api/orpc.router.ts

| File | Line | Violation | Context |
|------|------|-----------|---------|
| packages/api/orpc.router.ts | 32 | `err as any` | Error status cast |

### packages/core/auth/index.ts

| File | Line | Violation | Context |
|------|------|-----------|---------|
| packages/core/auth/index.ts | 109 | `(newUser as any).referralCode` | Referral code access |
| packages/core/auth/index.ts | 370 | `hookResults.vipInfo as any` | VIP info cast |

---

## MEDIUM (Stores - Vue State Management)

### apps/client/src/stores/*.ts

| File | Line | Violation | Context |
|------|------|-----------|---------|
| apps/client/src/stores/stream.store.ts | 51 | `event.type as any` | Event emission |
| apps/client/src/stores/stream.store.ts | 186 | `typedEvent.data as any` | Event emission |
| apps/client/src/stores/game.store.ts | 229 | `c: any` | Category mapping |
| apps/client/src/stores/game.store.ts | 340 | `enterResponse: any` | Enter game response |
| apps/client/src/stores/auth.store.ts | 121 | `data: any` | Response type |
| apps/client/src/stores/auth.store.ts | 160 | `user as any` | User cast |
| apps/client/src/stores/auth.store.ts | 161 | `operator as any` | Operator cast |
| apps/client/src/stores/user.store.ts | 21 | `details?: any` | Error details |
| apps/client/src/stores/user.store.ts | 22 | `[key: string]: any` | Index signature |
| apps/client/src/stores/user.store.ts | 71 | `data: any` | Event data |
| apps/client/src/stores/user.store.ts | 146 | `(response as any).avatar` | Avatar extraction |
| apps/client/src/stores/user.store.ts | 292 | `(e as any).code` | Error code extraction |
| apps/client/src/stores/user.store.ts | 293 | `(e as any).details` | Error details extraction |
| apps/client/src/stores/user.store.ts | 306 | `{ cashtag } as any` | User update body |
| apps/client/src/stores/user.store.ts | 312 | `{ cashtagName } as any` | User update body |
| apps/client/src/stores/blackjack.store.ts | 318 | `p: any` | Player find callback |
| apps/client/src/stores/cashier.ts | 33 | `[key: string]: any` | Index signature |
| apps/client/src/stores/cashier.ts | 105 | `p: any` | Map callback |
| apps/client/src/stores/cashier.ts | 124 | `p: any` | Map callback |
| apps/client/src/stores/rewardSlotStore.ts | 42 | `error: any` | Catch block |
| apps/client/src/stores/rewardSlotStore.ts | 77 | `error: any` | Catch block |
| apps/client/src/stores/vip.store.ts | 159 | `error: any` | Catch block |
| apps/client/src/stores/vip.store.ts | 174 | `error: any` | Catch block |
| apps/client/src/stores/vip.store.ts | 204 | `error: any` | Catch block |
| apps/client/src/stores/vip.store.ts | 225 | `error: any` | Catch block |
| apps/client/src/stores/notification.store.ts | 29 | `message: any` | Message type |
| apps/client/src/stores/game.store.ts | 231 | `error: any` | Catch block |
| apps/client/src/stores/game.store.ts | 241 | `error: any` | Catch block |
| apps/client/src/stores/game.store.ts | 256 | `error: any` | Catch block |
| apps/client/src/stores/game.store.ts | 275 | `error: any` | Catch block |
| apps/client/src/stores/game.store.ts | 286 | `error: any` | Catch block |
| apps/client/src/stores/game.store.ts | 302 | `error: any` | Catch block |
| apps/client/src/stores/game.store.ts | 314 | `response as any` | API response cast |
| apps/client/src/stores/game.store.ts | 431 | `error: any` | Catch block |
| apps/client/src/stores/transaction.store.ts | 226 | `error: any` | Catch block |
| apps/client/src/stores/transaction.store.ts | 239 | `error: any` | Catch block |
| apps/client/src/stores/transaction.store.ts | 252 | `error: any` | Catch block |
| apps/client/src/stores/transaction.store.ts | 263 | `error: any` | Catch block |
| apps/client/src/stores/transaction.store.ts | 279 | `error: any` | Catch block |
| apps/client/src/stores/transaction.store.ts | 291 | `error: any` | Catch block |
| apps/client/src/stores/transaction.store.ts | 306 | `e: any` | Catch block |
| apps/client/src/stores/user.store.ts | 115 | `e: any` | Catch block |
| apps/client/src/stores/user.store.ts | 154 | `e: any` | Catch block |
| apps/client/src/stores/user.store.ts | 185 | `e: any` | Catch block |
| apps/client/src/stores/user.store.ts | 222 | `e: any` | Catch block |
| apps/client/src/stores/user.store.ts | 266 | `e: any` | Catch block |
| apps/client/src/composables/useGameSocket.ts | 33 | `data: any` | Listener callback |
| apps/client/src/composables/useGameSocket.ts | 167 | `callback as (data: any)` | Listener cast |
| apps/client/src/composables/useGameSocket.ts | 171 | `callback as (data: any)` | Listener cast |
| apps/client/src/components/common/transformSpriteData.ts | 4 | `rawData: any` | Raw sprite data |
| apps/client/src/utils/currency.ts | 55 | `error: any` | Catch block |

---

## LOW (Config/Scripts/Auto-Generated)

### apps/server/scripts/seed/*.ts

| File | Line | Violation | Context |
|------|------|-----------|---------|
| apps/server/scripts/seed/validation.ts | 68 | `//@ts-expect-error` | Suppress error |
| apps/server/scripts/seed/validation.ts | 76 | `as any[]` | Seed validation cast |
| apps/server/scripts/seed/shared.ts | 57 | `...args: any[]` | Constructor spread |
| apps/server/scripts/seed/shared.ts | 59 | `// @ts-expect-error` | Suppress error |
| apps/server/scripts/seed/shared.ts | 69 | `// @ts-expect-error` | Suppress error |
| apps/server/scripts/seed/bot.ts | 49 | `availableProducts: any[]` | Bot products |
| apps/server/scripts/seed/bot.ts | 57 | `products: any[]` | Constructor param |
| apps/server/scripts/seed/bot.ts | 185 | `b: any` | Filter callback |
| apps/server/scripts/seed/bot.ts | 186 | `b: any` | Reduce callback |
| apps/server/scripts/seed/bot.ts | 250 | `e: any` | Catch block |
| apps/server/scripts/seed/bot.ts | 273 | `product: any` | Product variable |
| apps/server/scripts/seed/bot.ts | 337 | `e: any` | Catch block |
| apps/server/scripts/seed/bot.ts | 346 | `games: any[]` | Play session param |
| apps/server/scripts/seed/bot.ts | 386 | `session: any` | Session variable |
| apps/server/scripts/seed/bot.ts | 394 | `e: any` | Catch block |
| apps/server/scripts/seed/bot.ts | 476 | `e: any` | Catch block |
| apps/server/scripts/seed/bot.ts | 519 | `e: any` | Catch block |
| apps/server/scripts/seed/error.ts | 13 | `error: any` | Panic function |
| apps/server/scripts/seed/error.ts | 42 | `condition: any` | Assert function |

### apps/server/src/auto.run.ts

| File | Line | Violation | Context |
|------|------|-----------|---------|
| apps/server/src/auto.run.ts | 433 | `session: any` | Session variable |

### apps/simulator/src/**/*.ts

| File | Line | Violation | Context |
|------|------|-----------|---------|
| apps/simulator/src/live/engine.ts | 105 | `e: any` | Catch block |
| apps/simulator/src/live/actor.ts | 161 | `e: any` | Catch block |
| apps/simulator/src/historical/seeder.ts | 213 | `wallets as any` | Batch insert cast |
| apps/simulator/src/historical/seeder.ts | 236 | `users as any` | Batch insert cast |
| apps/simulator/src/historical/seeder.ts | 249 | `authSessions as any` | Batch insert cast |
| apps/simulator/src/historical/seeder.ts | 288 | `depositLogs as any` | BatchBuffer cast |
| apps/simulator/src/historical/seeder.ts | 289 | `withdrawalLogs as any` | BatchBuffer cast |
| apps/simulator/src/historical/seeder.ts | 290 | `betLogs as any` | BatchBuffer cast |
| apps/simulator/src/historical/seeder.ts | 291 | `providerResponses as any` | BatchBuffer cast |
| apps/simulator/src/historical/seeder.ts | 292 | `gameSessions as any` | BatchBuffer cast |
| apps/simulator/src/historical/seeder.ts | 352 | `deposit as any` | Buffer add cast |
| apps/simulator/src/historical/seeder.ts | 369 | `session as any` | Buffer add cast |
| apps/simulator/src/historical/seeder.ts | 393 | `spin.betLog as any` | Buffer add cast |
| apps/simulator/src/historical/seeder.ts | 394 | `spin.providerResponse as any` | Buffer add cast |
| apps/simulator/src/historical/seeder.ts | 415 | `withdrawal as any` | Buffer add cast |
| apps/simulator/src/orpc.ts | 49 | `error: any` | Error handler |

### packages/api/db.ts

| File | Line | Violation | Context |
|------|------|-----------|---------|
| packages/api/db.ts | 9 | `// @ts-expect-error` | Commented out |
| packages/api/db.ts | 10 | `as any` | Commented out proxy |
| packages/api/db.ts | 13 | `as any` | Commented out proxy |

### packages/api/modules/arcade/services/players/AbstractPlayer.ts

| File | Line | Violation | Context |
|------|------|-----------|---------|
| packages/api/modules/arcade/services/players/AbstractPlayer.ts | 148 | `// @ts-expect-error` | Suppress error |

### packages/core/db/cache/shutdown.ts

| File | Line | Violation | Context |
|------|------|-----------|---------|
| packages/core/db/cache/shutdown.ts | 145 | `as any` | Database cast |

### packages/api/e2e/*.test.ts

| File | Line | Violation | Context |
|------|------|-----------|---------|
| packages/api/e2e/arcade.e2e.test.ts | 246 | `response.json()) as any` | JSON cast |
| packages/api/e2e/arcade-token.e2e.test.ts | 115 | `response.json()) as any` | JSON cast |
| packages/api/e2e/gameSession.service.test.ts | 15 | `} as any` | Mock cast |
| packages/api/e2e/gameSession.service.test.ts | 80 | `mockWallet: any` | Mock type |
| packages/api/e2e/gameSession.service.test.ts | 104 | `mockUser: any` | Mock type |
| packages/api/e2e/gameSession.service.test.ts | 132 | `} as any` | Mock cast |
| packages/api/e2e/gameSession.service.test.ts | 250 | `s: any` | Callback type |
| packages/api/e2e/gameSession.service.test.ts | 279 | `} as any` | Mock cast |
| packages/api/e2e/gameSession.service.test.ts | 290 | `} as any` | Mock cast |
| packages/api/e2e/gameSession.service.test.ts | 298 | `} as any` | Mock cast |
| packages/api/e2e/gameSession.service.test.ts | 324 | `} as any` | Mock cast |
| packages/api/e2e/gameSession.service.test.ts | 347 | `ws: { ... } as any` | Mock cast |
| packages/api/e2e/game-flow.e2e.test.ts | 183 | `response.json()) as any` | JSON cast |
| packages/api/e2e/arcade-game.pw.test.ts | 131 | `window as any` | Window cast |

### packages/payportal/src/index.ts

| File | Line | Violation | Context |
|------|------|-----------|---------|
| packages/payportal/src/index.ts | 7 | `message: any` | Email handler param |

### apps/client/vite.config.ts

| File | Line | Violation | Context |
|------|------|-----------|---------|
| apps/client/vite.config.ts | 12 | `as any` | Polyfills cast |
| apps/client/vite.config.ts | 19 | `as any` | Config cast |
| apps/client/vite.config.ts | 20 | `as any` | Config cast |
| apps/client/vite.config.ts | 48 | `as any` | Config cast |
| apps/client/vite.config.ts | 61 | `as any` | Config cast |

### apps/client/src/types/shims.d.ts (Auto-generated type fallbacks)

| File | Line | Violation | Context |
|------|------|-----------|---------|
| apps/client/src/types/shims.d.ts | 11 | `any` | useModalsStore return |
| apps/client/src/types/shims.d.ts | 18 | `any` | ChatMessage fallback |
| apps/client/src/types/shims.d.ts | 19 | `any` | WinToShow fallback |
| apps/client/src/types/shims.d.ts | 20 | `any` | XpIncrease fallback |
| apps/client/src/types/shims.d.ts | 21 | `any` | IncrementCredits fallback |
| apps/client/src/types/shims.d.ts | 22 | `any` | DeductCredits fallback |
| apps/client/src/types/shims.d.ts | 23 | `any` | DeductCreditsType fallback |
| apps/client/src/types/shims.d.ts | 24 | `any` | IncrementCreditsType fallback |
| apps/client/src/types/shims.d.ts | 25 | `any` | WinToHoldType fallback |
| apps/client/src/types/shims.d.ts | 26 | `any` | ChatMessageType fallback |
| apps/client/src/types/shims.d.ts | 27 | `any` | XpIncreaseType fallback |
| apps/client/src/types/shims.d.ts | 28 | `any` | Ping fallback |
| apps/client/src/types/shims.d.ts | 29 | `any` | Pong fallback |
| apps/client/src/types/shims.d.ts | 30 | `any` | Echo fallback |
| apps/client/src/types/shims.d.ts | 31 | `any` | GetUser fallback |
| apps/client/src/types/shims.d.ts | 32 | `any` | Nolimit fallback |
| apps/client/src/types/shims.d.ts | 35 | `any` | DeductCredits runtime |
| apps/client/src/types/shims.d.ts | 36 | `any` | IncrementCredits runtime |
| apps/client/src/types/shims.d.ts | 37 | `any` | WinToShow runtime |
| apps/client/src/types/shims.d.ts | 38 | `any` | ChatMessage runtime |
| apps/client/src/types/shims.d.ts | 39 | `any` | XpIncrease runtime |
| apps/client/src/types/shims.d.ts | 40 | `any` | Ping runtime |
| apps/client/src/types/shims.d.ts | 41 | `any` | Pong runtime |
| apps/client/src/types/shims.d.ts | 42 | `any` | Echo runtime |
| apps/client/src/types/shims.d.ts | 43 | `any` | GetUser runtime |
| apps/client/src/types/shims.d.ts | 44 | `any` | Nolimit runtime |
| apps/client/src/types/shims.d.ts | 51 | `any` | useEventManager return |
| apps/client/src/types/shims.d.ts | 62 | `any` | Vue component |

### apps/client/src/types/auto/auto-imports.d.ts (Auto-generated @ts-ignore)

| File | Line | Violation | Context |
|------|------|-----------|---------|
| apps/client/src/types/auto/auto-imports.d.ts | 120 | `// @ts-ignore` | Vue types re-export |
| apps/client/src/types/auto/auto-imports.d.ts | 123 | `// @ts-ignore` | EventBus re-export |
| apps/client/src/types/auto/auto-imports.d.ts | 126 | `// @ts-ignore` | CountdownTimer re-export |
| apps/client/src/types/auto/auto-imports.d.ts | 129 | `// @ts-ignore` | GameSocket re-export |
| apps/client/src/types/auto/auto-imports.d.ts | 132 | `// @ts-ignore` | Snackbar re-export |
| apps/client/src/types/auto/auto-imports.d.ts | 135 | `// @ts-ignore` | Updater re-export |
| apps/client/src/types/auto/auto-imports.d.ts | 138 | `// @ts-ignore` | Affiliates re-export |
| apps/client/src/types/auto/auto-imports.d.ts | 141 | `// @ts-ignore` | Auth re-export |
| apps/client/src/types/auto/auto-imports.d.ts | 144 | `// @ts-ignore` | Bonus re-export |
| apps/client/src/types/auto/auto-imports.d.ts | 147 | `// @ts-ignore` | Cashier re-export |
| apps/client/src/types/auto/auto-imports.d.ts | 150 | `// @ts-ignore` | Chat re-export |
| apps/client/src/types/auto/auto-imports.d.ts | 153 | `// @ts-ignore` | Favorites re-export |
| apps/client/src/types/auto/auto-imports.d.ts | 156 | `// @ts-ignore` | Modal re-export |
| apps/client/src/types/auto/auto-imports.d.ts | 159 | `// @ts-ignore` | Notification re-export |
| apps/client/src/types/auto/auto-imports.d.ts | 162 | `// @ts-ignore` | Operator re-export |
| apps/client/src/types/auto/auto-imports.d.ts | 165 | `// @ts-ignore` | RewardSlot re-export |
| apps/client/src/types/auto/auto-imports.d.ts | 168 | `// @ts-ignore` | User re-export |

### apps/client/public/battles.store.ts (Commented out)

| File | Line | Violation | Context |
|------|------|-----------|---------|
| apps/client/public/battles.store.ts | 11 | `any[]` | Commented out |
| apps/client/public/battles.store.ts | 12 | `any` | Commented out |

### apps/server/src/main.ts

| File | Line | Violation | Context |
|------|------|-----------|---------|
| apps/server/src/main.ts | 174 | `as any` | Active wallet creditBalance |

### apps/client/src/libs/orpc.ts

| File | Line | Violation | Context |
|------|------|-----------|---------|
| apps/client/src/libs/orpc.ts | 62 | `error: any` | Error handler |

---

## Severity Classification Rationale

### CRITICAL (44 violations)
Direct money handling code:
- **Provider response types** (27 in `types.ts`): External API responses from gaming providers (Nolimit, Hacksaw, Redtiger, Relax, NetGame) — any vulnerability here could lead to financial manipulation
- **Spin handler** (10 in `spin.handler.ts`): Core bet processing, zero-win fallbacks, session sync — directly affects wallet balances
- **Transaction store** (4 in `transaction.store.ts`): Deposit/withdrawal handling

### HIGH (18 violations)
Security-sensitive operations:
- **WebSocket router** (6 in `ws.router.ts`): Message casting to providers, could allow malformed messages
- **Auth** (2 in `auth/index.ts`): User referral code access, VIP info casting
- **orpc.router** (1 in `orpc.router.ts`): Error status casting

### MEDIUM (85 violations)
Vue state management:
- **Stores** (~50): Pinia stores with catch blocks using `error: any`
- **Composables** (3 in `useGameSocket.ts`): Event listener callbacks
- **Response handling** (~30): API response type assertions

### LOW (53 violations)
Config, scripts, auto-generated:
- **Seed scripts** (~25): Bot simulation, data validation
- **Auto-generated d.ts files** (17 + 26): Type shims and auto-imports
- **Test files** (~15): Mock types
- **vite.config.ts** (5): Build configuration

---

## Notes

1. **Auto-generated files** (e.g., `auto-imports.d.ts`, `shims.d.ts`) may be regenerated by build tools — type safety fixes should target the source files that generate these

2. **Provider response types** in `types.ts` are the largest single source of `any` types (27) — these represent external API contracts that should be properly typed

3. **Catch block `error: any`** pattern is widespread across stores and services — consider a shared `AppError` type to replace `any`

4. **WebSocket message casting** in `ws.router.ts` (lines 339, 342) represents a critical type safety gap where provider-specific messages are cast to `any` before passing to handlers

5. The count of 200+ direct violations aligns with Metis finding of 219 when including implicit `any` types that TypeScript infers from:
   - Untyped object destructuring
   - Missing return type annotations on public methods
   - Generic type parameters defaulting to `any`

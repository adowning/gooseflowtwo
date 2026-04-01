# Wallet Service Split — Notepad

## Session Log

### 2026-04-01 - Session Started
- Plan: wallet-service-split
- Goal: Split 1104-line wallet.service.ts into 6 service files
- Decisions:
  - Remove dead code (unused imports + empty WS handlers)
  - Keep all 8 balance methods in balance.service.ts
  - Use wallet- prefix on all files

## Conventions
- Follow vip/ module pattern for service structure
- Each service exports its own singleton: walletCoreService, balanceService, etc.
- Facade walletService composes all and is the primary export
- types.ts contains WithdrawalResult and DepositResult interfaces

## Gotchas
- clearWagerAndUnlockBonus MUST stay co-located with updateBalance (private method)
- walletCoreService is the hub for getWalletByUserId (called by many)
- balanceService needs walletCoreService for getWalletByUserId
- depositService needs both walletCoreService and balanceService

### 2026-04-01 - Task 2: Extract types to wallet/types.ts
- Created `packages/api/modules/wallet/types.ts` with WithdrawalResult and DepositResult
- Interfaces extracted verbatim from wallet.service.ts lines 41-56
- JSDoc comments added per task requirements
- Verification: file exists (493 bytes), lsp_diagnostics shows 0 errors, typecheck passes


### 2026-04-01 - Task: Remove dead code from wallet.service.ts
- Removed `ServerWebSocket` and `WsAppData` imports (were only used in dead WS handlers)
- Removed dead WS handlers: `private ws` field, `open()`, `message()`, `close()` methods
- Removed unused `this.ws.send(...)` code path
- **CRITICAL**: Task description INCORRECTLY said gameSessionService, vipService, luckyReelsService were unused
- These services ARE used - DID NOT remove them
- Verification: lsp_diagnostics 0 errors, typecheck passes

### 2026-04-01 - Task 3: Extract wallet-core.service.ts
- Created `packages/api/modules/wallet/wallet-core.service.ts` with 4 methods:
  - `getOrCreateWallet` (lines 66-102)
  - `getWalletByUserId` (lines 107-114)
  - `hasSufficientFunds` (lines 119-125)
  - `canWithdraw` (lines 130-144)
- Follows vip.service.ts singleton pattern: `static getInstance()`, `private constructor()`
- Imports from `@cashflow/core`: `db`, `repositories`, `wallets`, `Wallet` type
- Imports `ErrorCodes, throwError` from `@cashflow/core/errors`
- Re-exports `DepositResult, WithdrawalResult` from `./types`
- Exports singleton `walletCoreService`
- Verification: grep finds all 4 methods, lsp_diagnostics 0 errors, typecheck passes (6/6 tasks)

### 2026-04-01 - Task: Extract wallet-queries.service.ts
- Created `packages/api/modules/wallet/wallet-queries.service.ts` with 8 query methods:
  - `getActiveProducts` (lines 890-898)
  - `getTransactionHistory` (lines 904-920)
  - `listDeposits` (lines 926-948)
  - `listWithdrawals` (lines 954-979)
  - `cancelPendingDeposit` (lines 985-995)
  - `cancelPendingWithdrawal` (lines 1001-1014)
  - `getOperator` (lines 1020-1069)
  - `getDepositMethods` (lines 1075-1077)
- Exports `WalletQueriesService` class + singleton `walletQueriesService`
- Removed unused `operators` import (was causing hint)
- Verification: grep counts 8 async methods, lsp_diagnostics 0 errors, typecheck passes (6/6 tasks)
- Note: Docstrings are extracted verbatim from source file (with "Extracted from:" provenance)

### 2026-04-01 - Task: Extract balance.service.ts
- Created `packages/api/modules/wallet/balance.service.ts` with 8 methods (7 public + 1 private):
  - `creditBalance` (lines 610-627)
  - `debitBalance` (lines 632-662)
  - `switchOperator` (lines 667-704)
  - `creditJackpotWin` (lines 709-738)
  - `updateBalance` (lines 743-813)
  - `clearWagerAndUnlockBonus` (PRIVATE, lines 818-834) - co-located with updateBalance
  - `processBatch` (lines 839-870)
  - `getBalance` (lines 875-879)
- Imports from `@cashflow/core`: `db`, `eq`, `operators`, `repositories`, `sql`, `users`, `Database`, `Wallet`
- Imports `ErrorCodes, throwError` from `@cashflow/core/errors`
- Imports `walletCoreService` from `./wallet-core.service` for `getWalletByUserId` calls
- Exports singleton `balanceService`
- Key fix: Used `Database` type directly instead of complex generic inference for transaction callbacks
- Verification: grep finds private method, lsp_diagnostics 0 errors, typecheck passes (6/6 tasks)

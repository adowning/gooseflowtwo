# Draft: Wallet Service Refactor

## Request
Split `packages/api/modules/wallet/wallet.service.ts` (1100+ lines) into three focused files:
1. Balance operations
2. Deposits
3. Withdrawals

Create a parent `wallet.service.ts` if necessary for coordination.

## Current Structure Analysis

### File: wallet.service.ts (1104 lines)
**Class: WalletService**
- WebSocket handlers: `open()`, `message()`, `close()`
- Balance operations (lines ~630-904):
  - `getOrCreateWallet()`
  - `getWalletByUserId()`
  - `hasSufficientFunds()`
  - `canWithdraw()`
  - `creditBalance()`
  - `debitBalance()`
  - `updateBalance()`
  - `clearWagerAndUnlockBonus()`
  - `processBatch()`
  - `getBalance()`
  - `switchOperator()`
  - `creditJackpotWin()`

- Deposit operations (lines ~160-470):
  - `initiateDeposit()`
  - `processDepositAndGrantBonus()`
  - `confirmCashAppDeposit()`

- Withdrawal operations (lines ~476-629):
  - `requestWithdrawal()`
  - `approveWithdrawal()`

- Read operations (lines ~905-1102):
  - `getActiveProducts()`
  - `getTransactionHistory()`
  - `listDeposits()`
  - `listWithdrawals()`
  - `cancelPendingDeposit()`
  - `cancelPendingWithdrawal()`
  - `getOperator()`
  - `getDepositMethods()`

### Type Exports
- `WithdrawalResult` (lines 41-46)
- `DepositResult` (lines 48-56)

## Routes Usage (wallet.routes.ts)
Methods called from wallet.routes.ts:
- `processDepositAndGrantBonus()`
- `getWalletByUserId()`
- `initiateDeposit()`
- `requestWithdrawal()`
- `getTransactionHistory()`
- `getBalance()`
- `listDeposits()`
- `listWithdrawals()`
- `cancelPendingDeposit()`
- `cancelPendingWithdrawal()`
- `getDepositMethods()`

## Research Findings

### Import Locations (7 files importing walletService)
| File | Import Type |
|------|-------------|
| `packages/api/index.ts` | Re-export (public API) |
| `packages/api/modules/wallet/index.ts` | Re-export (module barrel) |
| `packages/api/modules/wallet/wallet.routes.ts` | Direct import (11 methods) |
| `packages/api/modules/operators/cashier.routes.ts` | Direct import (4 methods) |
| `packages/api/modules/gameplay/bet-processing.service.ts` | Direct import (2 methods) |
| `packages/api/modules/gameplay/spin.handler.ts` | Direct import (2 methods) |
| `packages/api/modules/vip/bonus.routes.ts` | Direct import (1 method) |
| `packages/api/modules/vip/daily-wheel.service.ts` | Direct import (4 methods) |
| `packages/api/modules/vip/lucky-reels.service.ts` | Direct import (1 method) |
| `apps/server/scripts/seed/bot.ts` | Direct import (3 methods) |
| `apps/server/src/main.ts` | Direct import (1 method) |
| `apps/server/src/auto.run.ts` | Direct import (2 methods) |

### Method Groupings by Domain

**Balance Operations (12 methods)**:
- `getOrCreateWallet()` - wallet creation/retrieval
- `getWalletByUserId()` - wallet lookup
- `hasSufficientFunds()` - balance check
- `canWithdraw()` - withdrawal eligibility
- `creditBalance()` - add credits
- `debitBalance()` - remove credits
- `updateBalance()` - core balance update logic
- `clearWagerAndUnlockBonus()` - private helper
- `processBatch()` - batch game results
- `getBalance()` - simple balance getter
- `switchOperator()` - operator transfer
- `creditJackpotWin()` - jackpot payouts

**Deposit Operations (7 methods)**:
- `initiateDeposit()` - create deposit request
- `processDepositAndGrantBonus()` - complete deposit + credit user
- `confirmCashAppDeposit()` - CashApp confirmation
- `listDeposits()` - paginated deposit listing
- `cancelPendingDeposit()` - cancel pending deposit
- `getDepositMethods()` - available methods
- `getActiveProducts()` - product listing

**Withdrawal Operations (4 methods)**:
- `requestWithdrawal()` - create withdrawal request
- `approveWithdrawal()` - admin approval
- `listWithdrawals()` - paginated withdrawal listing
- `cancelPendingWithdrawal()` - cancel pending withdrawal

**Cross-cutting (1 method)**:
- `getTransactionHistory()` - returns both deposits + withdrawals
- `getOperator()` - operator stats (used by financial routes)

### Existing Codebase Patterns (from gameplay & vip modules)

**Gameplay module pattern (RECOMMENDED)**:
```
modules/gameplay/
├── index.ts              # export * from './each-file'
├── bet-processing.service.ts
├── provider-integration.service.ts
├── spin.handler.ts
├── types.ts
├── utils.ts
└── schema.ts
```

**VIP module pattern (alternative)**:
```
modules/vip/
├── index.ts              # Named exports: export { vipService } from '...'
├── vip.service.ts
├── daily-wheel.service.ts
├── daily-login.service.ts
├── invite.service.ts
└── ... (8 more service files)
```

### Type Exports
- `WithdrawalResult` - local interface, not re-exported
- `DepositResult` - local interface, not re-exported
- These should be moved to a `types.ts` file

## Questions to Resolve
1. Should the three files be classes or functional exports?
2. Should WebSocket handlers stay in wallet.service.ts or move to a dedicated file?
3. Should read operations (listDeposits, getTransactionHistory, etc.) be split across files or consolidated?
4. Naming convention: wallet.balance.service.ts vs balance.service.ts?
5. Should there be an index.ts barrel export?

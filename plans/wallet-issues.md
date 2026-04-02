# SKEPTICAL CODE REVIEW: `packages/api/modules/wallet`

## VIOLATIONS (Project Rules Broken)

### 1. **CRITICAL: `any` Type Usage** 
**File:** [`wallet-balance.ts`](packages/api/modules/wallet/wallet-balance.ts:179)
```typescript
const updates: Record<string, any> = {
```
**VIOLATION:** Project rule states "never use 'any' as a type". This is a financial system handling real money - type safety is NON-NEGOTIABLE.

**Proper Fix:** Define a typed union for valid update keys:
```typescript
type WalletUpdateFields = Partial<Record<keyof Wallet, SQL<number> | Date>>;
```

---

## FAILURES (Code That Will Break)

### 2. **CRITICAL: Silent Error Swallowing in Financial Operations**
**File:** [`wallet-balance.ts`](packages/api/modules/wallet/wallet-balance.ts:47-53)
```typescript
async creditBalance(...): Promise<Wallet | undefined> {
  try {
    return await this.updateBalance(...);
  } catch (error) {
    logger.error(...);
    return undefined;  // SILENT FAILURE - MONEY LOST
  }
}
```
**FAILURE:** When a credit operation fails, the caller receives `undefined` with NO indication of what went wrong. In a casino, this means:
- Player deposits real money
- Credit to wallet fails silently  
- Player has NO credits but paid real money
- No exception thrown, no proper error handling

**Project Rule Violated:** "Swallow errors - Fail fast, fail loud"

### 3. **CRITICAL: Missing Balance Check Before Debit**
**File:** [`wallet-balance.ts`](packages/api/modules/wallet/wallet-balance.ts:65-71)
```typescript
async debitBalance(...): Promise<Wallet | undefined> {
  const wallet = await walletCoreService.getWalletByUserId(userId);
  if (!wallet) return undefined;  // Silent failure again
  
  const creditBalanceNum = Number(wallet.creditBalance);
  if (amount > creditBalanceNum) {
    throwError(ErrorCodes.WALLET_INSUFFICIENT_FUNDS);  // Good - throws
  }
```
**ISSUE:** The balance check at line 69 uses `creditBalanceNum` but then calls `updateBalance()` which does NOT re-verify the balance atomically. Between the check and the update, another transaction could drain the wallet.

**Proper Fix:** The `atomicUpdate` in the repository should include a WHERE clause checking balance:
```typescript
.where(and(eq(wallets.userId, userId), gte(wallets.creditBalance, amount)))
```

### 4. **Typo in User-Facing Error Message**
**File:** [`wallet-core.ts`](packages/api/modules/wallet/wallet-core.ts:115)
```typescript
return { allowed: false, reason: 'Insufficient balance, 200 minimm' };
```
**FAILURE:** Typo "minimm" instead of "minimum". This error reaches the end user and looks unprofessional.

---

## UNVERIFIED CLAIMS (Dangerous Assumptions)

### 5. **Race Condition in Wallet Creation**
**File:** [`wallet-core.ts`](packages/api/modules/wallet/wallet-core.ts:44-79)
```typescript
async getOrCreateWallet(userId: string, operatorId: string): Promise<Wallet> {
  try {
    return await walletRepo.findByUserId(userId);
  } catch {
    // Wallet not in cache - check DB directly before creating
    const existingWallet = await db.query.wallets.findFirst({ where: { userId } });
    if (existingWallet) {
      await walletRepo.save(existingWallet);
      return existingWallet;
    }
    // Wallet truly doesn't exist - create one
    const [created] = await db.insert(wallets).values({...}).returning();
```
**ISSUE:** Between the `findFirst` check and the `insert`, another request could create a wallet. The code assumes no race condition exists.

**Proper Fix:** Use `ON CONFLICT DO NOTHING` or a database-level unique constraint with proper handling.

### 6. **Missing Null Check After Array Access**
**File:** [`wallet-core.ts`](packages/api/modules/wallet/wallet-core.ts:185-188)
```typescript
const weeklyStats = weeklyBetLogs[0];
const weeklyTurnoverCredits = weeklyStats?.totalCreditsBet ?? 0;
```
**ISSUE:** While `?.` handles undefined, the code accesses `[0]` without first checking if the array is empty. If `weeklyBetLogs` is empty, `weeklyStats` is `undefined`, which is handled, but this pattern is fragile.

---

## INCOMPLETE WORK

### 7. **Empty Deposit Methods Implementation**
**File:** [`wallet-deposits.ts`](packages/api/modules/wallet/wallet-deposits.ts:92-94)
```typescript
async getDepositMethods() {
  return [];  // Always returns empty array
}
```
**INCOMPLETE:** This method exists but returns nothing. Either implement it or remove it. Dead code is a maintenance burden.

### 8. **Missing Transaction Isolation in Deposit Processing**
**File:** [`wallet-deposits.ts`](packages/api/modules/wallet/wallet-deposits.ts:192-283)
```typescript
async processDepositAndGrantBonus(depositId: string): Promise<boolean> {
  try {
    const result = await db.transaction(async (tx: Database) => {
      const [deposit] = await tx.select()...for('update');
      // ... processing ...
      await balanceService.updateBalance(deposit.userId, totalCreditsReceived, 'deposit', tx);
```
**ISSUE:** The transaction correctly uses `FOR UPDATE` lock on the deposit log, but the wallet balance update via `balanceService.updateBalance()` does NOT lock the wallet row. Two concurrent deposits could cause balance corruption.

---

## SKIPPED STEPS (Missing Best Practices)

### 9. **No Input Validation on Monetary Amounts**
**File:** [`wallet-balance.ts`](packages/api/modules/wallet/wallet-balance.ts:172-175)
```typescript
async updateBalance(userId: string, amount: number, ...): Promise<Wallet> {
  const roundedAmount = Math.round(amount);
  if (roundedAmount < 0) {
    throwError(ErrorCodes.INVALID_INPUT, 'Amount must be positive');
  }
```
**ISSUE:** Only checks for negative amounts. Does NOT check for:
- NaN values
- Infinity
- Unreasonably large amounts (potential overflow)
- Non-integer inputs that round unexpectedly

**Proper Fix:**
```typescript
if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_TRANSACTION_AMOUNT) {
  throwError(ErrorCodes.INVALID_INPUT, 'Invalid amount');
}
```

### 10. **Missing Audit Trail for Balance Changes**
Throughout all balance operations, there's no structured audit logging. The `logger.error` calls are inconsistent and don't capture:
- Transaction ID
- Previous balance
- New balance  
- Timestamp with millisecond precision
- Operation type

---

## ARCHITECTURAL CONCERNS

### 11. **Facade Pattern Adds No Value**
**File:** [`wallet.service.ts`](packages/api/modules/wallet/wallet.service.ts)
The `WalletService` class is a pure delegation layer with no logic:
```typescript
async getOrCreateWallet(userId: string, operatorId: string) {
  return walletCoreService.getOrCreateWallet(userId, operatorId);
}
```
Every method just calls the corresponding service. This adds:
- Indirection without benefit
- Maintenance burden
- Confusion about which service to use

**Recommendation:** Either add orchestration logic or remove the facade and use services directly.

### 12. **Inconsistent Return Types**
- `creditBalance()` returns `Promise<Wallet | undefined>`
- `debitBalance()` returns `Promise<Wallet | undefined>` but throws on insufficient funds
- `getBalance()` returns `Promise<number | null>`
- `updateBalance()` returns `Promise<Wallet>`

This inconsistency forces callers to handle multiple patterns.

---

## SUMMARY OF REQUIRED FIXES

| Priority | Issue | File | Line |
|----------|-------|------|------|
| P0 | `any` type violation | wallet-balance.ts | 179 |
| P0 | Silent error swallowing | wallet-balance.ts | 47-53 |
| P0 | Race condition in wallet creation | wallet-core.ts | 44-79 |
| P1 | Missing atomic balance check | wallet-balance.ts | 65-71 |
| P1 | Missing wallet lock in deposit | wallet-deposits.ts | 192-283 |
| P2 | Typo in error message | wallet-core.ts | 115 |
| P2 | Empty deposit methods | wallet-deposits.ts | 92-94 |
| P2 | Inconsistent return types | Multiple | - |
| P3 | Missing input validation | wallet-balance.ts | 172-175 |
| P3 | Missing audit trail | All files | - |

**BOTTOM LINE:** This is financial code handling real money. The current implementation has multiple paths where money can be lost or double-counted. The silent error handling is particularly dangerous. Type safety must be enforced, not bypassed.
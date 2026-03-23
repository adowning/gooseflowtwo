/**
 * Rolling balance tracker per user.
 * Enforces the invariant: balance = (deposits + wins) - (bets + withdrawals)
 */
export interface WalletSnapshot {
  balance: number;
  totalDeposited: number;
  totalWithdrawn: number;
  totalBet: number;
  totalWon: number;
  betCount: number;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export class UserLedger {
  private balance = 0;
  private totalDeposited = 0;
  private totalWithdrawn = 0;
  private totalBet = 0;
  private totalWon = 0;
  private betCount = 0;
  private readonly userId: string;

  constructor(userId: string) {
    this.userId = userId;
  }

  deposit(amount: number): void {
    if (amount <= 0)
      throw new Error(`[${this.userId}] Deposit amount must be positive, got ${amount}`);
    this.balance += amount;
    this.totalDeposited += amount;
  }

  bet(amount: number): void {
    if (amount <= 0) throw new Error(`[${this.userId}] Bet amount must be positive, got ${amount}`);
    if (amount > this.balance) {
      throw new Error(`[${this.userId}] Insufficient balance for bet: ${amount} > ${this.balance}`);
    }
    this.balance -= amount;
    this.totalBet += amount;
    this.betCount++;
  }

  win(amount: number): void {
    if (amount < 0)
      throw new Error(`[${this.userId}] Win amount cannot be negative, got ${amount}`);
    this.balance += amount;
    this.totalWon += amount;
  }

  withdraw(amount: number): void {
    if (amount <= 0)
      throw new Error(`[${this.userId}] Withdrawal amount must be positive, got ${amount}`);
    if (amount > this.balance) {
      throw new Error(
        `[${this.userId}] Insufficient balance for withdrawal: ${amount} > ${this.balance}`,
      );
    }
    this.balance -= amount;
    this.totalWithdrawn += amount;
  }

  getSnapshot(): WalletSnapshot {
    return {
      balance: this.balance,
      totalDeposited: this.totalDeposited,
      totalWithdrawn: this.totalWithdrawn,
      totalBet: this.totalBet,
      totalWon: this.totalWon,
      betCount: this.betCount,
    };
  }

  get balance_(): number {
    return this.balance;
  }

  validate(): ValidationResult {
    const errors: string[] = [];
    const expectedBalance =
      this.totalDeposited + this.totalWon - this.totalBet - this.totalWithdrawn;

    if (this.balance !== expectedBalance) {
      errors.push(
        `Balance mismatch: tracked=${this.balance}, expected=${expectedBalance} ` +
          `(deposited=${this.totalDeposited} + won=${this.totalWon} - bet=${this.totalBet} - withdrawn=${this.totalWithdrawn})`,
      );
    }

    if (this.balance < 0) {
      errors.push(`Negative balance: ${this.balance}`);
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}

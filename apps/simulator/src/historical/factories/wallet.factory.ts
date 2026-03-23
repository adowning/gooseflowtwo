/**
 * Wallet factory — generates wallet records linked to users.
 */
import { createId } from "@paralleldrive/cuid2";
import type { GeneratedUser } from "./user.factory";

export interface GeneratedWallet {
  id: string;
  userId: string;
  operatorId: string;
  creditBalance: number;
  betCount: number;
  totalCreditsBet: number;
  totalCreditsWon: number;
  wagerRemaining: number;
  wagerRequirement: number;
  totalFiatDeposited: number;
  totalCreditsFromDeposits: number;
  totalFiatCashedOut: number;
  status: "active";
  createdAt: Date;
  updatedAt: Date;
}

export function generateWallets(users: GeneratedUser[], operatorId: string): GeneratedWallet[] {
  return users.map((user) => ({
    id: createId(),
    userId: user.id,
    operatorId,
    creditBalance: 0,
    betCount: 0,
    totalCreditsBet: 0,
    totalCreditsWon: 0,
    wagerRemaining: 0,
    wagerRequirement: 0,
    totalFiatDeposited: 0,
    totalCreditsFromDeposits: 0,
    totalFiatCashedOut: 0,
    status: "active" as const,
    createdAt: user.joinedAt,
    updatedAt: user.joinedAt,
  }));
}

/**
 * Withdrawal factory — generates withdrawal log records.
 */

import { faker } from "@faker-js/faker";
import { createId } from "@paralleldrive/cuid2";
import type { PersonaType } from "../../constants";
import { PERSONAS, WITHDRAWAL_METHODS } from "../../constants";
import { pickRandom } from "../../shared/utils";

export interface GeneratedWithdrawal {
  id: string;
  userId: string;
  operatorId: string;
  walletId: string;
  amountCents: number;
  status: "completed";
  method: string;
  destination: string;
  createdAt: Date;
}

/**
 * Check if a user should withdraw based on persona and balance.
 */
export function shouldWithdraw(persona: PersonaType, balance: number): boolean {
  if (persona === "BONUS_HUNTER") return false; // Never withdraws
  const config = PERSONAS[persona];
  return balance >= config.withdrawalThreshold;
}

/**
 * Calculate withdrawal amount based on persona.
 */
export function getWithdrawalAmount(persona: PersonaType, balance: number): number {
  const config = PERSONAS[persona];
  return Math.floor(balance * config.withdrawalPercentage);
}

/**
 * Generate a withdrawal for a user.
 */
export function createWithdrawal(
  userId: string,
  walletId: string,
  operatorId: string,
  balance: number,
  timestamp: Date,
): GeneratedWithdrawal {
  const method = pickRandom(WITHDRAWAL_METHODS);

  return {
    id: createId(),
    userId,
    operatorId,
    walletId,
    amountCents: balance,
    status: "completed",
    method,
    destination: faker.finance.iban(),
    createdAt: timestamp,
  };
}

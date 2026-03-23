/**
 * Deposit factory — generates deposit log records.
 */

import { createId } from "@paralleldrive/cuid2";
import type { PersonaType } from "../../constants";
import { DEPOSIT_METHODS, PERSONAS, PRODUCT_DEFAULTS } from "../../constants";
import { pickRandom } from "../../shared/utils";

export interface GeneratedDeposit {
  id: string;
  userId: string;
  walletId: string;
  operatorId: string;
  amountPaidInCents: number;
  realAmountReceivedInCents: number;
  bonusAmountReceivedInCents: number;
  totalAmountReceivedInCents: number;
  method: string;
  status: "completed";
  totalAmountBefore: number;
  totalAmountAfter: number;
  depositWageringRequiredBefore: number;
  depositWageringRequiredAfter: number;
  completedAt: Date;
  createdAt: Date;
}

/**
 * Select a product (deposit package) based on persona.
 */
function selectProduct(persona: PersonaType) {
  const products = [...PRODUCT_DEFAULTS];
  const config = PERSONAS[persona];

  if (config.betSizeMultiplier >= 20) {
    // Whale: biggest package
    return products[products.length - 1]!;
  } else if (config.betSizeMultiplier >= 2) {
    // Grinder: mid-tier
    return products[Math.floor(products.length / 2)]!;
  } else {
    // Casual/bonus/churned: smallest
    return products[0]!;
  }
}

/**
 * Generate a deposit for a user.
 */
export function createDeposit(
  userId: string,
  walletId: string,
  operatorId: string,
  persona: PersonaType,
  currentBalance: number,
  timestamp: Date,
): GeneratedDeposit {
  const product = selectProduct(persona);
  const config = PERSONAS[persona];
  const method = pickRandom(DEPOSIT_METHODS);

  // Scale the product price by persona multiplier for variety
  const scaleFactor = config.depositMultiplier * (0.5 + Math.random());
  const amountPaid = Math.max(100, Math.floor(product.priceInCents * scaleFactor));
  const creditsReceived = Math.floor(
    amountPaid * (product.amountToReceiveInCredits / product.priceInCents),
  );
  const bonusCredits = Math.floor(
    creditsReceived * (product.bonusTotalInCredits / product.amountToReceiveInCredits),
  );
  const realCredits = creditsReceived - bonusCredits;

  // Wagering requirement: typically 10x the bonus
  const wagerReq = bonusCredits * 10;

  return {
    id: createId(),
    userId,
    walletId,
    operatorId,
    amountPaidInCents: amountPaid,
    realAmountReceivedInCents: realCredits,
    bonusAmountReceivedInCents: bonusCredits,
    totalAmountReceivedInCents: creditsReceived,
    method,
    status: "completed",
    totalAmountBefore: currentBalance,
    totalAmountAfter: currentBalance + creditsReceived,
    depositWageringRequiredBefore: 0,
    depositWageringRequiredAfter: wagerReq,
    completedAt: timestamp,
    createdAt: timestamp,
  };
}

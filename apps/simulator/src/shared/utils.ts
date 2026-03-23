/**
 * Shared math and utility helpers for the simulator.
 */
import {
  ALLOWED_BET_AMOUNTS,
  PERSONAS,
  type PersonaType,
  RTP_SCALE_FACTOR,
  WIN_DISTRIBUTION,
} from "../constants";

/**
 * Generate a win multiplier based on weighted RTP distribution.
 */
export function generateWinMultiplier(): number {
  const roll = Math.random();
  let cumulative = 0;

  for (const bucket of Object.values(WIN_DISTRIBUTION)) {
    cumulative += bucket.chance;
    if (roll < cumulative) {
      const rawMult = bucket.minMult + Math.random() * (bucket.maxMult - bucket.minMult);
      return rawMult * RTP_SCALE_FACTOR;
    }
  }
  return 1.0 * RTP_SCALE_FACTOR;
}

/**
 * Select a bet amount based on persona and game limits.
 */
export function selectBetAmount(
  gameMinBet: number,
  gameMaxBet: number,
  persona: PersonaType,
): number {
  const config = PERSONAS[persona];
  const validBets = ALLOWED_BET_AMOUNTS.filter(
    (amount) => amount >= gameMinBet && amount <= gameMaxBet,
  );

  if (validBets.length === 0) {
    const closest = ALLOWED_BET_AMOUNTS.reduce((prev, curr) =>
      Math.abs(curr - gameMinBet) < Math.abs(prev - gameMinBet) ? curr : prev,
    );
    return Math.max(gameMinBet, Math.min(gameMaxBet, closest));
  }

  let targetBets: number[];

  if (config.betSizeMultiplier >= 20) {
    // WHALE
    targetBets = validBets.filter((amount) => amount >= 80);
    if (targetBets.length === 0) targetBets = validBets.slice(-3);
    if (Math.random() < 0.2) {
      const highBets = validBets.filter((amount) => amount >= 1000);
      if (highBets.length > 0) targetBets = highBets;
    }
  } else if (config.betSizeMultiplier >= 2) {
    // GRINDER
    targetBets = validBets.filter((amount) => amount >= 50 && amount <= 500);
    if (targetBets.length === 0) {
      targetBets = validBets.filter((amount) => amount >= 20 && amount <= 1000);
      if (targetBets.length === 0) targetBets = validBets;
    }
  } else {
    // CASUAL / BONUS_HUNTER / CHURNED
    targetBets = validBets.filter((amount) => amount <= 200);
    if (targetBets.length === 0) targetBets = validBets.slice(0, Math.min(5, validBets.length));
  }

  const scaledBets = targetBets.map((amount) => {
    const scaled = Math.floor(amount * Math.min(config.betSizeMultiplier, 3.0));
    return Math.max(gameMinBet, Math.min(gameMaxBet, scaled));
  });

  const uniqueScaledBets = Array.from(new Set(scaledBets)).sort((a, b) => a - b);
  return uniqueScaledBets[Math.floor(Math.random() * uniqueScaledBets.length)] || validBets[0]!;
}

/**
 * Pick a random element from an array.
 */
export function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

/**
 * Random integer in range [min, max] inclusive.
 */
export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Random float in range [min, max).
 */
export function randFloat(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Assign a persona based on probability distribution.
 */
export function assignPersona(): PersonaType {
  const roll = Math.random();
  let cumulative = 0;

  const personas = Object.values(PERSONAS);
  for (const p of personas) {
    cumulative += p.probability;
    if (roll < cumulative) return p.name;
  }
  return "CASUAL";
}

/**
 * Weighted random selection from array of {item, weight}.
 */
export function weightedRandom<T>(items: { item: T; weight: number }[]): T {
  const totalWeight = items.reduce((sum, i) => sum + i.weight, 0);
  let roll = Math.random() * totalWeight;

  for (const { item, weight } of items) {
    roll -= weight;
    if (roll <= 0) return item;
  }
  return items[items.length - 1]!.item;
}

/**
 * Format cents as currency string.
 */
export function formatCurrency(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

/**
 * Sleep for a given number of milliseconds.
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

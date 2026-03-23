/**
 * Shared constants for the simulator.
 */

// --- Persona types ---
export type PersonaType = "WHALE" | "GRINDER" | "CASUAL" | "BONUS_HUNTER" | "CHURNED";

export interface PersonaConfig {
  name: PersonaType;
  probability: number;
  betSizeMultiplier: number;
  playChance: number;
  spinsMultiplier: number;
  depositMultiplier: number;
  withdrawalThreshold: number; // balance in cents before withdrawal trigger
  withdrawalPercentage: number; // 0-1, percentage of balance to withdraw
}

export const PERSONAS: Record<PersonaType, PersonaConfig> = {
  WHALE: {
    name: "WHALE",
    probability: 0.1,
    betSizeMultiplier: 5.0,
    playChance: 0.7,
    spinsMultiplier: 1.5,
    depositMultiplier: 5.0,
    withdrawalThreshold: 100000, // $1000
    withdrawalPercentage: 0.8,
  },
  GRINDER: {
    name: "GRINDER",
    probability: 0.3,
    betSizeMultiplier: 2.0,
    playChance: 0.9,
    spinsMultiplier: 2.0,
    depositMultiplier: 1.5,
    withdrawalThreshold: 20000, // $200
    withdrawalPercentage: 0.5,
  },
  CASUAL: {
    name: "CASUAL",
    probability: 0.45,
    betSizeMultiplier: 1.0,
    playChance: 0.4,
    spinsMultiplier: 1.0,
    depositMultiplier: 1.0,
    withdrawalThreshold: 10000, // $100
    withdrawalPercentage: 0.9,
  },
  BONUS_HUNTER: {
    name: "BONUS_HUNTER",
    probability: 0.05,
    betSizeMultiplier: 1.5,
    playChance: 0.6,
    spinsMultiplier: 2.0,
    depositMultiplier: 1.0,
    withdrawalThreshold: 5000,
    withdrawalPercentage: 1.0,
  },
  CHURNED: {
    name: "CHURNED",
    probability: 0.1,
    betSizeMultiplier: 1.0,
    playChance: 0.3,
    spinsMultiplier: 0.5,
    depositMultiplier: 0.5,
    withdrawalThreshold: 5000,
    withdrawalPercentage: 0.9,
  },
};

// --- RTP / Win Distribution ---
export const TARGET_RTP = 94;
export const HIT_RATE = 0.35;
const AVG_WIN_MULTIPLIER = TARGET_RTP / (HIT_RATE * 100);

export const WIN_DISTRIBUTION = {
  JACKPOT: { chance: 0.002, minMult: 40, maxMult: 80 },
  BIG: { chance: 0.008, minMult: 10, maxMult: 40 },
  MEDIUM: { chance: 0.15, minMult: 2, maxMult: 10 },
  SMALL: { chance: 0.84, minMult: 0.3, maxMult: 2 },
};

function calculateRawAvgMultiplier(): number {
  let rawAvg = 0;
  for (const bucket of Object.values(WIN_DISTRIBUTION)) {
    const bucketAvg = (bucket.minMult + bucket.maxMult) / 2;
    rawAvg += bucket.chance * bucketAvg;
  }
  return rawAvg;
}

const RAW_AVG = calculateRawAvgMultiplier();
export const RTP_SCALE_FACTOR = AVG_WIN_MULTIPLIER / RAW_AVG;

// --- Bet amounts ---
export const ALLOWED_BET_AMOUNTS = [10, 20, 50, 80, 100, 120, 150, 200, 300, 500];

// --- Demo operator config ---
export const DEMO_OPERATOR = {
  name: "BOT_OP",
  slug: "bot-op",
  bankBalance: 1_000_000_000, // 10M credits
} as const;

// --- Deposit methods ---
export const DEPOSIT_METHODS = [
  "deposit_cashapp",
  "deposit_instore_cash",
  "deposit_instore_card",
] as const;
export const WITHDRAWAL_METHODS = ["bank_transfer", "crypto", "cashapp"] as const;

// --- Simulation mode configs ---
export const MODES = {
  FAST: {
    users: 5,
    days: 7,
    maxSessionsPerDay: 1,
    spinsPerSession: 9,
  },
  FULL: {
    users: 100,
    days: 90,
    maxSessionsPerDay: 4,
    spinsPerSession: 20,
  },
} as const;

// --- Product defaults (deposit packages) ---
export const PRODUCT_DEFAULTS = [
  {
    title: "Package One",
    priceInCents: 200,
    amountToReceiveInCredits: 250,
    bonusTotalInCredits: 50,
    totalDiscountInCents: 50,
    bonusSpins: 1,
    bestValue: false,
    isActive: true,
  },
  {
    title: "Package Two",
    priceInCents: 500,
    amountToReceiveInCredits: 600,
    bonusTotalInCredits: 100,
    totalDiscountInCents: 100,
    bonusSpins: 2,
    bestValue: false,
    isActive: true,
  },
  {
    title: "Package Three",
    priceInCents: 1000,
    amountToReceiveInCredits: 1200,
    bonusTotalInCredits: 200,
    totalDiscountInCents: 200,
    bonusSpins: 3,
    bestValue: false,
    isActive: true,
  },
  {
    title: "Package Four",
    priceInCents: 4000,
    amountToReceiveInCredits: 5000,
    bonusTotalInCredits: 0,
    totalDiscountInCents: 1000,
    bonusSpins: 0,
    bestValue: true,
    isActive: true,
  },
] as const;

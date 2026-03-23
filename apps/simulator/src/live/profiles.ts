/**
 * Behavioral profiles for live bot actors.
 */
import type { PersonaType } from "../constants";

export interface ActorProfile {
  name: PersonaType;
  // Session behavior
  sessionDuration: { min: number; max: number }; // ms
  sessionsPerHour: number;
  // Financial behavior
  initialDeposit: { min: number; max: number }; // cents
  depositFrequency: number; // 0-1 probability per session
  withdrawalThreshold: number; // balance in cents
  withdrawalPercentage: number; // 0-1 of balance
  // Gameplay behavior
  betSizeMultiplier: number;
  spinsPerSession: { min: number; max: number };
  spinInterval: { min: number; max: number }; // ms between spins (human-like)
  gamePreference: ("slots" | "fish" | "table" | "arcade")[];
  // Churn behavior
  churnProbability: number; // 0-1 chance of leaving forever after a session
}

export const PROFILES: Record<PersonaType, ActorProfile> = {
  WHALE: {
    name: "WHALE",
    sessionDuration: { min: 600_000, max: 1_800_000 }, // 10-30 min
    sessionsPerHour: 1,
    initialDeposit: { min: 5000, max: 50000 }, // $50-$500
    depositFrequency: 0.6,
    withdrawalThreshold: 100_000, // $1000
    withdrawalPercentage: 0.8,
    betSizeMultiplier: 25.0,
    spinsPerSession: { min: 20, max: 60 },
    spinInterval: { min: 2000, max: 5000 },
    gamePreference: ["slots", "table"],
    churnProbability: 0.05,
  },
  GRINDER: {
    name: "GRINDER",
    sessionDuration: { min: 300_000, max: 900_000 }, // 5-15 min
    sessionsPerHour: 2,
    initialDeposit: { min: 1000, max: 10000 }, // $10-$100
    depositFrequency: 0.4,
    withdrawalThreshold: 20_000, // $200
    withdrawalPercentage: 0.5,
    betSizeMultiplier: 2.5,
    spinsPerSession: { min: 30, max: 100 },
    spinInterval: { min: 1500, max: 4000 },
    gamePreference: ["slots"],
    churnProbability: 0.1,
  },
  CASUAL: {
    name: "CASUAL",
    sessionDuration: { min: 120_000, max: 600_000 }, // 2-10 min
    sessionsPerHour: 0.5,
    initialDeposit: { min: 500, max: 5000 }, // $5-$50
    depositFrequency: 0.2,
    withdrawalThreshold: 10_000, // $100
    withdrawalPercentage: 0.9,
    betSizeMultiplier: 1.0,
    spinsPerSession: { min: 5, max: 30 },
    spinInterval: { min: 3000, max: 8000 },
    gamePreference: ["slots", "fish", "arcade"],
    churnProbability: 0.3,
  },
  BONUS_HUNTER: {
    name: "BONUS_HUNTER",
    sessionDuration: { min: 180_000, max: 600_000 }, // 3-10 min
    sessionsPerHour: 1.5,
    initialDeposit: { min: 1000, max: 5000 }, // $10-$50
    depositFrequency: 0.8, // Deposits frequently for bonuses
    withdrawalThreshold: 5_000,
    withdrawalPercentage: 1.0,
    betSizeMultiplier: 1.5,
    spinsPerSession: { min: 10, max: 50 },
    spinInterval: { min: 2000, max: 5000 },
    gamePreference: ["slots"],
    churnProbability: 0.4,
  },
  CHURNED: {
    name: "CHURNED",
    sessionDuration: { min: 60_000, max: 300_000 }, // 1-5 min
    sessionsPerHour: 0.2,
    initialDeposit: { min: 500, max: 2000 }, // $5-$20
    depositFrequency: 0.1,
    withdrawalThreshold: 5_000,
    withdrawalPercentage: 0.9,
    betSizeMultiplier: 1.0,
    spinsPerSession: { min: 3, max: 10 },
    spinInterval: { min: 5000, max: 10000 },
    gamePreference: ["slots", "arcade"],
    churnProbability: 0.8,
  },
};

/**
 * Pick a profile based on probability distribution.
 */
export function pickProfile(): ActorProfile {
  const roll = Math.random();
  if (roll < 0.1) return PROFILES["WHALE"]!;
  if (roll < 0.4) return PROFILES["GRINDER"]!;
  if (roll < 0.85) return PROFILES["CASUAL"]!;
  if (roll < 0.9) return PROFILES["BONUS_HUNTER"]!;
  return PROFILES["CHURNED"]!;
}

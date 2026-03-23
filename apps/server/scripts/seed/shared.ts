import path from "node:path";

// --- CONFIGURATION ---
export const MODES = {
  FAST: {
    users: 2,
    days: 10,
    maxSessionsPerDay: 2,
    spinsPerSession: 3,
  },
  FULL: {
    users: 20,
    days: 30,
    maxSessionsPerDay: 2,
    spinsPerSession: 5,
  },
};

const ARGS = process.argv.slice(2);
export const MODE = ARGS.includes("--full") ? "FULL" : "FAST";
export const APPEND_MODE = ARGS.includes("--append");
export const CONFIG = MODES[MODE as keyof typeof MODES];
export const OPERATOR_NAME = "BOT_OP";
export const TRACKING_FILE = path.join(process.cwd(), "seeded-bots.json");
export const WAGE_TRACKING_FILE = path.join(process.cwd(), "wage-tracking.json");
export const WAGE_AGGREGATE_FILE = path.join(process.cwd(), "wage-aggregates.json");

// --- TIME MACHINE STATE ---
// Encapsulated state to allow sharing mutable time across modules
export const TimeState = {
  virtualTime: Date.now(),
  now() {
    return this.virtualTime;
  },
  set(time: number) {
    this.virtualTime = time;
  },
  advance(ms: number) {
    this.virtualTime += ms;
  },
};

// --- MONKEY PATCHES ---

// 1. Seeded Randomness
Math.random = (() => {
  let seed = Date.now() % 2147483647;
  return () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };
})();

// 2. Date Override
const RealDate = Date;
export class MockDate extends RealDate {
  constructor(...args: any[]) {
    if (args.length) {
      // @ts-expect-error
      super(...args);
    } else {
      super(TimeState.virtualTime);
    }
  }
  static now() {
    return TimeState.virtualTime;
  }
}
// @ts-expect-error
global.Date = MockDate;

// --- TYPES ---
export interface UserWeekData {
  userId: string;
  username: string;
  persona: string;
  weekStart: Date;
  weekEnd: Date;
  startingDepositWR: number;
  startingBonusWR: number;
  depositWRAdded: number;
  bonusWRAdded: number;
  depositWRCompleted: number;
  bonusWRCompleted: number;
  endingDepositWR: number;
  endingBonusWR: number;
  totalBetsPlaced: number;
  totalWins: number;
  totalDepositAmount: number;
  totalWithdrawalAmount: number;
  activeDays: number;
  sessionsPlayed: number;
}

export interface WeeklyAggregate {
  weekStart: Date;
  weekEnd: Date;
  totalUsers: number;
  activeUsers: number;
  totalStartingDepositWR: number;
  totalStartingBonusWR: number;
  totalDepositWRAdded: number;
  totalBonusWRAdded: number;
  totalDepositWRCompleted: number;
  totalBonusWRCompleted: number;
  totalEndingDepositWR: number;
  totalEndingBonusWR: number;
  totalBetsPlaced: number;
  totalWins: number;
  totalDepositAmount: number;
  totalWithdrawalAmount: number;
  avgDepositWRPerUser: number;
  avgBonusWRPerUser: number;
  avgBetsPerUser: number;
  avgWinsPerUser: number;
  wageringCompletionRate: number;
}

// --- MATH HELPERS ---

export function getWeightedRandomDate(start: Date, end: Date): Date {
  const startTime = start.getTime();
  const endTime = end.getTime();
  const duration = endTime - startTime;
  const randomFactor = Math.random() ** 3;
  const randomTime = startTime + Math.floor(duration * randomFactor);
  return new Date(randomTime);
}

export const ALLOWED_BET_AMOUNTS = [10, 20, 50, 80, 100, 120, 150, 200, 500, 1000, 1500, 2000];

export function selectBetAmount(
  gameMinBet: number,
  gameMaxBet: number,
  betSizeMultiplier: number,
): number {
  const validBets = ALLOWED_BET_AMOUNTS.filter(
    (amount) => amount >= gameMinBet && amount <= gameMaxBet,
  );

  if (validBets.length === 0) {
    const closest = ALLOWED_BET_AMOUNTS.reduce((prev, curr) =>
      Math.abs(curr - gameMinBet) < Math.abs(prev - gameMinBet) ? curr : prev,
    );
    return Math.max(gameMinBet, Math.min(gameMaxBet, closest));
  }

  let targetBets: number[] = [];

  if (betSizeMultiplier >= 20) {
    // WHALE
    targetBets = validBets.filter((amount) => amount >= 80);
    if (targetBets.length === 0) targetBets = validBets.slice(-3);
    if (Math.random() < 0.2) {
      const highBets = validBets.filter((amount) => amount >= 1000);
      if (highBets.length > 0) targetBets = highBets;
    }
  } else if (betSizeMultiplier >= 2) {
    // GRINDER
    targetBets = validBets.filter((amount) => amount >= 50 && amount <= 500);
    if (targetBets.length === 0) {
      targetBets = validBets.filter((amount) => amount >= 20 && amount <= 1000);
      if (targetBets.length === 0) targetBets = validBets;
    }
  } else {
    // CASUAL
    targetBets = validBets.filter((amount) => amount <= 200);
    if (targetBets.length === 0) targetBets = validBets.slice(0, Math.min(5, validBets.length));
  }

  const scaledBets = targetBets.map((amount) => {
    const scaled = Math.floor(amount * Math.min(betSizeMultiplier, 3.0));
    return Math.max(gameMinBet, Math.min(gameMaxBet, scaled));
  });

  const uniqueScaledBets = Array.from(new Set(scaledBets)).sort((a, b) => a - b);

  return uniqueScaledBets[Math.floor(Math.random() * uniqueScaledBets.length)] || 0;
}

// RTP Configuration
const TARGET_RTP = 94;
export const HIT_RATE = 0.35;
const AVG_WIN_MULTIPLIER = TARGET_RTP / (HIT_RATE * 100);

const WIN_DISTRIBUTION = {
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
const RTP_SCALE_FACTOR = AVG_WIN_MULTIPLIER / RAW_AVG;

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

export const productDefaults = [
  {
    id: "7RcbkUYRyH4uNbwCqzyPJ",
    title: "Package One",
    priceInCents: 200,
    amountToReceiveInCredits: 250,
    bonusTotalInCredits: 50,
    totalDiscountInCents: 50,
    bonusSpins: 1,
    bestValue: false,
    url: "/images/games/coins_buyitem_1.png",
    isActive: true,
    createdAt: "2026-01-07 16:08:34.799",
    updatedAt: "2026-01-16 17:22:55.714",
    operatorId: "",
  },
  {
    id: "BEw5DI7cCkJR8NGUtXHMv",
    title: "Package Three",
    priceInCents: 1000,
    amountToReceiveInCredits: 1200,
    bonusTotalInCredits: 200,
    totalDiscountInCents: 200,
    bonusSpins: 3,
    bestValue: false,
    url: "/images/games/coins_buyitem_3.png",
    isActive: true,
    createdAt: "2026-01-07 16:08:34.799",
    updatedAt: "2026-01-16 17:22:55.794",
    operatorId: "",
  },
  {
    id: "Vvw8CUb9vBNG2wUlMWQMl",
    title: "Package Two",
    priceInCents: 500,
    amountToReceiveInCredits: 600,
    bonusTotalInCredits: 100,
    totalDiscountInCents: 100,
    bonusSpins: 2,
    bestValue: false,
    url: "/images/games/coins_buyitem_2.png",
    isActive: true,
    createdAt: "2026-01-07 16:08:34.799",
    updatedAt: "2026-01-16 17:22:55.836",
    operatorId: "",
  },
  {
    id: "wSwIMiyaeleSv6uW0TJ3P",
    title: "Package Four",
    priceInCents: 4000,
    amountToReceiveInCredits: 5000,
    bonusTotalInCredits: 0,
    totalDiscountInCents: 1000,
    bonusSpins: 0,
    bestValue: true,
    url: "/images/games/coins_buyitem_4.png",
    isActive: true,
    createdAt: "2026-01-07 16:08:34.799",
    updatedAt: "2026-01-16 17:22:55.878",
    operatorId: "",
  },
];

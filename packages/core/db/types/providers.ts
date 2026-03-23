// Provider Response Types

// --- Nolimit Types ---
export interface NolimitBalances {
  TOTAL_BALANCE: string | number;
}

export interface NolimitRealityCheck {
  winnings: number;
}

export interface NolimitGame {
  reels: Array<string[]>;
  evaluatedArea: Array<string[]>;
  betWayWins: any[];
  totalSpinWinnings: number;
  accumulatedRoundWin: number;
  playedBetValue: number;
  mode: string;
  nextMode: string;
  wasFeatureBuy: boolean;
  brokeTheBank: boolean;
  freespinsTriggeredThisSpin: boolean;
  freespinsPlayed: number;
  freespinsLeft: number;
  boostedBet: boolean;
  serverTestInfo: any;
  totalSpinsPlayed: number;
  symbolSizes: Array<number[]>;
  removedSymbols: Array<string[]>;
  multiplier: number;
  coinValuesPreviousSpin: Array<number[]>;
  coinValues: Array<number[]>;
  upgradeColumn: boolean[];
  accumulatedFSRoundWin: number;
  dynamiteHitCoordinates: any[];
  necromancerHitCoordinates: any[];
  waysWonTotalRound: number;
  beforeFreespinsArea: any[];
  scatterCount: number;
  reelsAfterCollapse: any[];
  wildMiningTriggered: boolean;
}

export interface NolimitSpinResponse {
  messages: any[];
  game: NolimitGame;
  features: { available: any[] };
  remainingFreeSpins: number;
  balances: NolimitBalances;
  balance: string;
  realityCheck: NolimitRealityCheck;
  id: string;
  extPlayerKey: string;
}

// --- Hacksaw Types ---
export interface HacksawSpinResponse {
  round: HacksawRound;
  promotionNoLongerAvailable: boolean;
  promotionWin: number | null;
  offer: any | null;
  freeRoundOffer: any | null;
  statusCode: number;
  statusMessage: string;
  accountBalance: HacksawAccountBalance;
  statusData: any | null;
  dialog: any | null;
  customData: any | null;
  serverTime: string;
}

export type HacksawAccountBalance = {
  currencyCode: string;
  balance: string;
  realBalance: string | null;
  bonusBalance: string | null;
};

export type HacksawRound = {
  status: string;
  jackpotWin: number | null;
  roundId: string;
  possibleActions: any[];
  events: HacksawEvent[];
};

export type HacksawEvent = {
  et: number;
  etn: string;
  en: string;
  ba: string;
  bc: string;
  wa: string;
  wc: string;
  awa: string;
  awc: string;
  c: HacksawC;
};

export type HacksawC = {
  actions?: HacksawAction[];
  reelSet: string;
  stops?: string[];
  grid: string;
};

export type HacksawAction = {
  at: string;
  data: HacksawData;
};

export type HacksawData = {
  winAmount?: string;
  symbol?: string;
  mask: string;
  count?: string;
};

// --- Redtiger Types ---
export interface RedtigerSpinResponse {
  success: boolean;
  result: SpinResult;
}

export type SpinResult = {
  transactions: SpinTransactions;
  user: SpinUser;
  game: SpinGame;
  jackpots: any | null;
  bonusChance: any | null;
};

export type SpinTransactions = {
  roundId: number;
};

export type SpinUser = {
  balance: SpinBalance;
  canGamble: boolean;
  userId: number;
  sessionId: string;
  sessionNetPosition: string;
  token: string;
  bonuses: any[];
  tournaments: any[];
  vouchers: any[];
  messages: any[];
  limits: { betThresholdTime: number };
  serverTime: string;
};

export type SpinBalance = {
  cash: BalanceDetail;
  freeBets: BalanceDetail;
  bonus: BalanceDetail;
  sessionCash: BalanceDetail;
  sessionFreeBets: BalanceDetail;
};

export type BalanceDetail = {
  atStart: string;
  afterBet: string;
  atEnd: string;
};

export type SpinGame = {
  win: WinDetails;
  winsMultipliers: WinDetails;
  stake: string;
  multiplier: number;
  winLines: any[];
  spinMode: string;
  instantWin: InstantWin;
  scatters: any[];
  vaultWin: VaultWin;
  reelsBuffer: number[][][];
  features: any[];
  gameMode: number;
  rngResults: number[];
  hasState: boolean;
};

export type WinDetails = {
  instantWin: string;
  lines: string;
  total: string;
};

export type InstantWin = {
  count: string;
  amount: string;
  multiplier: string;
  options: any[];
};

export type VaultWin = {
  multiplier: string;
  amount: string;
  tiles: number[];
};

// --- Relax Gaming ---
export interface RelaxGamingResponse {
  correspondingBa: number;
  generations: RelaxGeneration[];
  winCapReached: boolean;
  superFreespins: boolean;
  stats: RelaxStats;
  betMode: number;
  payTokens: boolean;
  ended: boolean;
  subgameTriggered: boolean;
  roundType: string;
  buyFeature: boolean;
  buyFeatureMode: number;
  roundId: number;
  win: number;
  ba: number;
}

export type RelaxGeneration = {
  multiplierAfter: number;
  symbolsAfter: string[][];
  removedSymbols: RelaxCoordinate[];
  multiplier: number;
  reelHeight: number;
  winnings: any[];
  symbols: string[][];
  bigSymbols: RelaxBigSymbol[];
  runningTotal: number;
  initialRemove: RelaxCoordinate[];
  ways: number;
  superFreespins: boolean;
  freespins_triggered: boolean;
  fullSymbols: string[][];
  bigSymbolsAfter: RelaxBigSymbol[];
  fullSymbolsAfter: string[][];
  reelHeightsAfter: number;
};

export type RelaxStats = {
  b: number;
  fm: number;
  currency: string;
  realityCheck: {
    result: number;
    sessionMinutes: number;
    lossLimit: null;
    winSum: number;
    resetedResult: number;
    hardErrors: boolean;
    totalSessionMinutes: number;
    sessionLimitSeconds: null;
    betSum: number;
    containedRoundBetSum: number;
    containedRoundWinSum: number;
    status: string;
  };
};

export type RelaxBigSymbol = {
  dropedCoordinates: RelaxCoordinate;
  symbol: string;
  multiplierIncrement: number;
  size: number;
  coordinates: RelaxCoordinate;
  symbolsBefore?: string[][];
  wildTransformations?: RelaxWildTransformation[];
  remove?: RelaxCoordinate[];
};

export type RelaxWildTransformation = {
  coordinate: RelaxCoordinate;
  symbolAfter: string;
  symbolBefore?: string;
  multiplier?: number;
};

export type RelaxCoordinate = {
  x: number;
  y: number;
};

// --- NetGame Types ---
export interface NetGameResponse {
  action: string;
  result?: boolean;
  sesId?: string | false;
  data?: any;
}

export type GameProviderResponse =
  | HacksawSpinResponse
  | RedtigerSpinResponse
  | RelaxGamingResponse
  | NolimitSpinResponse
  | NetGameResponse;

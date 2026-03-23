export interface NolimitBalances {
  TOTAL_BALANCE: string | number;
}

export interface NolimitRealityCheck {
  winnings: number;
}

export interface NolimitGame {
  reels: Array<string[]>;
  evaluatedArea: Array<string[]>;
  betWayWins: unknown[];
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
  serverTestInfo: unknown;
  totalSpinsPlayed: number;
  symbolSizes: Array<number[]>;
  removedSymbols: Array<string[]>;
  multiplier: number;
  coinValuesPreviousSpin: Array<number[]>;
  coinValues: Array<number[]>;
  upgradeColumn: boolean[];
  accumulatedFSRoundWin: number;
  dynamiteHitCoordinates: unknown[];
  necromancerHitCoordinates: unknown[];
  waysWonTotalRound: number;
  beforeFreespinsArea: unknown[];
  scatterCount: number;
  reelsAfterCollapse: unknown[];
  wildMiningTriggered: boolean;
}

export interface NolimitServerMessage {
  messages: unknown[];
  game: NolimitGame;
  features: { available: unknown[] };
  remainingFreeSpins: number;
  balances: NolimitBalances;
  balance: string;
  realityCheck: NolimitRealityCheck;
  id: string;
  extPlayerKey: string;
}
export interface NolimitRefreshResponse {
  refresh: true;
  balances: NolimitBalances;
  balance: string;
  id: string;
  extPlayerKey: string;
}
export interface NolimitClientMessage {
  type: string;
  content: {
    type: string;
    bet: string;
  };
  protocol: string;
  data: {
    extPlayerKey: string;
  };
  id: string;
}
export interface WrappedNolimitClientMessage {
  type: string;
  meta: {
    timestamp: number;
  };
  payload: NolimitClientMessage;
}
export interface NolimitInitResponse {
  messages: unknown[];
  replayBaseUrl: string;
  gameClientConfiguration: unknown;
  gameInfo: unknown;
  currency: {
    code: string;
    symbol: string;
    before: boolean;
  };
  rtp: unknown;
  gameRoundExpiryInDays: number;
  realityCheck: NolimitRealityCheck;
  featureBet: boolean;
  betLevels: unknown;
  featureBetLevels: unknown;
  allowedFeatureTypes: string[];
  allowedGameFeatures: string[];
  allowedFeatureBets: string[];
  allowedGameModes: unknown[];
  game: unknown;
  features: unknown;
  remainingFreeSpins: number;
  balances: NolimitBalances;
  balance: string | number;
  init: string;
  id: string;
  extPlayerKey: string;
}

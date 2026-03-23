import type { GameSessionWithGame, Session } from "@cashflow/core";
import type { ServerWebSocket } from "bun";
import type { Context } from "hono";
import type { User } from "../";
import type { KAPlayer } from "../modules/arcade/services/players/KAPlayer";

export interface WebSocketData {
  user: User;
  authSession: Session;
  topic: string;
  subtopic?: string;
  gameController?: unknown;
  backendSocket?: ServerWebSocket<WebSocketData>;
  messageQueue: (string | Buffer | ArrayBuffer)[];
  data?: Record<string, unknown>;
  context: Context;
  token?: string;
  gameName?: string;
  player?: KAPlayer;
  nolimitSessionKey?: string;
  pendingBet?: number;
  wallet?: { balance: number };
  gameSession?: GameSessionWithGame;
}

export interface GameData {
  action:
    | "BalanceRequest"
    | "CheckBrokenGameRequest"
    | "AuthRequest"
    | "PickBonusItemRequest"
    | "APIVersionRequest"
    | "EventRequest"
    | "InitRequest"
    | "SpinRequest";
  msgId: string;
  result: boolean;
  cmd:
    | "BalanceRequest"
    | "CheckBrokenGameRequest"
    | "AuthRequest"
    | "PickBonusItemRequest"
    | "APIVersionRequest"
    | "EventRequest"
    | "InitRequest"
    | "SpinRequest";
  data: {
    versionMajor: string;
    versinoMinor: string;
    gameId: string;
  };
}

export interface NetGameMessage {
  gameData: GameData;
  action: string;
  cookie: string;
  sessionId: string;
  gameName: string;
}

export interface NotificationPayload {
  title: string;
  message: string;
  timestamp: string;
}

export interface NetRequestUser {
  id: string;
  balance: number;
  count_balance: number;
  address: number;
  sessionString: string;
  status?: string;
  is_blocked?: boolean;
  remember_token?: string | null;
}

export interface NetRequestGame {
  id: string;
  view: boolean;
  stat_in: number;
  stat_out: number;
  advanced: string;
  rezerv?: number;
  balance?: number;
  name: string;
  reelStrips?: NetRequestGameReel;
  denomination?: string;
  bet: string;
  slotViewState: string;
  lines_percent_config_spin?: string;
  lines_percent_config_bonus?: string;
  lines_percent_config_spin_bonus?: string;
  lines_percent_config_bonus_bonus?: string;
}

export interface NetRequestShop {
  id: string;
  name: string;
  balance: number;
  percent: number;
  max_win: number;
  frontend?: string;
  password?: string;
  currency?: string;
  shop_limit: number;
  is_blocked?: boolean;
  orderby?: string;
  user_id?: number;
  pending?: number;
  access?: number;
  country?: string;
  os?: string;
  device?: string;
  rules_terms_and_conditions?: boolean;
  rules_privacy_policy?: boolean;
  rules_general_bonus_policy?: boolean;
  rules_why_bitcoin?: boolean;
  rules_responsible_gaming?: boolean;
  happyhours_active?: boolean;
  progress_active?: boolean;
  invite_active?: boolean;
  welcome_bonuses_active?: boolean;
  sms_bonuses_active?: boolean;
  wheelfortune_active?: boolean;
}

export interface NetRequestJPG {
  id: string;
  date_time: Date;
  name: string;
  balance: number;
  pay_sum: number;
  start_balance: number;
  percent: number;
  user_id: number;
  shop_id: number;
}

export interface NetRequestGameReel {
  reelStrip1?: string[];
  reelStrip2?: string[];
  reelStrip3?: string[];
  reelStrip4?: string[];
  reelStrip5?: string[];
  reelStrip6?: string[];
  reelStripBonus1?: string[];
  reelStripBonus2?: string[];
  reelStripBonus3?: string[];
  reelStripBonus4?: string[];
  reelStripBonus5?: string[];
  reelStripBonus6?: string[];
}

export interface NetRequestGoldsvetData {
  denomination?: string;
  symbol_game?: unknown[];
}

export interface NetRequestGameState {
  goldsvetData?: NetRequestGoldsvetData;
}

export interface NetRequest {
  user: NetRequestUser;
  game: NetRequestGame;
  shop: NetRequestShop;
  jpgs: NetRequestJPG[];
  sessionId: string;
  reelStrips?: NetRequestGameReel;
  postData: unknown;
  balance?: number;
  currency?: string;
  slotId?: string;
  playerId?: string;
  count_balance?: number;
  gameData?: unknown;
  gameDataStatic?: Record<string, unknown>;
  bank?: number;
  jackpots?: Record<string, unknown>;
  bankerService?: unknown;
  betLogs?: unknown;
  state?: NetRequestGameState;
  increaseRTP?: number;
}

export type WinCategory = "ZERO" | "MICRO" | "LOW" | "MED" | "HIGH" | "EPIC";

export interface SpinMeta {
  id: string;
  winCategory: WinCategory;
  multiplier: number;
  sequenceId?: number;
  sequenceIndex: number;
  totalInSequence: number;
  isBonus: boolean;
  recordedStake: number;
}

export interface SpinTemplate {
  payload: unknown;
  meta: SpinMeta;
}

export interface SpinPool {
  categories: { name: WinCategory; range: [string, string] }[];
  providerUrl?: string;
  settings: Record<string, unknown>;
  spins: SpinTemplate[];
}

export interface NoLimitSpinResponse {
  id: string;
  messages: unknown[];
  betLevels: {
    bet: string;
    availableBetLevels: string[];
    unavailableBetLevels: unknown[];
  };
  game: {
    reels: string[][];
    evaluatedArea: string[][];
    betLineWins: unknown[];
    totalBetLineSpinWinnings: number;
    totalSpinWinnings: number;
    totalSpinWinningsNonMultiplied: number;
    accumulatedRoundWin: number;
    playedBetValue: number;
    nearWinReels: boolean[];
    reelsNextSpin: string;
    mode: string;
    nextMode: string;
    bonusFeatureTriggered: boolean;
    playerSelection: number;
    doReelNudge: boolean[];
    extraSymbolsOnTop: string[][];
    multiplierOnReel: number[];
    numberOfFreespinsPlayed: number;
    freespinsLeft: number;
    freespinMultiplier: number;
    freespinNbrOfLines: number;
    pickedIndexesBefore: boolean[];
    pickedIndexesAfter: boolean[];
    revealedBefore: string[];
    revealedAfter: string[];
    thisPickedIndex: number;
    thisRevealedPicked: string;
    pickedExtraSpins: number;
    pickedExtraLines: number;
    pickedExtraMultiplier: number;
    addedNumberOfFreespins: number[];
    addedMultiplier: number[];
    addedLines: number[];
    possibleReveals: unknown[];
    featureBuyTimesBetValue: {
      name: string;
      type: string;
      price: number;
    }[];

    featureBet: boolean;
    wasFeatureBuy: boolean;
  };
  features: {
    feature: string;
    featureData: unknown;
  };
  remainingFreeSpins: number;
  balances: {
    TOTAL_BALANCE: string;
  };
  balance: string;
  realityCheck: {
    winnings: number;
  };
  extPlayerKey: string;
}

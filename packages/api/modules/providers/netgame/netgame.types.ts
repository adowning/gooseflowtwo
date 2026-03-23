// NetGame API Types
// Generated from ngdata.json

// ============================================================================
// Base Types
// ============================================================================

export type NetGameAction =
  | "APIVersionRequest"
  | "APIVersionResponse"
  | "CheckBrokenGameRequest"
  | "CheckBrokenGameResponse"
  | "AuthRequest"
  | "AuthResponse"
  | "BalanceRequest"
  | "BalanceResponse"
  | "SyncTime"
  | "FishGameRequestTableList"
  | "FishGameJoinTable"
  | "FishGameCollectWin"
  | "FishGameStartTimeLine"
  | "FishGameFire"
  | "FishGameHit"
  | "FishGamePing"
  | "FishGameActiveBullet"
  | "FishGameBonusQuantities"
  | "FishGameDropFromTable"
  | "FishGameStartBonus"
  | "FishGamePlayerInfo"
  | "PingResponse"
  | "FishGameSpawnFish"
  | "FishGameRemoveFish";

export type NetGameSessionId = string | false;

export interface NetGameBaseMessage {
  action: NetGameAction;
  result?: boolean;
  sesId?: NetGameSessionId;
}
// export interface FishGameSpawnFish {
//   data: string; // JSON string containing path data
//   id: number;
// }
// export interface FishGameRemoveFish {
//   data: string; // JSON string containing path data
//   id: number;
// }
// ============================================================================
// APIVersion Types
// ============================================================================

export interface APIVersionRequestData {
  versionMajor: string;
  versionMinor: string;
  gameId: string;
}

export interface APIVersionRequest extends NetGameBaseMessage {
  action: "APIVersionRequest";
  sesId: string;
  data: APIVersionRequestData;
  result: true;
}

export interface TransportConfig {
  reconnectTimeout: number;
}

export interface APIVersionResponseData {
  router: string;
  transportConfig: TransportConfig;
}

export interface APIVersionResponse extends NetGameBaseMessage {
  action: "APIVersionResponse";
  result: true;
  sesId: false;
  data: APIVersionResponseData;
}

// ============================================================================
// CheckBrokenGame Types
// ============================================================================

export interface CheckBrokenGameRequestData {
  clientVersion: string;
  platformType: string;
  userAgent: string;
  accessCode: number;
}

export interface CheckBrokenGameRequest extends NetGameBaseMessage {
  action: "CheckBrokenGameRequest";
  sesId: string;
  data: CheckBrokenGameRequestData;
  result: true;
}

export interface CheckBrokenGameResponseData {
  restoredGameId: number;
}

export interface CheckBrokenGameResponse extends NetGameBaseMessage {
  action: "CheckBrokenGameResponse";
  data: CheckBrokenGameResponseData;
  result: true;
  sesId: string;
}

// ============================================================================
// Auth Types
// ============================================================================

export type SupportedFeature =
  | "Offers"
  | "Jackpots"
  | "InstantJackpots"
  | "SweepStakes"
  | "PaidJackpots";

export interface AuthRequestData {
  clientVersion: string;
  gameId: number;
  supported: SupportedFeature[];
  accessCode: number;
}

export interface AuthRequest extends NetGameBaseMessage {
  action: "AuthRequest";
  sesId: string;
  data: AuthRequestData;
  result: true;
}

export interface ClientInfo {
  maxWin: number;
}

export interface AccountData {
  activeBet: number;
  activeCoinValue: number;
  activeLines: number;
  availableBets: number[];
  availableCoinValues: number[];
  availableLines: number[];
  balance: number;
  betMultiplier: number;
  clientInfo: ClientInfo;
  credits: number;
  currency: string;
  defaultBetExists: string;
  mathVersion: string;
  rtp: string;
  sweepMode: boolean;
}

export interface FishCustomData {
  data: string; // JSON string containing path data
  id: number;
}

export interface GameData {
  fish_custom_data: FishCustomData[];
}

export interface AuthResponseData {
  accountData: AccountData;
  buyItems: null;
  gameData: GameData;
}

export interface AuthResponse extends NetGameBaseMessage {
  action: "AuthResponse";
  data: AuthResponseData;
  result: true;
  sesId: string;
}

// ============================================================================
// Balance Types
// ============================================================================

export interface BalanceRequest extends NetGameBaseMessage {
  action: "BalanceRequest";
  result: true;
  sesId: string;
}

export interface BalanceResponseData {
  activeCoinValue: number;
  balance: number;
  credits: number;
}

export interface BalanceResponse extends NetGameBaseMessage {
  action: "BalanceResponse";
  data: BalanceResponseData;
  result: true;
  sesId: string;
}

// ============================================================================
// SyncTime Types
// ============================================================================

export interface SyncTimeRequestData {
  client_time: string;
}

export interface SyncTimeRequest extends NetGameBaseMessage {
  action: "SyncTime";
  data: SyncTimeRequestData;
  sesId: string;
  result: true;
}

export interface SyncTimeResponseData {
  client_time: string;
  server_time: string;
}

export interface SyncTimeResponse extends NetGameBaseMessage {
  action: "SyncTime";
  data: SyncTimeResponseData;
  result: true;
  sesId: string;
}

// ============================================================================
// FishGameRequestTableList Types
// ============================================================================

export interface FishGameRequestTableListRequest extends NetGameBaseMessage {
  action: "FishGameRequestTableList";
  sesId: string;
  result: true;
}

export interface Board {
  board_id: number;
  seats_status: number[];
}

export interface FishGameRequestTableListData {
  boards: Board[];
}

export interface FishGameRequestTableListResponse extends NetGameBaseMessage {
  action: "FishGameRequestTableList";
  data: FishGameRequestTableListData;
  sesId: string;
  result: true;
}

// ============================================================================
// Fish Game Generic Types
// ============================================================================

export interface FishGameBullet {
  bet: number;
  config_id?: number;
}

export interface FishGameRequestData {
  bullet?: FishGameBullet;
  [key: string]: unknown;
}

export interface FishGameRequest extends NetGameBaseMessage {
  action:
    | "FishGameJoinTable"
    | "FishGameFire"
    | "FishGameHit"
    | "FishGamePing"
    | "FishGameActiveBullet"
    | "PingResponse"
    | "FishGameSpawnFish"
    | "FishGameRemoveFish"
    | "FishGameBonusQuantities"
    | "FishGameDropFromTable"
    | "FishGameStartBonus"
    | "FishGamePlayerInfo";
  data?: FishGameRequestData;
}

export interface FishGameResponseData {
  players_info?: PlayerInfo[];
  winAmount?: number;
  balance?: number;
  response?: {
    request?: {
      targets?: Array<{
        hit_point: unknown;
      }>;
    };
  };
  [key: string]: unknown;
}

export interface FishGameResponse extends NetGameBaseMessage {
  action:
    | "FishGameJoinTable"
    | "FishGameFire"
    | "FishGameHit"
    | "FishGamePing"
    | "FishGameActiveBullet"
    | "PingResponse"
    | "FishGameStartBonus"
    | "FishGameSpawnFish"
    | "FishGameCollectWin"
    | "FishGameStartTimeLine"
    | "FishGameRemoveFish"
    | "FishGameBonusQuantities"
    | "FishGamePlayerInfo";
  data?: FishGameResponseData;
}

export interface PlayerInfo {
  balance: string | number;
  credits: number;
}

// ============================================================================
// Union Types
// ============================================================================

export type NetGameRequest =
  | APIVersionRequest
  | CheckBrokenGameRequest
  | AuthRequest
  | BalanceRequest
  | SyncTimeRequest
  | FishGameRequestTableListRequest
  | FishGameRequest;

export type NetGameResponse =
  | APIVersionResponse
  | CheckBrokenGameResponse
  | AuthResponse
  | BalanceResponse
  | SyncTimeResponse
  | FishGameRequestTableListResponse
  | FishGameResponse;

export type NetGameMessage = NetGameRequest | NetGameResponse;

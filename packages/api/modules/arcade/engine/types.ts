/**
 * Normalized Fish Game Types
 *
 * The event-driven contract between protocol adapters and the fish engine.
 * All providers convert their wire format to these types before hitting the engine.
 * Modelled after NetGame's JSON protocol (most modern).
 */

// ============================================================
// INBOUND: Player → Engine
// ============================================================

export interface NormalizedAuth {
  type: "auth";
  userId: string;
  gameId: string;
}

export interface NormalizedBalance {
  type: "balance";
  userId: string;
}

export interface NormalizedJoinRoom {
  type: "join";
  userId: string;
  roomType: number;
  pos?: number;
}

export interface NormalizedLeaveRoom {
  type: "leave";
  userId: string;
}

export interface NormalizedFire {
  type: "fire";
  userId: string;
  bulletId: number;
  bet: number;
  angle: number;
  lockFishId?: number;
}

export interface NormalizedHit {
  type: "hit";
  userId: string;
  bulletId: number;
  fishSerials: string[];
}

export interface NormalizedBomb {
  type: "bomb";
  userId: string;
  bombId: number;
  fishSerials: string[];
}

export interface NormalizedPing {
  type: "ping";
  userId: string;
  clientTime: number;
}

export interface NormalizedChangeBet {
  type: "changeBet";
  userId: string;
  betLevel: number;
}

export interface NormalizedChangeWeapon {
  type: "changeWeapon";
  userId: string;
  weaponIndex: number;
}

export type NormalizedInbound =
  | NormalizedAuth
  | NormalizedBalance
  | NormalizedJoinRoom
  | NormalizedLeaveRoom
  | NormalizedFire
  | NormalizedHit
  | NormalizedBomb
  | NormalizedPing
  | NormalizedChangeBet
  | NormalizedChangeWeapon;

// ============================================================
// OUTBOUND: Engine → Player (or broadcast to room)
// ============================================================

export interface OutboundLogin {
  type: "login";
  userId: string;
  balance: number;
  credits: number;
  currency: string;
  betLevels: number[];
  denom: number;
  username?: string;
}

export interface OutboundBalance {
  type: "balance";
  userId: string;
  balance: number;
  credits: number;
}

export interface OutboundRoomInfo {
  type: "roomInfo";
  userId: string;
  roomId: string;
  roomType: number;
  maxPlayers: number;
  players: PlayerInfo[];
  paths: PathInfo[];
  fishes: SpawnedFish[];
  goldPool: number;
}

export interface OutboundSpawn {
  type: "spawn";
  roomId: string;
  fishes: SpawnedFish[];
}

export interface OutboundRemove {
  type: "remove";
  roomId: string;
  serials: string[];
}

export interface OutboundFire {
  type: "fire";
  roomId: string;
  pos: number;
  bulletId: number;
  bet: number;
  angle: number;
}

export interface OutboundCapture {
  type: "capture";
  roomId: string;
  pos: number;
  bulletId: number;
  results: CaptureResult[];
  totalWin: number;
  newBalance: number;
}

export interface OutboundBomb {
  type: "bomb";
  roomId: string;
  pos: number;
  bombId: number;
  results: CaptureResult[];
  totalWin: number;
}

export interface OutboundPool {
  type: "pool";
  roomId: string;
  goldPool: number;
}

export interface OutboundPlayerJoin {
  type: "playerJoin";
  roomId: string;
  pos: number;
  player: PlayerInfo;
}

export interface OutboundPlayerLeave {
  type: "playerLeave";
  roomId: string;
  pos: number;
}

export interface OutboundSceneReady {
  type: "sceneReady";
  roomId: string;
  secondsUntilSwitch: number;
}

export interface OutboundSceneSwitch {
  type: "sceneSwitch";
  roomId: string;
  sceneId: number;
}

export interface OutboundTide {
  type: "tide";
  roomId: string;
  paths: PathInfo[];
}

export interface OutboundPong {
  type: "pong";
  userId: string;
  serverTime: number;
  clientTime: number;
}

export interface OutboundError {
  type: "error";
  userId: string;
  code: string;
  message: string;
}

export type NormalizedOutbound =
  | OutboundLogin
  | OutboundBalance
  | OutboundRoomInfo
  | OutboundSpawn
  | OutboundRemove
  | OutboundFire
  | OutboundCapture
  | OutboundBomb
  | OutboundPool
  | OutboundPlayerJoin
  | OutboundPlayerLeave
  | OutboundSceneReady
  | OutboundSceneSwitch
  | OutboundTide
  | OutboundPong
  | OutboundError;

// ============================================================
// SHARED DATA TYPES
// ============================================================

export interface PlayerInfo {
  pos: number;
  userId: string;
  username: string;
  balance: number;
  betLevel: number;
  weaponIndex: number;
}

export interface SpawnedFish {
  serial: string;
  type: number;
  pathId: number;
  pathKind: number;
  startPoint: { x: number; y: number };
  velocity: number;
  lifeTime: number;
  age?: number;
  score: number;
  isFrozen?: boolean;
  groupId?: string;
}

export interface PathInfo {
  id: number;
  kind: number;
  x: number[];
  y: number[];
}

export interface CaptureResult {
  serial: string;
  type: number;
  killed: boolean;
  winAmount: number;
  score: number;
  bombTriggered?: boolean;
  freezeTriggered?: boolean;
}

// ============================================================
// ROOM CONFIG
// ============================================================

export interface RoomConfig {
  roomType: number;
  minBet: number;
  maxBet: number;
  baseScore: number;
  maxPlayers: number;
  betLevels: number[];
  maxFishCount: number;
  sceneDuration: number;
  goldPoolBase: number;
  // Spawn intervals by fish type (ms)
  spawnIntervals: Record<number, number>;
  // Path kinds available for spawning
  availablePaths: number[];
}

// ============================================================
// FISH DEFINITION
// ============================================================

export interface FishDefinition {
  type: number;
  name: string;
  score: number;
  maxScore?: number;
  category: "normal" | "boss" | "bomb" | "lock" | "group" | "king" | "skill";
  pathKinds: number[];
}

// ============================================================
// CAPTURE ENGINE INTERFACES
// ============================================================

export interface CaptureConfig {
  baseScore: number;
  gameFee: number;
  jackpotEnabled: boolean;
  jackpotWinRate: number;
  jackpotKillRate: number;
  jackpotMinBet: number;
  jackpotMinPool: number;
  jackpotMaxPool: number;
  winGoldRate: number;
  loseGoldRate: number;
  winGold: number;
  loseGold: number;
}

export interface CaptureDeps {
  config: CaptureConfig;
  fishDefinitions: Map<number, FishDefinition>;
}

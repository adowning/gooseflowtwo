import type { EventEmitter } from "events";
import { RTPEngine } from "../services/RTPEngine";
import type { SystemAdapter } from "../services/SystemAdapter";
import { WalletCache } from "../services/WalletCache";
import type { FishDamageTuple, FishPayTuple } from "../types/arcade.types";
import { GameUtils } from "../utils/GameUtils";
import { type ArcadeMessage, BaseHandler, type GameData } from "./BaseHandler";

/**
 * Interface for initialization data
 */
interface InitData {
  [key: string]: unknown;
}

/**
 * Interface for hit/fire data
 */
interface HitData {
  requestId: string;
  bullet_id: string;
  bet_amount: number;
  is_bomb: boolean;
  bomb_id?: string;
  hit_items: [number, number][];
}

/**
 * Interface for room entry data
 */
interface RoomEntryData {
  requestId: string;
  type: string;
}

/**
 * Interface for balance request data
 */
interface BalanceRequestData {
  requestId?: string;
}

/**
 * Active fish tracking interface
 */
interface SceneFish {
  [fishKey: string]: {
    curFishUID: number;
    fishId: number;
    fishHealth: number;
    fishPay: number;
    fishTime: number;
  };
}

/**
 * FuFarm game-specific data extending base GameData
 */
export interface FuFarmGameData extends GameData {
  slotState?: string;
  freeInfo?: { count: number; index: number };
  fishesId?: number[];
  fishesId_?: number;
  gameSettings?: {
    bets?: string[];
    limits?: {
      time1?: number;
      time2?: number;
      time3?: number;
      sum_win1?: number;
      sum_win2?: number;
      sum_win3?: number;
      one_win1?: number;
      one_win2?: number;
      one_win3?: number;
    };
  };
  gameCommand?: string | null;
  gameCode?: string | null;
  gameBalanceInCents?: number | null;
  sceneBullets?: unknown[];
  sceneFishes?: SceneFish;
}

interface FuFarmSettings {
  bets?: string[];
  limits?: Record<string, number>;
}

/**
 * FuFarmSW Game Class
 * Extends BaseHandler to implement FuFarm fishing game logic
 */
export class FuFarmSW extends BaseHandler {
  // Game state properties
  private gameCommand: string | null = null;
  private gameCode: string | null = null;
  private gameSettingsObj: FuFarmSettings | null = null;
  protected override gameBalanceInCents: number = 0;

  // Fish data structures
  private fishPay: FishPayTuple = {};
  private fishDamage: FishDamageTuple = {};

  // Fish spawning data
  private fishesId: number[] = [];
  private fishesId_: number = 0;

  constructor(emitter: EventEmitter, system: SystemAdapter) {
    super(emitter, system);
    this.initializeFishData();
    this.initializeFishArrays();
  }

  /**
   * Initialize fish payout data
   */
  private initializeFishData(): void {
    // Fish payout configurations
    this.fishPay["Fish_1"] = [2, 2]; // Fixed: Removed duplicate initialization
    this.fishPay["Fish_103"] = [0, 0];
    this.fishPay["Fish_0"] = [0, 0];
    this.fishPay["Fish_2"] = [2, 2];
    this.fishPay["Fish_3"] = [3, 3];
    this.fishPay["Fish_4"] = [4, 4];
    this.fishPay["Fish_5"] = [5, 5];
    this.fishPay["Fish_6"] = [6, 6];
    this.fishPay["Fish_7"] = [7, 7];
    this.fishPay["Fish_8"] = [20, 20];
    this.fishPay["Fish_9"] = [8, 8];
    this.fishPay["Fish_10"] = [30, 30];
    this.fishPay["Fish_11"] = [10, 10];
    this.fishPay["Fish_12"] = [12, 12];
    this.fishPay["Fish_13"] = [15, 15];
    this.fishPay["Fish_14"] = [18, 18];
    this.fishPay["Fish_15"] = [25, 25];
    this.fishPay["Fish_16"] = [40, 40];
    this.fishPay["Fish_17"] = [50, 50];
    this.fishPay["Fish_18"] = [80, 80];
    this.fishPay["Fish_1901"] = [50, 50];
    this.fishPay["Fish_1902"] = [80, 80];
    this.fishPay["Fish_1903"] = [100, 100];
    this.fishPay["Fish_1904"] = [150, 150];
    this.fishPay["Fish_1905"] = [200, 200];
    this.fishPay["Fish_1906"] = [300, 300];
    this.fishPay["Fish_1907"] = [500, 500];
    this.fishPay["Fish_2001"] = [200, 200];
    this.fishPay["Fish_2002"] = [250, 250];
    this.fishPay["Fish_2003"] = [300, 300];
    this.fishPay["Fish_2004"] = [350, 350];
    this.fishPay["Fish_2005"] = [500, 500];
    this.fishPay["Fish_2006"] = [888, 888];
    this.fishPay["Fish_21"] = [5, 5];

    // Fish damage configurations
    this.fishDamage["Fish_0"] = [0, 0];
    this.fishDamage["Fish_1"] = [6, 6];
    this.fishDamage["Fish_2"] = [6, 6];
    this.fishDamage["Fish_3"] = [10, 10];
    this.fishDamage["Fish_4"] = [10, 10];
    this.fishDamage["Fish_5"] = [10, 10];
    this.fishDamage["Fish_6"] = [16, 16];
    this.fishDamage["Fish_7"] = [16, 16];
    this.fishDamage["Fish_8"] = [30, 30];
    this.fishDamage["Fish_9"] = [20, 20];
    this.fishDamage["Fish_10"] = [60, 60];
    this.fishDamage["Fish_11"] = [30, 30];
    this.fishDamage["Fish_12"] = [30, 30];
    this.fishDamage["Fish_13"] = [30, 30];
    this.fishDamage["Fish_14"] = [50, 50];
    this.fishDamage["Fish_15"] = [60, 60];
    this.fishDamage["Fish_16"] = [100, 100];
    this.fishDamage["Fish_17"] = [100, 100];
    this.fishDamage["Fish_18"] = [100, 100];
    this.fishDamage["Fish_1901"] = [100, 100];
    this.fishDamage["Fish_1902"] = [200, 200];
    this.fishDamage["Fish_1903"] = [100, 100];
    this.fishDamage["Fish_1904"] = [140, 140];
    this.fishDamage["Fish_1905"] = [140, 140];
    this.fishDamage["Fish_1906"] = [140, 140];
    this.fishDamage["Fish_1907"] = [200, 200];
    this.fishDamage["Fish_2001"] = [200, 200];
    this.fishDamage["Fish_2002"] = [200, 200];
    this.fishDamage["Fish_2003"] = [200, 200];
    this.fishDamage["Fish_2004"] = [300, 300];
    this.fishDamage["Fish_2005"] = [300, 300];
    this.fishDamage["Fish_2006"] = [200, 200];
    this.fishDamage["Fish_21"] = [6, 6];
    this.fishDamage["Fish_103"] = [10000, 10000];
  }

  /**
   * Initialize fish spawning arrays
   */
  private initializeFishArrays(): void {
    this.fishesId = [
      1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
      1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2,
      2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4,
      4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5,
      5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6,
      6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7,
      7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8,
      8, 8, 8, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 10, 10, 10, 10, 10, 10,
      10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11,
      11, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 13, 13, 13, 13, 13, 13, 13, 13, 13,
      13, 13, 13, 13, 13, 14, 14, 14, 14, 14, 14, 14, 14, 14, 15, 15, 15, 15, 15, 15, 15, 15, 16,
      16, 16, 16, 16, 16, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 18, 18, 18, 18, 18,
      18, 18, 18, 19, 19, 19, 19, 19, 19, 19, 19, 19, 19, 21, 21, 21, 21, 22, 22, 23, 24, 24, 25,
      26,
    ];

    this.fishesId = GameUtils.ShuffleArray(this.fishesId);
  }

  /**
   * Get initial game data for FuFarm game
   */
  protected getInitialGameData(): GameData {
    return {
      Bet: 0,
      BetCnt: 0,
      BetArr: [],
      BetLevel: 0,
      GamePause: 0,
      WaveTime: 0,
      WaveTimeLimit: 0,
      CurScene: 0,
      IsGroupFish: 0,
      Fishes: {},
      Bullets: [],
      freeInfo: { count: -1, index: 0 },
      slotState: "",
    };
  }

  /**
   * Handle fish updates - spawn new fish
   */
  protected fishesUpdate(): void {
    const curFishOX = -10;
    const curFishOY = -20;

    let curFishId: number = 1; // Default to Fish_1
    let validFishIdFound = false;
    let attempts = 0;
    const maxAttempts = 10;

    // Find a valid fish ID that has both damage and pay data
    while (!validFishIdFound && attempts < maxAttempts) {
      const candidateFishId = this.fishesId[GameUtils.RandomInt(0, this.fishesId.length - 1)];
      if (
        candidateFishId !== undefined &&
        this.fishDamage["Fish_" + candidateFishId] &&
        this.fishPay["Fish_" + candidateFishId]
      ) {
        curFishId = candidateFishId;
        validFishIdFound = true;
      }
      attempts++;
    }

    const curFishUID = GameUtils.RandomInt(1, 1000000);
    const curTime = new Date();

    const routes = [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26,
      27,
    ];
    const route = routes[GameUtils.RandomInt(0, routes.length - 1)];

    const cFishHealth = GameUtils.RandomInt(
      this.fishDamage["Fish_" + curFishId]![0]!,
      this.fishDamage["Fish_" + curFishId]![1]!,
    );
    const cFishPay = GameUtils.RandomInt(
      this.fishPay["Fish_" + curFishId]![0]!,
      this.fishPay["Fish_" + curFishId]![1]!,
    );

    const sceneFishes = this.gameData.Fishes as SceneFish;
    sceneFishes["fish_" + curFishUID] = {
      curFishUID: curFishUID,
      fishId: curFishId,
      fishHealth: cFishHealth,
      fishPay: cFishPay,
      fishTime: curTime.getTime(),
    };

    const fishPreset =
      '{"message":[{"uid":' +
      curFishUID +
      ',"type":1,"classid":' +
      curFishId +
      ',"fishid":' +
      curFishId +
      ',"born_time":' +
      curTime.getTime() +
      ',"routeid":' +
      route +
      ',"offsettype":0,"offsetx":' +
      curFishOX +
      ',"offsety":' +
      curFishOY +
      ',"offsetr":0,"dead_time":' +
      (curTime.getTime() + 30000) +
      ',"angel":0,"pos":0,"rate":' +
      cFishPay +
      ',"gun_rate":1,"extra":0}],"succ":true,"errinfo":"ok","type":"increasesprites"}';

    this.sendMessage(fishPreset);

    this.fishesId_++;
  }

  /**
   * Initialize game
   */
  private async init(_dat: InitData): Promise<void> {
    try {
      const balance = await this.getBalance();
      if (balance === null || balance === undefined) {
        throw new Error("Balance is null or undefined");
      }
      const balanceInCents = balance * 100;
      this.gameBalanceInCents = balanceInCents;

      const username = this.system.user?.username || "player";
      const response =
        '42["init",{"gameSession":"eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9.eyJzZXNzaW9uSWQiOiIwIiwiaWQiOiJnYW1lczpjb250ZXh0OjE1MDpwbGF5ZXIxNTg5MTMzODk5MzQxOnN3X2Z1ZmlzaF9pbnR3Om1vYmlsZSIsImdhbWVNb2RlIjoiZnVuIiwiaWF0IjoxNTg5MTMzOTIwLCJpc3MiOiJza3l3aW5kZ3JvdXAifQ.7U9pc0abgmefSMTWYhhmWREN8bB0QsasvKhq5jzUldsBSHmgiY48qbzl7oGLVDpTDGwwX7eyJIng9rVsfM7uoQ","balance":{"currency":"","amount":' +
        balanceInCents +
        ',"real":{"amount":' +
        balanceInCents +
        '},"bonus":{"amount":0}},"result":{"request":"init","player_id":"' +
        username +
        '","player_code":"' +
        username +
        '","player_name":"' +
        username +
        '","coins_rate":0.01,"settings":{"coinsRate":0.01,"defaultCoin":1,"coins":[1],"currencyMultiplier":100}},"gameSettings":{},"brandSettings":{"fullscreen":true},"roundEnded":true}]';

      this.sendMessage(response);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.emitter.emit("Error", `Initialization failed: ${message}`);
      // Send error response to client
      const errorResponse =
        '42["error",{"message":"Initialization failed","error":"' +
        message.replace(/"/g, '\\"') +
        '","roundEnded":true}]';
      this.sendMessage(errorResponse);
    }
  }

  /**
   * Handle hit/fire mechanics
   */
  private async startBonus(_dat: [string, HitData]): Promise<void> {
    const curTime = new Date();
    const response: string[] = [];
    let totalWin = 0;
    let parsedAllbet: number = 0;

    // --- NEW ARCHITECTURE: WalletCache & RTPEngine ---
    const walletCache = WalletCache.getInstance();
    const userId = this.system.user!.id;

    try {
      const requestId = _dat[1].requestId;
      const bulletId = _dat[1].bullet_id; // This might not be relevant for bonus
      const allbet = _dat[1].bet_amount / 100; // Base bet for bonus calculation
      const is_bomb = _dat[1].is_bomb; // Unlikely for bonus, but keep for consistency

      parsedAllbet = typeof allbet === "string" ? parseFloat(allbet) : allbet;

      // For bonus, we don't deduct bet. It's a win event.
      // We might need to check if the bonus was triggered by a previous bet.

      // Simulate bonus win logic
      // For example, a fixed bonus amount or a multiplier of the base bet
      const bonusMultiplier = 10; // Example: 10x the base bet
      const bonusWin = parsedAllbet * bonusMultiplier;

      totalWin += bonusWin;

      // Credit Winnings
      if (totalWin > 0) {
        walletCache.payout(userId, totalWin);
      }

      const endBalance = walletCache.getBalance(userId);

      // Handle bonus response
      response.push(
        '42["play",{"balance":{"currency":"","amount":' +
          endBalance * 100 +
          ',"real":{"amount":' +
          endBalance * 100 +
          '},"bonus":{"amount":0}},"result":{"request":"startBonus","requestId":' +
          requestId +
          ',"bullet_id":' +
          bulletId +
          ',"bet_amount":' +
          parsedAllbet +
          ',"coins_amount":' +
          GameUtils.FixNumber(totalWin * 100) +
          ',"is_bomb":' +
          (is_bomb ? "true" : "false") +
          ',"rewards":[],"timestamp":' +
          curTime.getTime() +
          ',"is_season":false,"coins_rate":0.01},"requestId":' +
          requestId +
          ',"roundEnded":false}]',
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.emitter.emit("Error", `Bonus processing failed: ${message}`);
      const errorResponse =
        '42["error",{"message":"Bonus processing failed","error":"' +
        message.replace(/"/g, '\\"') +
        '","requestId":' +
        (_dat[1]?.requestId || "0") +
        ',"roundEnded":true}]';
      this.sendMessage(errorResponse);
      return;
    }

    // Send responses
    for (const rpc of response) {
      this.sendMessage(rpc);
    }
  }

  /**
   * Handle hit/fire mechanics (Moved and cleaned up)
   */
  private async hit(dat: [string, HitData]): Promise<void> {
    const curTime = new Date();
    const response: string[] = [];
    let totalWin = 0;
    let balanceUpdated = false;
    let parsedAllbet: number = 0;

    // --- NEW ARCHITECTURE: WalletCache & RTPEngine ---
    const walletCache = WalletCache.getInstance();
    const userId = this.system.user!.id;
    const operatorId = this.system.user!.activeOperatorId;

    try {
      const requestId = dat[1].requestId;
      const bulletId = dat[1].bullet_id;
      const allbet = dat[1].bet_amount / 100;
      const is_bomb = dat[1].is_bomb;

      parsedAllbet = typeof allbet === "string" ? parseFloat(allbet) : allbet;

      // 1. Validate Bet & Balance
      if (parsedAllbet < 0.0001 || !Number.isFinite(parsedAllbet)) {
        this.emitter.emit("Error", "Invalid bet");
        return;
      }

      // 2. Deduct Bet Immediately
      if (!walletCache.wager(userId, parsedAllbet)) {
        return;
      }
      balanceUpdated = true;

      let items: [number, number][] = [];
      let items_: [number, number][] = [];

      const hitItems = dat[1].hit_items || [];

      if (is_bomb !== true) {
        items = hitItems;
      } else {
        items_ = hitItems;
      }

      const kills: string[] = [];

      // Process regular hits
      for (let i = 0; i < items.length; i++) {
        const curItem = items[i];
        if (curItem && curItem[0] !== undefined && curItem[1] !== undefined) {
          const fishType = "Fish_" + curItem[0];
          const fishId = curItem[1];

          if (this.fishPay[fishType]) {
            const payRange = this.fishPay[fishType]!;
            const multiplier = payRange[1]!;
            const bankBalance = walletCache.getBank(operatorId);

            const hitResult = await RTPEngine.resolveHitLegacy(
              parsedAllbet,
              multiplier,
              operatorId,
              bankBalance,
            );

            if (hitResult.success) {
              const win = parsedAllbet * multiplier;
              totalWin += win;
              kills.push("" + fishId + "");
            }
          }
        }
      }

      // Process bonus items
      for (let i = 0; i < items_.length; i++) {
        const curItem = items_[i];
        if (curItem && curItem[0] !== undefined && curItem[1] !== undefined) {
          const fishType = "Fish_" + curItem[0];
          const fishId = curItem[1];

          if (this.fishPay[fishType]) {
            const payRange = this.fishPay[fishType]!;
            const multiplier = payRange[1]!;
            const bankBalance = walletCache.getBank(operatorId);

            const hitResult = await RTPEngine.resolveHitLegacy(
              parsedAllbet,
              multiplier,
              operatorId,
              bankBalance,
            );

            if (hitResult.success) {
              const win = parsedAllbet * multiplier;
              totalWin += win;
              kills.push("" + fishId + "");
            }
          }
        }
      }

      // Credit Winnings
      if (totalWin > 0) {
        walletCache.payout(userId, totalWin);
      }

      const endBalance = walletCache.getBalance(userId);

      // Handle fire response
      const is_bomb_str = is_bomb ? "true" : "false";

      response.push(
        '42["play",{"balance":{"currency":"","amount":' +
          endBalance * 100 +
          ',"real":{"amount":' +
          endBalance * 100 +
          '},"bonus":{"amount":0}},"result":{"request":"fire","requestId":' +
          requestId +
          ',"bullet_id":' +
          bulletId +
          ',"bet_amount":' +
          parsedAllbet +
          ',"coins_amount":' +
          GameUtils.FixNumber(totalWin * 100) +
          ',"is_bomb":' +
          is_bomb_str +
          ',"rewards":[' +
          kills.join(",") +
          '],"timestamp":' +
          curTime.getTime() +
          ',"is_season":false,"coins_rate":0.01},"requestId":' +
          requestId +
          ',"roundEnded":false}]',
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.emitter.emit("Error", `Hit processing failed: ${message}`);
      if (balanceUpdated) {
        walletCache.payout(userId, parsedAllbet);
      }

      const errorResponse =
        '42["error",{"message":"Hit processing failed","error":"' +
        message.replace(/"/g, '\\"') +
        '","requestId":' +
        (dat[1]?.requestId || "0") +
        ',"roundEnded":true}]';
      this.sendMessage(errorResponse);
      return;
    }

    // Send responses
    for (const rpc of response) {
      this.sendMessage(rpc);
    }
  }

  /**
   * Handle room entry
   */
  private async enterRoom(dat: [string, RoomEntryData]): Promise<void> {
    try {
      // Get game settings
      const gameSettings: {
        game?: {
          bet?: string;
          time1?: number;
          time2?: number;
          time3?: number;
          sum_win1?: number;
          sum_win2?: number;
          sum_win3?: number;
          one_win1?: number;
          one_win2?: number;
          one_win3?: number;
        };
      } = {}; // Placeholder if economyModule is removed

      // Load WalletCache
      await WalletCache.getInstance().loadWallet(
        this.system.user!.id,
        this.system.sessionToken || undefined,
      );

      const fuSettings: FuFarmSettings = {};
      fuSettings.bets = gameSettings.game?.bet?.split(",") || [];

      // Set limits
      fuSettings.limits = {};
      fuSettings.limits["time1"] = (gameSettings.game?.time1 || 0) * 60;
      fuSettings.limits["time2"] = (gameSettings.game?.time2 || 0) * 60;
      fuSettings.limits["time3"] = (gameSettings.game?.time3 || 0) * 60;
      fuSettings.limits["sum_win1"] = gameSettings.game?.sum_win1 || 0;
      fuSettings.limits["sum_win2"] = gameSettings.game?.sum_win2 || 0;
      fuSettings.limits["sum_win3"] = gameSettings.game?.sum_win3 || 0;
      fuSettings.limits["one_win1"] = gameSettings.game?.one_win1 || 0;
      fuSettings.limits["one_win2"] = gameSettings.game?.one_win2 || 0;
      fuSettings.limits["one_win3"] = gameSettings.game?.one_win3 || 0;
      this.gameSettingsObj = fuSettings;

      // Initialize game data
      this.gameData.slotState = "";
      this.gameData.freeInfo = { count: -1, index: 0 };

      // Get balance
      const balanceInCents = await this.getBalance();
      this.gameBalanceInCents = balanceInCents * 100;

      // Room entry response
      const curTime = new Date();
      const requestId = dat[1].requestId;
      const roomType = dat[1].type;

      const response =
        '42["play",{"balance":{"currency":"","amount":' +
        balanceInCents +
        ',"real":{"amount":' +
        balanceInCents +
        '},"bonus":{"amount":0}},"result":{"request":"room-enter","type":"' +
        roomType +
        '","room_id":"ID-' +
        roomType +
        '","timestamp":' +
        curTime.getTime() +
        ',"roundEnded":false},"requestId":' +
        requestId +
        ',"roundEnded":false}]';

      console.log("starting fishie:, ", response);
      this.sendMessage(response);
      console.log("starting fishies");
      // Start fish updates
      this.startFishesUpdate();
    } catch (error: unknown) {
      const err = error as Error;
      this.emitter.emit("Error", `Room entry failed: ${err.message}`);
      // Send error response to client
      const errorResponse =
        '42["error",{"message":"Room entry failed","error":"' +
        err.message.replace(/"/g, '\\"') +
        '","requestId":' +
        (dat[1]?.requestId || "0") +
        ',"roundEnded":true}]';
      this.sendMessage(errorResponse);
    }
  }

  /**
   * Handle game messages
   */
  protected async handleMessage(data: ArcadeMessage | string): Promise<void> {
    // Handle probe messages
    if (data === "2probe") {
      const response = "3probe";
      this.sendMessage(response);
      this.msgHandler = 1;
      return;
    } else if (data === "2") {
      const response = "3";
      this.sendMessage(response);
      this.msgHandler = 1;
      return;
    } else if (data === "5") {
      this.msgHandler = 1;
      return;
    }

    // Parse different message formats
    let gameData: unknown;
    let isArrayFormat = false;

    // Handle fullRequest format from DefaultPlayer
    if (typeof data === "object" && data !== null && "fullRequest" in data && data.fullRequest) {
      try {
        // Extract the actual message from fullRequest
        const fullRequest = data.fullRequest;
        const fullRequestStr = new TextDecoder().decode(fullRequest);
        if (fullRequestStr.startsWith("42[")) {
          // Parse 42[...] format from fullRequest
          // The format is like: 42["init",{"requestId":"1","roundEnded":true}]
          // We need to extract the array part
          const arrayStart = fullRequestStr.indexOf("[");
          const arrayEnd = fullRequestStr.lastIndexOf("]");
          if (arrayStart !== -1 && arrayEnd !== -1 && arrayEnd > arrayStart) {
            const arrayStr = fullRequestStr.substring(arrayStart, arrayEnd + 1);
            // Use JSON.parse to parse the array
            gameData = JSON.parse(arrayStr);
            if (Array.isArray(gameData)) {
              isArrayFormat = true;
            }
          }
        }
      } catch (e) {
        console.error(`[FuFarmSW] Failed to parse fullRequest: ${e}`);
        this.msgHandler = 1;
        return;
      }
    } else if (Array.isArray(data)) {
      // Direct array format: ["init", {...}]
      gameData = data;
      isArrayFormat = true;
    } else if (typeof data === "string" && data.startsWith("42[")) {
      try {
        // Parse 42[...] format
        const jsonStart = data.indexOf("{");
        if (jsonStart !== -1) {
          const jsonStr = data.substring(jsonStart);
          gameData = JSON.parse(jsonStr);
          if (Array.isArray(gameData)) {
            isArrayFormat = true;
          }
        }
      } catch (e) {
        console.error(`[FuFarmSW] Failed to parse 42[ message: ${e}`);
        this.msgHandler = 1;
        return;
      }
    } else if (typeof data === "object" && data !== null && "gameData" in data && data.gameData) {
      // Legacy format with gameData property
      gameData = (data as Record<string, unknown>).gameData;
    } else {
      // Unknown format
      console.error(`[FuFarmSW] Unknown message format: ${typeof data}, data:`, data);
      this.msgHandler = 1;
      return;
    }

    // Determine game command based on format
    let gameCommand = "";
    const gData = gameData as unknown[];
    if (isArrayFormat) {
      // Array format: ["command", {...}]
      if (gData[0] === "play") {
        gameCommand = (gData[1] as Record<string, string>)?.request || "";
      } else {
        gameCommand = (gData[0] as string) || "";
      }
    } else {
      // Legacy object format
      if (Array.isArray(gData) && gData[0] === "play") {
        gameCommand = (gData[1] as Record<string, string>)?.request || "";
      } else if (Array.isArray(gData)) {
        gameCommand = (gData[0] as string) || "";
      }
    }

    this.gameCommand = gameCommand;

    // Route to appropriate handler
    switch (gameCommand) {
      case "init":
        await this.init(gameData as InitData);
        break;

      case "balance":
        await this.balance(gameData as [string, BalanceRequestData]);
        break;

      case "list-rooms":
        await this.listRooms(gameData as [string, BalanceRequestData]);
        break;

      case "room-exit":
        await this.exitRoom(gameData as [string, BalanceRequestData]);
        break;

      case "room-enter":
        await this.enterRoom(gameData as [string, RoomEntryData]);
        break;

      case "fire":
        await this.hit(gameData as [string, HitData]);
        break;

      case "shot":
        await this.hit(gameData as [string, HitData]);
        break;

      case "startBonus":
        await this.startBonus(gameData as [string, HitData]);
        break;

      default:
        console.log(`[FuFarmSW] Unknown command: ${gameCommand}`);
        break;
    }

    this.msgHandler = 1;
  }

  /**
   * Handle balance request
   */
  private async balance(_dat: [string, BalanceRequestData]): Promise<void> {
    try {
      const balance = await this.getBalance();
      if (balance === null || balance === undefined) {
        throw new Error("Balance is null or undefined");
      }
      const balanceInCents = balance * 100;
      this.gameBalanceInCents = balanceInCents;

      const response =
        '42["balance",{"gameSession":"eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9.eyJzZXNzaW9uSWQiOiIwIiwiaWQiOiJnYW1lczpjb250ZXh0OjE1MDpwbGF5ZXIxNTg5MTIyMzE5NDcwOnN3X2Z1ZmlzaF9pbnR3Om1vYmlsZSIsImdhbWVNb2RlIjoiZnVuIiwiaWF0IjoxNTg5MTIyNDg3LCJpc3MiOiJza3l3aW5kZ3JvdXAifQ.mNF0rwOpuY3pE6rV55zbBc1q03yM3QtawnKQUmVKWlXwGpIm74lTx5oazOSaZtoEtbnBXoFdfsqrnzC_kQpVXw","balance":{"currency":"","amount":' +
        balanceInCents +
        ',"real":{"amount":' +
        balanceInCents +
        '},"bonus":{"amount":0}},"result":{"request":"balance"}}]';

      this.sendMessage(response);
    } catch (error: unknown) {
      const err = error as Error;
      this.emitter.emit("Error", `Balance request failed: ${err.message}`);
      // Send error response to client
      const errorResponse =
        '42["error",{"message":"Balance request failed","error":"' +
        err.message.replace(/"/g, '\\"') +
        '","roundEnded":true}]';
      this.sendMessage(errorResponse);
    }
  }

  /**
   * List available rooms
   */
  private async listRooms(dat: [string, BalanceRequestData]): Promise<void> {
    const balance = await this.getBalance();
    if (balance === null || balance === undefined) {
      throw new Error("Balance is null or undefined");
    }
    const balanceInCents = balance;
    this.gameBalanceInCents = balanceInCents;

    const requestId = dat[1].requestId;

    const response =
      '42["play",{"balance":{"currency":"","amount":' +
      balanceInCents +
      ',"real":{"amount":' +
      balanceInCents +
      '},"bonus":{"amount":0}},"result":{"request":"list-rooms","rooms":[{"type":"1","bet_list":[1,2,3,4,5,6,7,8,9],"active":true,"default_bet":1},{"type":"2","bet_list":[10,20,30,40,50,60,70,80,90],"active":true,"default_bet":10},{"type":"3","bet_list":[100,200,300,400,500,600,700,800,900,1000],"active":true,"default_bet":100}]},"requestId":' +
      requestId +
      ',"roundEnded":true}]';

    this.sendMessage(response);
  }

  /**
   * Handle ping/heartbeat
   */
  private async ping(_dat: unknown): Promise<void> {
    const curTime = new Date();
    const response = '{"type":"heart","message":{"time":' + curTime.getTime() + "}}";
    this.sendMessage(response);
  }

  /**
   * Handle room exit
   */
  private async exitRoom(dat: [string, BalanceRequestData]): Promise<void> {
    const curTime = new Date();
    const balance = await this.getBalance();
    const balanceInCents = (balance || 0) * 100;
    this.gameBalanceInCents = balanceInCents;
    const requestId = dat[1].requestId;

    const response =
      '42["play",{"balance":{"currency":"","amount":' +
      balanceInCents +
      ',"real":{"amount":' +
      balanceInCents +
      '},"bonus":{"amount":0}},"result":{"request":"room-exit","timestamp":' +
      curTime.getTime() +
      ',"roundEnded":true},"requestId":' +
      requestId +
      ',"roundEnded":true}]';

    this.sendMessage(response);
  }
}

// Export Game as an alias for FuFarmSW for legacy compatibility
export const Game = FuFarmSW;

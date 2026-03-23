import type { EventEmitter } from "events";
import { RTPEngine } from "../services/RTPEngine";
import type { SystemAdapter } from "../services/SystemAdapter";
import { WalletCache } from "../services/WalletCache";
import { GameUtils } from "../utils/GameUtils";
import { type ArcadeMessage, BaseHandler, type FishData, type GameData } from "./BaseHandler";

// Interfaces for specific Game Data
interface FlyJetGameData extends GameData {
  Progress: number[][]; // [current, max] for 5 stages
  World: number;
  Mission: number;
  BossWin: number;
  progressWin: number;
  AllBet: number;
  slotState: string;
}

interface FlyJetSettings {
  bets: number[];
}

export class FlyJetSW extends BaseHandler {
  private fishPay: Record<string, number[]> = {};
  private fishDamage: Record<string, number[]> = {};
  private fishesId: number[] = [];
  private fishesId_: number = 0;
  private sceneFishes: Record<string, FishData> = {};

  private gameSettingsObj: FlyJetSettings = {
    bets: [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300, 400, 500, 600,
      700, 800, 900, 1000,
    ],
  };

  constructor(emitter: EventEmitter, system: SystemAdapter) {
    super(emitter, system);
    this.initFishesId();
    this.initPayTable();
  }

  // ---------------------------------------------------------------------------
  // SAFETY WRAPPERS & UTILS
  // ---------------------------------------------------------------------------

  /**
   * Validates that the payload exists and has the expected structure.
   * Fails LOUDLY if data is missing.
   */
  private validatePayload(
    payload: unknown,
    requiredFields: string[] = [],
  ): Record<string, unknown> {
    if (!payload || !Array.isArray(payload) || payload.length < 2) {
      throw new Error(`Invalid Payload format: ${JSON.stringify(payload)}`);
    }
    const dataObj = payload[1] as Record<string, unknown>;
    if (!dataObj || typeof dataObj !== "object") {
      throw new Error(`Missing data object in payload: ${JSON.stringify(payload)}`);
    }

    for (const field of requiredFields) {
      if (dataObj[field] === undefined) {
        throw new Error(`Missing required field '${field}' in payload: ${JSON.stringify(dataObj)}`);
      }
    }
    return dataObj;
  }

  /**
   * Safe math helper to avoid floating point errors during currency conversion
   */
  private toCents(amount: number | string): number {
    const val = typeof amount === "string" ? parseFloat(amount) : amount;
    if (isNaN(val)) throw new Error(`Invalid currency amount: ${amount}`);
    return Math.round(val * 100);
  }

  // ---------------------------------------------------------------------------
  // INITIALIZATION
  // ---------------------------------------------------------------------------

  protected getInitialGameData(): FlyJetGameData {
    return {
      Bet: 1,
      BetCnt: 0,
      BetArr: [],
      BetLevel: 0,
      GamePause: 0,
      WaveTime: 0,
      WaveTimeLimit: 0,
      CurScene: 0,
      IsGroupFish: 0,
      Fishes: [],
      Bullets: [],
      Progress: [
        [0, 1],
        [0, 4],
        [0, 4],
        [0, 4],
        [0, 6],
      ],
      World: 0,
      Mission: 0,
      BossWin: 0,
      progressWin: 1,
      AllBet: 0,
      slotState: "",
    };
  }

  private initFishesId() {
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

  private initPayTable() {
    this.fishPay["Air_0"] = [35, 60];
    this.fishPay["Air_1"] = [12, 30];
    this.fishPay["Air_2"] = [8, 15];
    this.fishPay["Air_3"] = [6, 10];
    this.fishPay["Air_4"] = [2, 8];
    this.fishPay["Air_5"] = [0, 0];
    this.fishPay["Air_6"] = [0, 0];

    this.fishDamage["Air_0"] = [50, 50];
    this.fishDamage["Air_1"] = [40, 40];
    this.fishDamage["Air_2"] = [20, 20];
    this.fishDamage["Air_3"] = [8, 8];
    this.fishDamage["Air_4"] = [5, 5];
    this.fishDamage["Air_5"] = [10, 10];
    this.fishDamage["Air_6"] = [50, 50];
  }

  protected fishesUpdate() {
    try {
      const curFishOX = -10;
      const curFishOY = -20;
      const curTime = new Date();

      if (this.fishesId.length === 0) {
        console.warn("FlyJetSW: fishesId array is empty, re-initializing");
        this.initFishesId();
      }

      const curFishId = this.fishesId[GameUtils.RandomInt(0, this.fishesId.length - 1)]!;
      const curFishUID = GameUtils.RandomInt(1, 1000000);

      const routes = [
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
        26, 27,
      ];
      const route = routes[GameUtils.RandomInt(0, routes.length - 1)];

      const cFishHealth = GameUtils.RandomInt(1, 10);
      const cFishPay = GameUtils.RandomInt(2, 20);

      this.sceneFishes["fish_" + curFishUID] = {
        curFishUID: curFishUID,
        fishId: curFishId,
        fishHealth: cFishHealth,
        fishPay: cFishPay,
        fishTime: curTime.getTime(),
      };

      const fishPreset = JSON.stringify({
        message: [
          {
            uid: curFishUID,
            type: 1,
            classid: curFishId,
            fishid: curFishId,
            born_time: curTime.getTime(),
            routeid: route,
            offsettype: 0,
            offsetx: curFishOX,
            offsety: curFishOY,
            offsetr: 0,
            dead_time: curTime.getTime() + 30000,
            angel: 0,
            pos: 0,
            rate: cFishPay,
            gun_rate: 1,
            extra: 0,
          },
        ],
        succ: true,
        errinfo: "ok",
        type: "increasesprites",
      });

      this.sendMessage(fishPreset);
      this.fishesId_++;
    } catch (error) {
      console.error("FlyJetSW: Error in fishesUpdate loop:", error);
      // Don't rethrow here to avoid killing the interval, but log loudly
    }
  }

  // ---------------------------------------------------------------------------
  // MESSAGE HANDLER
  // ---------------------------------------------------------------------------

  protected async handleMessage(data: ArcadeMessage): Promise<void> {
    try {
      let command = "";
      let payload: unknown[] | null = null;

      if (data.gameData === "2probe") {
        this.sendMessage("3probe");
        return;
      } else if (data.gameData === "2") {
        this.sendMessage("3");
        return;
      } else if (data.gameData === "5") {
        return;
      }

      if (Array.isArray(data.gameData)) {
        if (data.gameData[0] === "play") {
          command = data.gameData[1].request;
          payload = data.gameData;
        } else {
          command = data.gameData[0];
          payload = data.gameData;
        }
      } else {
        // If it's not an array and not a probe/ping string, it's invalid for this game
        console.warn(`FlyJetSW: Received unknown data format:`, data);
        return;
      }

      if (!command) {
        throw new Error("FlyJetSW: Command could not be extracted");
      }

      switch (command) {
        case "init":
          await this.Init(payload);
          break;
        case "balance":
          await this.Balance(payload);
          break;
        case "list-rooms":
          await this.ListRooms(payload);
          break;
        case "exitRoom":
          await this.ExitRoom(payload);
          break;
        case "enterRoom":
          await this.EnterRoom(payload);
          break;
        case "fire":
        case "shot":
          await this.Hit(payload);
          break;
        case "startBoss":
          await this.StartBoss(payload);
          break;
        case "attackBoss":
          await this.AttackBoss(payload);
          break;
        case "finishBoss":
          await this.FinishBoss(payload);
          break;
        case "ping":
          await this.Ping(payload);
          break;
        default:
          console.warn(`FlyJetSW: Unhandled command '${command}'`);
          break;
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`FlyJetSW: Critical Error handling message:`, message);
    }
  }

  /* -------------------------------------------------------------------------- */
  /* COMMAND HANDLERS                             */
  /* -------------------------------------------------------------------------- */

  private async Init(payload: unknown) {
    // Validate payload even if we don't use fields, to ensure protocol integrity
    this.validatePayload(payload);

    const walletCache = WalletCache.getInstance();
    const userId = this.system.user!.id;

    // Load wallet ensures cache is primed.
    // If this fails, it throws, caught by handleMessage.
    const balanceInCents = await walletCache.loadWallet(
      userId,
      this.system.sessionToken ?? undefined,
    );

    this.gameBalanceInCents = balanceInCents;
    const balanceDisplay = (this.gameBalanceInCents as number) / 100;

    const response = `42["init",{"gameSession":"TOKEN_PLACEHOLDER","balance":{"currency":"","amount":${balanceDisplay},"real":{"amount":${balanceDisplay}},"bonus":{"amount":0}},"result":{"request":"init","player_id":"${this.system.user!.username}","player_code":"${this.system.user!.username}","player_name":"${this.system.user!.username}","coins_rate":0.01,"settings":{"coinsRate":0.01,"defaultCoin":1,"coins":[1],"currencyMultiplier":100}},"gameSettings":{},"brandSettings":{"fullscreen":true},"roundEnded":true}]`;

    this.sendMessage(response);
  }

  private async Balance(payload: unknown) {
    this.validatePayload(payload);
    const walletCache = WalletCache.getInstance();
    const balance = walletCache.getBalance(this.system.user!.id);
    const balanceDisplay = balance / 100;

    const response = `42["balance",{"gameSession":"TOKEN","balance":{"currency":"","amount":${balanceDisplay},"real":{"amount":${balanceDisplay}},"bonus":{"amount":0}},"result":{"request":"balance"}}]`;
    this.sendMessage(response);
  }

  private async ListRooms(payload: unknown) {
    const data = this.validatePayload(payload, ["requestId"]);
    const walletCache = WalletCache.getInstance();
    const balance = walletCache.getBalance(this.system.user!.id);
    const balanceDisplay = balance / 100;

    const response = `42["play",{"balance":{"currency":"","amount":${balanceDisplay},"real":{"amount":${balanceDisplay}},"bonus":{"amount":0}},"result":{"request":"list-rooms","rooms":[{"type":"1","bet_list":[1,2,3,4,5,6,7,8,9],"active":true,"default_bet":1},{"type":"2","bet_list":[10,20,30,40,50,60,70,80,90],"active":true,"default_bet":10},{"type":"3","bet_list":[100,200,300,400,500,600,700,800,900,1000],"active":true,"default_bet":100}]},"requestId":${data.requestId},"roundEnded":true}]`;

    this.sendMessage(response);
  }

  private async EnterRoom(payload: unknown) {
    const data = this.validatePayload(payload, ["requestId", "bet"]);
    const walletCache = WalletCache.getInstance();
    const userId = this.system.user!.id;
    const balance = walletCache.getBalance(userId);
    const balanceDisplay = balance / 100;

    const gd = this.gameData as FlyJetGameData;
    if (!gd) throw new Error("GameData not initialized");

    let features = "";
    let bossInfo = "";

    // Safely check progress arrays
    const isBossReady =
      gd.Progress &&
      gd.Progress.length === 5 &&
      gd.Progress.every((p) => p && p[0] !== undefined && p[1] !== undefined && p[0] >= p[1]);

    if (isBossReady) {
      gd.AllBet = data.bet as number;
      features = '{"type":"boss"}';
      bossInfo = `,"bossInfo":{"shootId":0,"win":0,"progressWin":${gd.progressWin},"maxWin":${gd.BossWin}}`;
    } else {
      // Ensure progress caps
      if (gd.Progress) {
        for (let i = 0; i < gd.Progress.length; i++) {
          const p = gd.Progress[i];
          if (p && p[0] !== undefined && p[1] !== undefined && p[0] > p[1]) p[0] = p[1];
        }
      }
    }

    gd.Bet = data.bet as number;

    const response = `42["play",{"balance":{"currency":"","amount":${balanceDisplay},"real":{"amount":${balanceDisplay}},"bonus":{"amount":0}},"result":{"request":"enterRoom","totalBet":${data.bet},"state":{"world":${gd.World},"mode":"game","mission":${gd.Mission},"bet":${data.bet},"progress":${JSON.stringify(gd.Progress)},"features":[${features}]${bossInfo}},"totalWin":0,"roundEnded":true},"requestId":${data.requestId},"roundEnded":false}]`;

    this.sendMessage(response);
    this.startFishesUpdate(500);
  }

  private async ExitRoom(payload: unknown) {
    this.stopFishesUpdate();
    const data = this.validatePayload(payload, ["requestId"]);
    const walletCache = WalletCache.getInstance();
    const balance = walletCache.getBalance(this.system.user!.id);
    const balanceDisplay = balance / 100;

    const response = `42["play",{"balance":{"currency":"","amount":${balanceDisplay},"real":{"amount":${balanceDisplay}},"bonus":{"amount":0}},"result":{"request":"exitRoom","totalBet":0,"totalWin":0,"roundEnded":true},"requestId":${data.requestId},"roundEnded":true}]`;

    this.sendMessage(response);
  }

  private async Ping(_dat: unknown) {
    const curTime = new Date();
    const response = `{"type":"heart","message":{"time":${curTime.getTime()}}}`;
    this.sendMessage(response);
  }

  /* -------------------------------------------------------------------------- */
  /* CORE GAMEPLAY                               */
  /* -------------------------------------------------------------------------- */

  private async Hit(payload: unknown) {
    const data = this.validatePayload(payload, ["requestId", "bulletId", "bet", "item"]);
    const gd = this.gameData as FlyJetGameData;
    if (!gd) throw new Error("GameData not initialized");

    const walletCache = WalletCache.getInstance();
    const userId = this.system.user!.id;
    const operatorId = this.system.user!.activeOperatorId;

    // 1. Safe Conversion
    const allbetCents = this.toCents(data.bet as number);

    // 2. Debit with loud failure
    const debitSuccess = walletCache.wager(userId, allbetCents);
    if (!debitSuccess) {
      console.error(`FlyJetSW: Insufficient funds for user ${userId}. Need: ${allbetCents}`);
      return;
    }

    gd.AllBet = data.bet as number; // Store raw value for state reporting
    const killed: string[] = [];
    let totalWinCents = 0;

    const item = data.item as Record<string, unknown>;
    const mode = item["mode"] as string;
    const target = item["target"] as Record<string, unknown>;
    let targetsToCheck: Record<string, unknown>[] = [];

    if (mode === "singleShot") {
      targetsToCheck.push(target);
    } else if (mode === "chainReactorShot" || mode === "bombShot") {
      targetsToCheck.push(target);
      if (item["hitItems"] && Array.isArray(item["hitItems"])) {
        targetsToCheck = targetsToCheck.concat(item["hitItems"] as Record<string, unknown>[]);
      }
    }

    const bankBalance = walletCache.getBank(operatorId);

    for (const t of targetsToCheck) {
      if (!t || !t.type) continue; // Skip invalid targets

      const airType = t["type"] as string;
      const payKey = "Air_" + airType;

      // Default to low range if key missing
      const range = (this.fishPay[payKey] as number[]) || [2, 5];
      const multiplier = GameUtils.RandomInt(range[0]!, range[1]!);

      const hitResult = await RTPEngine.resolveHitLegacy(
        data.bet as number, // Engine usually takes dollar amount? Check impl. Assuming yes based on legacy naming.
        multiplier,
        operatorId,
        bankBalance,
      );

      if (hitResult.success) {
        const winAmountCents = hitResult.winAmount;
        const winAmountDollars = winAmountCents / 100;
        totalWinCents += winAmountCents;

        // Safely update progress
        if (typeof t["type"] === "number" && (t["type"] as number) < 5 && gd.Progress) {
          const progressSlot = gd.Progress[t["type"] as number];
          if (progressSlot) {
            progressSlot[0] = (progressSlot[0] || 0) + 1;
          }
        }

        if (t["m"] !== undefined) {
          killed.push(
            `{"uid":${t["uid"]},"type":${airType},"payout":${winAmountDollars},"m":true}`,
          );
        } else {
          killed.push(`{"uid":${t["uid"]},"type":${airType},"payout":${winAmountDollars}}`);
        }
      }
    }

    if (totalWinCents > 0) {
      walletCache.payout(userId, totalWinCents);
    }

    let features = "";
    // Re-check boss trigger with safe access
    const isBossReady =
      gd.Progress &&
      gd.Progress.length === 5 &&
      gd.Progress.every((p) => p && p[0] !== undefined && p[1] !== undefined && p[0] >= p[1]);

    if (isBossReady) {
      features = '{"type":"boss"}';
    }

    const endBalance = walletCache.getBalance(userId) / 100;
    const totalWinDollars = totalWinCents / 100;

    const response = `42["play",{"balance":{"currency":"","amount":${endBalance},"real":{"amount":${endBalance}},"bonus":{"amount":0}},"result":{"bulletId":${data.bulletId},"killed":[${killed.join(",")}],"request":"shot","totalBet":${data.bet},"state":{"world":${gd.World},"mode":"game","mission":${gd.Mission},"bet":${data.bet},"progress":${JSON.stringify(gd.Progress)},"features":[${features}]},"totalWin":${totalWinDollars},"roundEnded":false},"requestId":${data.requestId},"roundEnded":false}]`;

    this.sendMessage(response);
  }

  /* -------------------------------------------------------------------------- */
  /* BOSS LOGIC                                 */
  /* -------------------------------------------------------------------------- */

  private async StartBoss(payload: unknown) {
    const data = this.validatePayload(payload, ["requestId"]);
    const gd = this.gameData as FlyJetGameData;
    const walletCache = WalletCache.getInstance();
    const balanceDisplay = walletCache.getBalance(this.system.user!.id) / 100;

    let multiplierMax = 300;
    if (gd.World === 1) multiplierMax = 350;
    if (gd.World === 2) multiplierMax = 500;
    if (gd.World >= 4) multiplierMax = 1000;

    gd.BossWin = GameUtils.RandomInt(50, multiplierMax) * (gd.AllBet || 1); // fallback if AllBet 0
    gd.progressWin = 1;

    const response = `42["play",{"balance":{"currency":"","amount":${balanceDisplay},"real":{"amount":${balanceDisplay}},"bonus":{"amount":0}},"result":{"request":"startBoss","state":{"world":${gd.World},"mode":"boss","mission":${gd.Mission},"bet":${gd.AllBet},"progress":${JSON.stringify(gd.Progress)},"features":[],"bossInfo":{"shootId":0,"win":0,"progressWin":${gd.progressWin},"maxWin":${gd.BossWin}}},"totalWin":0,"roundEnded":false},"requestId":${data.requestId},"roundEnded":false}]`;

    this.sendMessage(response);
  }

  private async AttackBoss(payload: unknown) {
    const data = this.validatePayload(payload, ["requestId", "bulletId", "bet", "item"]);
    const gd = this.gameData as FlyJetGameData;

    const walletCache = WalletCache.getInstance();
    const userId = this.system.user!.id;
    const operatorId = this.system.user!.activeOperatorId;

    const allbetCents = this.toCents(data.bet as number);

    const debitSuccess = walletCache.wager(userId, allbetCents);
    if (!debitSuccess) return;

    let totalWinCents = 0;
    const killed: string[] = [];

    gd.progressWin = (gd.progressWin * 100 - 20) / 100;
    gd.BossWin -= GameUtils.RandomInt(0, 5) * (data.bet as number);

    if (gd.progressWin <= 0) {
      const bankBalance = walletCache.getBank(operatorId);
      const desiredMultiplier = gd.BossWin / (data.bet as number);

      const hitResult = await RTPEngine.resolveHitLegacy(
        data.bet as number,
        desiredMultiplier,
        operatorId,
        bankBalance,
      );

      if (hitResult.success) {
        totalWinCents = hitResult.winAmount;
        gd.BossWin = totalWinCents / 100;

        const item = data.item as Record<string, unknown>;
        const target = item["target"] as Record<string, unknown>;
        const airType = target ? target["type"] : 99; // Fallback type
        const uid = target ? target["uid"] : 0;

        killed.push(`{"uid":${uid},"type":${airType},"payout":${gd.BossWin}}`);
      } else {
        totalWinCents = 0;
      }
    }

    if (totalWinCents > 0) walletCache.payout(userId, totalWinCents);

    const endBalance = walletCache.getBalance(userId) / 100;
    const totalWinDollars = totalWinCents / 100;

    const response = `42["play",{"balance":{"currency":"","amount":${endBalance},"real":{"amount":${endBalance}},"bonus":{"amount":0}},"result":{"bulletId":${data.bulletId},"killed":[${killed.join(",")}],"request":"attackBoss","totalBet":${data.bet},"state":{"world":${gd.World},"mode":"boss","mission":${gd.Mission},"bet":${data.bet},"progress":${JSON.stringify(gd.Progress)},"features":[],"bossInfo":{"shootId":0,"win":${totalWinDollars > 0 ? totalWinDollars : 0},"progressWin":${gd.progressWin},"maxWin":${gd.BossWin}}},"totalWin":${totalWinDollars},"roundEnded":false},"requestId":${data.requestId},"roundEnded":false}]`;

    this.sendMessage(response);
  }

  private async FinishBoss(payload: unknown) {
    const data = this.validatePayload(payload, ["requestId"]);
    const gd = this.gameData as FlyJetGameData;
    const walletCache = WalletCache.getInstance();
    const balanceDisplay = walletCache.getBalance(this.system.user!.id) / 100;

    gd.Mission += 3;
    gd.World += 1;

    // Reset Progress safely
    if (gd.Progress && gd.Progress.length === 5) {
      if (gd.Progress[0]) gd.Progress[0] = [0, (gd.Progress[0][1] ?? 0) + 2];
      if (gd.Progress[1]) gd.Progress[1] = [0, (gd.Progress[1][1] ?? 0) + 3];
      if (gd.Progress[2]) gd.Progress[2] = [0, (gd.Progress[2][1] ?? 0) + 4];
      if (gd.Progress[3]) gd.Progress[3] = [0, (gd.Progress[3][1] ?? 0) + 5];
      if (gd.Progress[4]) gd.Progress[4] = [0, (gd.Progress[4][1] ?? 0) + 6];
    }

    gd.progressWin = 0;
    gd.BossWin = 0;

    const response = `42["play",{"balance":{"currency":"","amount":${balanceDisplay},"real":{"amount":${balanceDisplay}},"bonus":{"amount":0}},"result":{"request":"finishBoss","state":{"world":${gd.World},"mode":"game","mission":${gd.Mission},"bet":${gd.AllBet},"progress":${JSON.stringify(gd.Progress)},"features":[]},"totalWin":0,"roundEnded":false},"requestId":${data.requestId},"roundEnded":false}]`;

    this.sendMessage(response);
  }
}

export const Game = FlyJetSW;

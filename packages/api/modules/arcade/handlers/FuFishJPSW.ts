import type { EventEmitter } from "events";
import type { SystemAdapter } from "../services/SystemAdapter";
import { WalletCache } from "../services/WalletCache";
import { GameUtils } from "../utils/GameUtils";
import { type ArcadeMessage, BaseHandler, type GameData } from "./BaseHandler";

// Configuration Constants
const FISH_PAY: Record<string, number[]> = {
  Fish_1: [2, 2],
  Fish_2: [2, 2],
  Fish_3: [3, 3],
  Fish_4: [4, 4],
  Fish_5: [5, 5],
  Fish_6: [6, 6],
  Fish_7: [7, 7],
  Fish_8: [20, 20],
  Fish_9: [8, 8],
  Fish_10: [30, 30],
  Fish_11: [10, 10],
  Fish_12: [12, 12],
  Fish_13: [15, 15],
  Fish_14: [18, 18],
  Fish_15: [25, 25],
  Fish_16: [40, 40],
  Fish_17: [50, 50],
  Fish_18: [80, 80],
  Fish_21: [5, 5],
  Fish_103: [0, 0],
  Fish_1901: [50, 50],
  Fish_1902: [80, 80],
  Fish_1903: [100, 100],
  Fish_1904: [150, 150],
  Fish_1905: [200, 200],
  Fish_1906: [300, 300],
  Fish_1907: [500, 500],
  Fish_2001: [200, 200],
  Fish_2002: [250, 250],
  Fish_2003: [300, 300],
  Fish_2004: [350, 350],
  Fish_2005: [500, 500],
  Fish_2006: [888, 888],
  Fish_0: [0, 0],
};

const FISH_DAMAGE: Record<string, number[]> = {
  Fish_0: [0, 0],
  Fish_1: [6, 6],
  Fish_2: [6, 6],
  Fish_3: [10, 10],
  Fish_4: [10, 10],
  Fish_5: [10, 10],
  Fish_6: [16, 16],
  Fish_7: [16, 16],
  Fish_8: [30, 30],
  Fish_9: [20, 20],
  Fish_10: [60, 60],
  Fish_11: [30, 30],
  Fish_12: [30, 30],
  Fish_13: [30, 30],
  Fish_14: [50, 50],
  Fish_15: [60, 60],
  Fish_16: [100, 100],
  Fish_17: [100, 100],
  Fish_18: [100, 100],
  Fish_1901: [100, 100],
  Fish_1902: [200, 200],
  Fish_1903: [100, 100],
  Fish_1904: [140, 140],
  Fish_1905: [140, 140],
  Fish_1906: [140, 140],
  Fish_1907: [200, 200],
  Fish_2001: [200, 200],
  Fish_2002: [200, 200],
  Fish_2003: [200, 200],
  Fish_2004: [300, 300],
  Fish_2005: [300, 300],
  Fish_2006: [200, 200],
  Fish_21: [6, 6],
  Fish_103: [10000, 10000],
};

interface FuFishSettings {
  bets: string[];
  limits: {
    time1: number;
    time2: number;
  };
}

interface SocketMessage extends ArcadeMessage {
  gameData?: unknown;
}

export class FishGame extends BaseHandler {
  private fishesId: number[];
  private fishesIdIndex: number = 0;
  private gameSettingsObj: FuFishSettings | null = null;

  constructor(emitter: EventEmitter, system: SystemAdapter) {
    super(emitter, system);

    const rawIds = [
      ...Array(35).fill(1),
      ...Array(25).fill(2),
      ...Array(20).fill(3),
      ...Array(20).fill(4),
      ...Array(20).fill(5),
      ...Array(20).fill(6),
      ...Array(20).fill(7),
      ...Array(20).fill(8),
      ...Array(18).fill(9),
      ...Array(18).fill(10),
      ...Array(10).fill(11),
      ...Array(12).fill(12),
      ...Array(12).fill(13),
      ...Array(8).fill(14),
      ...Array(8).fill(15),
      ...Array(5).fill(16),
      ...Array(12).fill(17),
      ...Array(8).fill(18),
      ...Array(10).fill(19),
      ...Array(4).fill(21),
      ...Array(2).fill(22),
      23,
      24,
      24,
      25,
      26,
    ];

    this.fishesId = GameUtils.ShuffleArray(rawIds);
  }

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

  public override async IncomingDataHandler(data: SocketMessage) {
    // START TIMER: Mark entry time for performance metrics
    data._startTime = performance.now();

    // Check command type to see if we should prioritize
    let command = "";
    const gData = data.gameData as unknown[];
    if (Array.isArray(gData) && gData[0] === "play") {
      command = (gData[1] as Record<string, string>)?.request || "";
    } else if (data.gameData === "2" || data.gameData === "2probe") {
      // Fast path for heartbeats
      this.msgHandlerStack.push(data);
      this.processQueue();
      return;
    } else if (Array.isArray(gData) && gData[0]) {
      command = (gData[0] as string) || "";
    }

    if (command === "fire" || command === "shot") {
      this.msgHandlerStack.push(data);
      this.processQueue();
    } else {
      super.IncomingDataHandler(data);
    }
  }

  protected fishesUpdate(): void {
    const curFishOX = -10;
    const curFishOY = -20;
    if (this.fishesId.length === 0) return;

    const curFishId = this.fishesId[GameUtils.RandomInt(0, this.fishesId.length - 1)]!;
    const curFishUID = GameUtils.RandomInt(1, 1000000);
    const curTime = Date.now();

    const routes = Array.from({ length: 27 }, (_, i) => i + 1);
    const route = routes[GameUtils.RandomInt(0, routes.length - 1)];

    const fKey = `Fish_${curFishId}`;
    const dmgRange = FISH_DAMAGE[fKey] ?? [0, 0];
    const payRange = FISH_PAY[fKey] ?? [0, 0];

    const cFishHealth = GameUtils.RandomInt(dmgRange[0] ?? 0, dmgRange[1] ?? 0);
    const cFishPay = GameUtils.RandomInt(payRange[0] ?? 0, payRange[1] ?? 0);

    const fishesRecord = this.gameData.Fishes as Record<string, unknown>;
    fishesRecord[`fish_${curFishUID}`] = {
      curFishUID,
      fishId: curFishId,
      fishHealth: cFishHealth,
      fishPay: cFishPay,
      fishTime: curTime,
    };

    // Construct Fish Update Message (Legacy String JSON)
    const fishPreset = {
      message: [
        {
          uid: curFishUID,
          type: 1,
          classid: curFishId,
          fishid: curFishId,
          born_time: curTime,
          routeid: route,
          offsettype: 0,
          offsetx: curFishOX,
          offsety: curFishOY,
          offsetr: 0,
          dead_time: curTime + 30000,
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
    };

    // Note: Fish update uses a raw object, not the 42 header usually,
    // unless this specific game wraps everything in 42.
    // Based on original code: `this.sendMessage(fishPreset)` where fishPreset was a string.
    // If it was a JSON string, we send it directly.
    this.sendMessage(JSON.stringify(fishPreset));
    this.fishesIdIndex++;
  }

  protected async handleMessage(data: SocketMessage): Promise<void> {
    if (data.gameData === "2probe") {
      this.sendMessage("3probe");
      return;
    } else if (data.gameData === "2") {
      this.sendMessage("3");
      return;
    }

    let command = "";
    const payload = data.gameData;

    const gData = data.gameData as unknown[];
    if (Array.isArray(gData) && gData[0] === "play") {
      command = (gData[1] as Record<string, string>)?.request || "";
    } else if (Array.isArray(gData) && gData[0]) {
      command = (gData[0] as string) || "";
    }

    switch (command) {
      case "init":
        await this.processInit(payload);
        break;
      case "balance":
        await this.processBalance(payload);
        break;
      case "list-rooms":
        await this.processListRooms(payload);
        break;
      case "room-exit":
        await this.processExitRoom(payload);
        break;
      case "room-enter":
        await this.processEnterRoom(payload);
        break;
      case "fire":
      case "shot":
        await this.processHit(payload, command);
        break;
      case "startBonus":
        await this.processStartBonus(payload);
        break;
      case "jp-ticker":
        await this.processJPTicker(payload);
        break;
      default:
        break;
    }
  }

  // Optimized Helper for Socket.IO "42" protocol
  private sendSocketMessage(data: unknown[]) {
    const jsonStr = JSON.stringify(data);
    this.sendMessage("42" + jsonStr);
  }

  private async processInit(_dat: unknown) {
    const balanceInCents = (await this.getBalance()) * 100;
    const userName = this.system.user?.username || "Guest";

    this.sendSocketMessage([
      "init",
      {
        gameSession: "eyJhbGciOiJIUzUxMiIsInR5cCI6IkpXVCJ9...",
        balance: {
          currency: "",
          amount: balanceInCents,
          real: { amount: balanceInCents },
          bonus: { amount: 0 },
        },
        result: {
          request: "init",
          player_id: userName,
          player_code: userName,
          player_name: userName,
          coins_rate: 0.01,
          settings: {
            coinsRate: 0.01,
            defaultCoin: 1,
            coins: [1],
            currencyMultiplier: 100,
          },
        },
        gameSettings: {},
        brandSettings: { fullscreen: true },
        roundEnded: true,
      },
    ]);
  }

  private async processStartBonus(_dat: unknown) {
    const balanceInCents = (await this.getBalance()) * 100;
    this.sendSocketMessage([
      "balance",
      {
        gameSession: "...",
        balance: {
          currency: "",
          amount: balanceInCents,
          real: { amount: balanceInCents },
          bonus: { amount: 0 },
        },
        result: { request: "balance" },
      },
    ]);
  }

  private async processJPTicker(_dat: unknown) {
    const balanceInCents = (await this.getBalance()) * 100;
    const jpgs = await (
      this.system as SystemAdapter & {
        GetJackpots: () => Promise<{ balance: number }[]>;
      }
    ).GetJackpots();

    // Safety check for jpgs
    const big = (jpgs?.[0]?.balance || 0) * 100;
    const small = (jpgs?.[1]?.balance || 0) * 100;
    const medium = (jpgs?.[2]?.balance || 0) * 100;

    this.sendSocketMessage([
      "jp-ticker",
      {
        balance: {
          currency: "",
          amount: balanceInCents,
          real: { amount: balanceInCents },
          bonus: { amount: 0 },
        },
        tickers: [
          {
            jackpotId: "0",
            pools: {
              big: { amount: big },
              small: { amount: small },
              medium: { amount: medium },
            },
          },
        ],
        result: { request: "jp-ticker" },
        roundEnded: false,
      },
    ]);
  }

  private async processBalance(_dat: unknown) {
    const balanceInCents = (await this.getBalance()) * 100;
    this.sendSocketMessage([
      "balance",
      {
        gameSession: "...",
        balance: {
          currency: "",
          amount: balanceInCents,
          real: { amount: balanceInCents },
          bonus: { amount: 0 },
        },
        result: { request: "balance" },
      },
    ]);
  }

  private async processListRooms(dat: unknown) {
    const balanceInCents = await this.getBalance();
    const gData = dat as unknown[];
    const requestId = (gData[1] as Record<string, unknown>)?.requestId;
    this.sendSocketMessage([
      "play",
      {
        balance: {
          currency: "",
          amount: balanceInCents,
          real: { amount: balanceInCents },
          bonus: { amount: 0 },
        },
        result: {
          request: "list-rooms",
          rooms: [
            {
              type: "1",
              bet_list: [1, 2, 3, 4, 5, 6, 7, 8, 9],
              active: true,
              default_bet: 1,
            },
            {
              type: "2",
              bet_list: [10, 20, 30, 40, 50, 60, 70, 80, 90],
              active: true,
              default_bet: 10,
            },
            {
              type: "3",
              bet_list: [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000],
              active: true,
              default_bet: 100,
            },
          ],
        },
        requestId: requestId,
        roundEnded: true,
      },
    ]);
  }

  private async processExitRoom(dat: unknown) {
    const curTime = Date.now();
    const balanceInCents = await this.getBalance();
    const gData = dat as unknown[];
    const requestId = (gData[1] as Record<string, unknown>)?.requestId;

    this.sendSocketMessage([
      "play",
      {
        balance: {
          currency: "",
          amount: balanceInCents,
          real: { amount: balanceInCents },
          bonus: { amount: 0 },
        },
        result: { request: "room-exit", timestamp: curTime, roundEnded: true },
        requestId: requestId,
        roundEnded: true,
      },
    ]);

    this.stopFishesUpdate();
  }

  private async processEnterRoom(dat: unknown) {
    // Mock settings if system adapter doesn't have them yet
    const sys = this.system as SystemAdapter & {
      GetSettings: () => Promise<{ bet: string; time1: number; time2: number }>;
    };
    const gameSettings = sys.GetSettings
      ? await sys.GetSettings()
      : { bet: "1,2,5", time1: 10, time2: 20 };

    this.gameSettingsObj = {
      bets: gameSettings.bet.split(","),
      limits: {
        time1: gameSettings.time1 * 60,
        time2: gameSettings.time2 * 60,
      },
    };

    const balanceInCents = await this.getBalance();
    const curTime = Date.now();
    const gData = dat as unknown[];
    const requestId = (gData[1] as Record<string, unknown>)?.requestId;
    const roomType = (gData[1] as Record<string, unknown>)?.type;

    this.sendSocketMessage([
      "play",
      {
        balance: {
          currency: "",
          amount: balanceInCents,
          real: { amount: balanceInCents },
          bonus: { amount: 0 },
        },
        result: {
          request: "room-enter",
          type: roomType,
          room_id: `ID-${roomType}`,
          timestamp: curTime,
          roundEnded: false,
        },
        requestId: requestId,
        roundEnded: false,
      },
    ]);

    this.startFishesUpdate(1000);
  }

  private async processHit(dat: unknown, command: string) {
    const curTime = Date.now();
    const gData = dat as unknown[];
    // Instruction says NO 'any'. I'll cast to Record<string, unknown>.
    const payload = gData[1] as Record<string, unknown>;
    const requestId = payload.requestId;
    const bulletId = payload.bullet_id;
    const is_bomb = payload.is_bomb;
    const bomb_id = payload.bomb_id;
    const betAmount = parseFloat(payload.bet_amount as string) / 100;

    // --- NEW ARCHITECTURE: WalletCache & Bank Check ---
    const walletCache = WalletCache.getInstance();
    const userId = this.system.user!.id;
    const operatorId = this.system.user?.activeOperatorId || "";

    // 1. Validate Balance
    if (betAmount < 0.0001 || !Number.isFinite(betAmount)) {
      this.emitter.emit("Error", "Invalid bet");
      return;
    }

    // 2. Atomic Wager
    if (!walletCache.wager(userId, betAmount)) {
      return;
    }

    // Optional: Jackpot contribution
    const sys = this.system as SystemAdapter & {
      UpdateJackpots: (bet: number) => Promise<void>;
    };
    if (sys.UpdateJackpots) await sys.UpdateJackpots(betAmount);

    const items = (is_bomb !== true ? payload.hit_items : []) as unknown[];
    const items_ = (is_bomb === true ? payload.hit_items : []) as unknown[];

    // Ensure constants logic from original file
    FISH_PAY["Fish_2006"] = [888, 888];
    FISH_DAMAGE["Fish_0"] = [0, 0];

    const kills: string[] = [];
    let totalWin = 0;

    // Helper to process hits
    const calculateHits = (itemList: unknown[], checkBombId: boolean) => {
      // Fetch operator bank for solvency check
      const bank = walletCache.getBank(operatorId);

      let allDamages = 0;
      for (const curItem of itemList) {
        const curItemArray = curItem as [number, number];
        const fishType = curItemArray[0];
        const fishId = curItemArray[1];

        const fishDamageKey = `Fish_${fishType}`;
        const fishPayKey = `Fish_${fishType}`;

        const fishDamageConfig = FISH_DAMAGE[fishDamageKey] ?? [10000, 10000];
        const fishPayConfig = FISH_PAY[fishPayKey] ?? [0, 0];

        // Damage RNG
        let damage = GameUtils.RandomInt(
          checkBombId ? (fishDamageConfig[0] ?? 1) : 1,
          fishDamageConfig[1] ?? 1,
        );

        // Pay RNG
        const paySource = fishPayConfig; // Config constant, no shuffle needed usually, but logic copied:
        const payShuffled = GameUtils.ShuffleArray([...paySource]);
        let win = (payShuffled[0] ?? 0) * betAmount;

        if (checkBombId) {
          if (damage === 1 && fishId === bomb_id) allDamages = 1;
          damage = allDamages;
        }

        // BANK SOLVENCY CHECK
        // Only kill if the operator bank can afford the total accumulated win
        if (totalWin + win <= bank && damage === 1) {
          kills.push(`${fishId}`);
          totalWin += win;
        } else {
          // If bank can't afford, forced miss
          win = 0;
        }
      }
    };

    calculateHits(items, false);
    calculateHits(items_, true);

    const endBalance = GameUtils.FixNumber(walletCache.getBalance(userId) + totalWin);

    if (command === "fire") {
      this.sendSocketMessage([
        "play",
        {
          balance: {
            currency: "",
            amount: Math.round(endBalance * 100),
            real: { amount: Math.round(endBalance * 100) },
            bonus: { amount: 0 },
          },
          result: {
            request: "fire",
            requestId: requestId,
            bullet_id: bulletId,
            bet_amount: betAmount,
            coins_amount: GameUtils.FixNumber(totalWin),
            is_bomb: is_bomb,
            rewards: kills, // Send array of strings/numbers directly
            timestamp: curTime,
            is_season: false,
            coins_rate: 0.01,
          },
          requestId: requestId,
          roundEnded: false,
        },
      ]);
    }

    if (totalWin > 0) {
      walletCache.payout(userId, totalWin);
    }

    // Optional logging hook
    const sysLog = this.system as SystemAdapter & {
      SaveLogReport: (log: unknown) => Promise<void>;
    };
    if (sysLog.SaveLogReport) {
      sysLog.SaveLogReport({
        balance: endBalance,
        bet: betAmount,
        win: totalWin,
      });
    }
  }
}

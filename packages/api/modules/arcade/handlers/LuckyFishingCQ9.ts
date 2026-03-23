import type { EventEmitter } from "events";
import * as fs from "fs";
import { RTPEngine } from "../services/RTPEngine";
import type { SystemAdapter } from "../services/SystemAdapter";
import { WalletCache } from "../services/WalletCache";
import { GameUtils } from "../utils/GameUtils";
import { MemoryStream, ProtocolBuilder } from "../utils/PacketUtils";
import { type ArcadeMessage, BaseHandler, type FishData, type GameData } from "./BaseHandler";

interface CQ9LuckyFishRoutes {
  setting: {
    group: Array<{
      element: Array<{
        _type_id: number;
        _awake: number;
      }>;
    }>;
  };
}

export class LuckyFishingCQ9 extends BaseHandler {
  private fishRoutes: CQ9LuckyFishRoutes;
  private fishPay: Record<string, number[]> = {};
  private fishDamage: Record<string, number[]> = {};
  private fishesId: number[] = [];
  private fishesId_: number = 0;
  private sceneBullets: Record<string, number> = {};
  private sceneFishes: Record<string, FishData> = {};

  constructor(emitter: EventEmitter, system: SystemAdapter) {
    super(emitter, system);

    // Load fish routes
    try {
      const routesData = fs.readFileSync(
        "./arcade_server/games/LuckyFishingCQ9/fishRoutes_0.json",
        "utf8",
      );
      this.fishRoutes = JSON.parse(routesData) as CQ9LuckyFishRoutes;
    } catch (e) {
      console.error("Failed to load fishRoutes:", e);
      this.fishRoutes = { setting: { group: [{ element: [] }] } }; // Fallback
    }

    this.initPayTable();
    this.initFishesId();
  }

  protected getInitialGameData(): GameData {
    return {
      Bet: 0.01,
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
      CurrentBetMeter: 0,
      CurrentBet: 0,
      Bets: [],
    };
  }

  private initPayTable() {
    // Copied from JS
    this.fishPay["Fish_1"] = [2, 2];
    this.fishPay["Fish_2"] = [2, 2];
    this.fishPay["Fish_3"] = [3, 3];
    this.fishPay["Fish_4"] = [4, 4];
    this.fishPay["Fish_5"] = [5, 5];
    this.fishPay["Fish_6"] = [6, 6];
    this.fishPay["Fish_7"] = [7, 7];
    this.fishPay["Fish_8"] = [8, 8];
    this.fishPay["Fish_9"] = [9, 9];
    this.fishPay["Fish_10"] = [10, 10];
    this.fishPay["Fish_11"] = [12, 12];
    this.fishPay["Fish_12"] = [15, 15];
    this.fishPay["Fish_13"] = [18, 18];
    this.fishPay["Fish_14"] = [20, 20];
    this.fishPay["Fish_15"] = [25, 25];
    this.fishPay["Fish_16"] = [30, 30];
    this.fishPay["Fish_17"] = [40, 40];
    this.fishPay["Fish_18"] = [50, 50];
    this.fishPay["Fish_19"] = [60, 60];

    this.fishPay["Fish_31"] = [200, 200];
    this.fishPay["Fish_32"] = [80, 80];
    this.fishPay["Fish_33"] = [180, 180];
    this.fishPay["Fish_34"] = [150, 150];
    this.fishPay["Fish_35"] = [100, 100];
    this.fishPay["Fish_36"] = [120, 120];

    this.fishPay["Fish_61"] = [0, 0]; // silver dragon
    this.fishPay["Fish_62"] = [0, 0]; // puffer fish bomb
    this.fishPay["Fish_63"] = [0, 0];

    this.fishPay["Fish_71"] = [0, 0]; // fullscreen bomb(kill all )7xfish
    this.fishPay["Fish_72"] = [0, 0]; // fullscreen bomb(kill all ) 8xfish
    this.fishPay["Fish_73"] = [0, 0]; // fullscreen bomb(kill all )turtl 10x
    this.fishPay["Fish_74"] = [0, 0]; // fullscreen bomb(kill all )15xfish
    this.fishPay["Fish_75"] = [0, 0]; // fullscreen bomb(kill all )
    this.fishPay["Fish_76"] = [0, 0]; // fullscreen bomb(kill all ) scat

    this.fishPay["Fish_101"] = [500, 500]; // whale

    // Damage table
    this.fishDamage["Fish_1"] = [1, 2];
    this.fishDamage["Fish_2"] = [1, 2];
    this.fishDamage["Fish_3"] = [1, 3];
    this.fishDamage["Fish_4"] = [1, 4];
    this.fishDamage["Fish_5"] = [2, 5];
    this.fishDamage["Fish_6"] = [2, 6];
    this.fishDamage["Fish_7"] = [2, 7];
    this.fishDamage["Fish_8"] = [2, 8];
    this.fishDamage["Fish_9"] = [2, 9];
    this.fishDamage["Fish_10"] = [2, 10];
    this.fishDamage["Fish_11"] = [2, 12];
    this.fishDamage["Fish_12"] = [2, 15];
    this.fishDamage["Fish_13"] = [3, 18];
    this.fishDamage["Fish_14"] = [3, 20];
    this.fishDamage["Fish_15"] = [3, 25];
    this.fishDamage["Fish_16"] = [4, 30];
    this.fishDamage["Fish_17"] = [4, 40];
    this.fishDamage["Fish_18"] = [5, 50];
    this.fishDamage["Fish_19"] = [5, 60];

    this.fishDamage["Fish_31"] = [10, 80];
    this.fishDamage["Fish_32"] = [10, 100];
    this.fishDamage["Fish_33"] = [10, 120];
    this.fishDamage["Fish_34"] = [10, 150];
    this.fishDamage["Fish_35"] = [10, 180];
    this.fishDamage["Fish_36"] = [10, 200];

    this.fishDamage["Fish_61"] = [20, 500];
    this.fishDamage["Fish_62"] = [20, 600];
    this.fishDamage["Fish_63"] = [20, 700];

    this.fishDamage["Fish_71"] = [10, 200];
    this.fishDamage["Fish_72"] = [10, 200];
    this.fishDamage["Fish_73"] = [10, 200];
    this.fishDamage["Fish_74"] = [10, 200];
    this.fishDamage["Fish_75"] = [10, 200];
    this.fishDamage["Fish_76"] = [10, 200];

    this.fishDamage["Fish_101"] = [20, 500];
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
      18, 18, 18, 19, 19, 19, 19, 19, 19, 19, 19, 19, 19, 20, 20, 20, 21, 21, 21, 25, 27,
    ];
    this.fishesId = GameUtils.ShuffleArray(this.fishesId);
  }

  protected fishesUpdate() {
    const _curFishOX = -10;
    const _curFishOY = -20;
    const curFishUID = GameUtils.RandomInt(1000, 10000);
    const curTime = new Date();

    const elements = this.fishRoutes.setting.group[0]?.element;
    if (!elements || elements.length === 0) return;

    const elementIndex = GameUtils.RandomInt(0, elements.length - 1);
    const cRoute = elements[elementIndex];
    if (!cRoute) return;

    const curFishId = cRoute._type_id;

    const dmgRange = this.fishDamage["Fish_" + curFishId] || [1, 10];
    const cFishHealth = GameUtils.RandomInt(dmgRange[0]!, dmgRange[1]!);

    const payRange = this.fishPay["Fish_" + curFishId] || [2, 2];
    const cFishPay = GameUtils.RandomInt(payRange[0]!, payRange[1]!);

    const fDirectArr = ["leftToRight", "rightToLeft", "upToDown", "downToUp"];
    const fDirect = fDirectArr[GameUtils.RandomInt(0, 3)];
    let routeSet: Record<string, number> = {};

    if (fDirect === "leftToRight") {
      routeSet = {
        startX: -GameUtils.RandomInt(250, 300),
        startY: GameUtils.RandomInt(0, 900),
        midX: GameUtils.RandomInt(300, 500),
        midY: GameUtils.RandomInt(0, 800),
        mid2X: GameUtils.RandomInt(500, 900),
        mid2Y: GameUtils.RandomInt(0, 800),
        endX: 1800,
        endY: GameUtils.RandomInt(0, 900),
      };
    } else if (fDirect === "rightToLeft") {
      routeSet = {
        endX: -GameUtils.RandomInt(650, 700),
        endY: GameUtils.RandomInt(0, 900),
        mid2X: GameUtils.RandomInt(300, 500),
        mid2Y: GameUtils.RandomInt(0, 800),
        midX: GameUtils.RandomInt(500, 900),
        midY: GameUtils.RandomInt(0, 800),
        startX: 1700,
        startY: GameUtils.RandomInt(0, 900),
      };
    } else if (fDirect === "upToDown") {
      routeSet = {
        endX: GameUtils.RandomInt(0, 1300),
        endY: 1300,
        midX: GameUtils.RandomInt(300, 800),
        midY: GameUtils.RandomInt(600, 800),
        mid2X: GameUtils.RandomInt(300, 800),
        mid2Y: GameUtils.RandomInt(600, 800),
        startX: GameUtils.RandomInt(0, 1300),
        startY: -60,
      };
    } else if (fDirect === "downToUp") {
      routeSet = {
        startX: GameUtils.RandomInt(0, 1300),
        startY: 900,
        midX: GameUtils.RandomInt(300, 800),
        midY: GameUtils.RandomInt(600, 800),
        mid2X: GameUtils.RandomInt(300, 800),
        mid2Y: GameUtils.RandomInt(600, 800),
        endX: GameUtils.RandomInt(0, 1300),
        endY: -300,
      };
    }

    this.sceneFishes["fish_" + curFishUID] = {
      curFishUID: curFishUID,
      fishId: curFishId,
      fishHealth: cFishHealth,
      fishPay: cFishPay,
      fishTime: curTime.getTime() + cRoute._awake * 1000,
    };

    const response = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response, 10005); // system command
    ProtocolBuilder.Encode_FromByte(response, 4); // command code
    ProtocolBuilder.Encode_FromInt(response, 121); // group id
    ProtocolBuilder.Encode_FromInt(response, 1); // fish count

    ProtocolBuilder.Encode_FromInt(response, curFishUID); // fish_id
    ProtocolBuilder.Encode_FromInt(response, elementIndex); // elementIndex
    ProtocolBuilder.Encode_FromInt(response, 1); // pathIndex

    ProtocolBuilder.Encode_FromDouble(response, routeSet.startX!); // posX
    ProtocolBuilder.Encode_FromDouble(response, routeSet.startY!); // posY

    ProtocolBuilder.Encode_FromInt(response, cRoute._awake); // awake
    ProtocolBuilder.Encode_FromInt(response, 1); // hp
    ProtocolBuilder.Encode_FromInt(response, 0); // status
    ProtocolBuilder.Encode_FromInt(response, 50); // speed

    this.sendMessage(response.getData());

    this.fishesId_++;

    // Remove fishes
    const removeFishes: number[] = [];
    for (const cf in this.sceneFishes) {
      const fish = this.sceneFishes[cf];
      if (fish && fish.fishTime <= curTime.getTime()) {
        removeFishes.push(fish.curFishUID);
        delete this.sceneFishes[cf];
      }
    }

    if (removeFishes.length > 0) {
      const responseRemove = new MemoryStream();
      ProtocolBuilder.Encode_FromInt(responseRemove, 10005);
      ProtocolBuilder.Encode_FromByte(responseRemove, 5);
      ProtocolBuilder.Encode_FromInt(responseRemove, removeFishes.length);
      for (let i = 0; i < removeFishes.length; i++) {
        ProtocolBuilder.Encode_FromInt(responseRemove, removeFishes[i]!);
      }
      // this.sendMessage(responseRemove.getData()); // Commented out in original JS, keeping it commented?
      // Wait, original JS: //emitter.emit('outcomingMessage',response.getData(),false);
      // It seems it was commented out. I'll leave it commented or uncomment if needed.
      // Actually, if the client doesn't get remove packets, it might leak memory.
      // But if the original had it commented, maybe the client handles it by time?
      // "fishTime" implies the client knows when it expires.
    }
  }

  protected async handleMessage(data: ArcadeMessage): Promise<void> {
    let gameCommand = "";
    if (data.fullRequest) {
      const t = new MemoryStream();
      t.initialBuffer(data.fullRequest);
      const sysCmd = ProtocolBuilder.Decode_ToInt(t);
      const cmdCode = ProtocolBuilder.Decode_ToByte(t);

      if (sysCmd === 0) {
        gameCommand = "login";
      } else if (cmdCode === 7) {
        gameCommand = "fire";
      } else if (cmdCode === 1) {
        gameCommand = "enterroom";
      } else if (cmdCode === 8) {
        gameCommand = "hit";
      } else if (cmdCode === 11) {
        gameCommand = "changerate";
      } else if (cmdCode === 3) {
        gameCommand = "exitroom";
      }
    } else if (data.action) {
      // Fallback for JSON actions if any
      if (data.action === "login") gameCommand = "login";
    }

    switch (gameCommand) {
      case "ping":
        await this.Ping(data);
        break;
      case "login":
        await this.Login(data);
        break;
      case "exitroom":
        await this.ExitRoom(data);
        break;
      case "enterroom":
        await this.EnterRoom(data);
        break;
      case "fire":
        await this.Fire(data);
        break;
      case "hit":
        await this.Hit(data);
        break;
      case "changerate":
        await this.ChangeRate(data);
        break;
      default:
        // Check for ping (255)
        if (data.fullRequest) {
          const t = new MemoryStream();
          t.initialBuffer(data.fullRequest);
          const _sysCmd = ProtocolBuilder.Decode_ToInt(t);
          const cmdCode = ProtocolBuilder.Decode_ToByte(t);
          if (cmdCode === 255) {
            await this.Ping(data);
          }
        }
        break;
    }
  }

  public async Login(_dat: ArcadeMessage) {
    // await this.system.CreateConnection(); // Not needed in BaseHandler

    // Initialize WalletCache
    const walletCache = WalletCache.getInstance();
    const userId = this.system.user!.id;
    const balanceInCents = await walletCache.loadWallet(
      userId,
      this.system.sessionToken || undefined,
    );

    this.gameBalanceInCents = balanceInCents;

    let response = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response, 0);
    ProtocolBuilder.Encode_FromByte(response, 1);
    ProtocolBuilder.Encode_FromByte(response, 1);
    const param =
      '{"Currency":"USD","DealerID":21923,"Save":{"10002":{},"10003":{},"10004":{},"10005":{"grounds":{"2":{"turret":{"energy":{"4":33000000}}},"3":{"turret":{"energy":{"9":76000000}}}},"version":1},"10006":{},"10101":{},"10102":{}},"UserID":39481,"UserName":"GUESTPASS2803"}';
    ProtocolBuilder.Encode_FromString(response, param);
    this.sendMessage(response.getData());

    response = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response, 0);
    ProtocolBuilder.Encode_FromByte(response, 2);
    ProtocolBuilder.Encode_FromByte(response, 1);
    ProtocolBuilder.Encode_FromInt(response, 10005);
    this.sendMessage(response.getData());

    response = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response, 10005);
    ProtocolBuilder.Encode_FromByte(response, 0);
    ProtocolBuilder.Encode_FromInt(response, 3); // room count

    // room 1
    ProtocolBuilder.Encode_FromByte(response, 1);
    ProtocolBuilder.Encode_FromDouble(response, 0.1);
    ProtocolBuilder.Encode_FromDouble(response, 1);
    // room 2
    ProtocolBuilder.Encode_FromByte(response, 2);
    ProtocolBuilder.Encode_FromDouble(response, 1);
    ProtocolBuilder.Encode_FromDouble(response, 10);
    // room 3
    ProtocolBuilder.Encode_FromByte(response, 3);
    ProtocolBuilder.Encode_FromDouble(response, 10);
    ProtocolBuilder.Encode_FromDouble(response, 100);

    this.sendMessage(response.getData());
  }

  public async Ping(_dat: ArcadeMessage) {
    const response1 = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response1, 0);
    ProtocolBuilder.Encode_FromByte(response1, 255);
    ProtocolBuilder.Encode_FromByte(response1, 1);
    ProtocolBuilder.Encode_FromDouble(response1, this.gameBalanceInCents as number);
    this.sendMessage(response1.getData());

    const response2 = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response2, 10005);
    ProtocolBuilder.Encode_FromByte(response2, 255);
    ProtocolBuilder.Encode_FromByte(response2, 0);
    ProtocolBuilder.Encode_FromInt(response2, 39481); // uid
    ProtocolBuilder.Encode_FromInt64(
      response2,
      Math.round((this.gameBalanceInCents as number) * 100),
    );
    this.sendMessage(response2.getData());
  }

  public async ChangeRate(dat: ArcadeMessage) {
    const t = new MemoryStream();
    t.initialBuffer(dat.fullRequest!);
    ProtocolBuilder.Decode_ToInt(t);
    ProtocolBuilder.Decode_ToByte(t);
    const direction = ProtocolBuilder.Decode_ToByte(t);

    let meter = (this.gameData.CurrentBetMeter as number) || 0;
    if (direction === 1) {
      meter++;
    } else {
      meter--;
    }

    const bets = (this.gameData.Bets as number[]) || [];
    if (meter < 0) {
      meter = bets.length - 1;
    }
    if (meter > bets.length - 1) {
      meter = 0;
    }
    this.gameData.CurrentBetMeter = meter;

    this.gameData.CurrentBet = (this.gameData.Bets as number[])[
      this.gameData.CurrentBetMeter as number
    ] as number;

    let CannonState = 0;
    let cs0 = 800000;
    let cs1 = 160000;

    if ((this.gameData.CurrentBetMeter as number) >= 3) {
      CannonState = 1;
      cs0 = 1000000;
      cs1 = 200000;
    }
    if ((this.gameData.CurrentBetMeter as number) >= 6) {
      CannonState = 2;
      cs0 = 1200000;
      cs1 = 200000;
    }

    const response = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response, 10005);
    ProtocolBuilder.Encode_FromByte(response, 11);
    ProtocolBuilder.Encode_FromByte(response, 1);
    ProtocolBuilder.Encode_FromByte(response, CannonState);
    ProtocolBuilder.Encode_FromInt64(response, this.gameData.CurrentBet as number);
    ProtocolBuilder.Encode_FromDouble(response, 90);
    ProtocolBuilder.Encode_FromInt(response, 0);
    ProtocolBuilder.Encode_FromInt(response, cs0);
    ProtocolBuilder.Encode_FromInt(response, cs1);

    this.sendMessage(response.getData());
  }

  public async Fire(dat: ArcadeMessage) {
    const t = new MemoryStream();
    t.initialBuffer(dat.fullRequest!);
    ProtocolBuilder.Decode_ToInt(t);
    ProtocolBuilder.Decode_ToByte(t);
    const _seat_id = ProtocolBuilder.Decode_ToByte(t);
    const _rt = ProtocolBuilder.Decode_ToDouble(t);
    const bid = ProtocolBuilder.Decode_ToInt(t);
    const _tp = ProtocolBuilder.Decode_ToInt(t);
    const bet = ProtocolBuilder.Decode_ToDouble(t);

    this.sceneBullets["bid_" + bid] = bet;
  }

  public async Hit(dat: ArcadeMessage) {
    const t = new MemoryStream();
    t.initialBuffer(dat.fullRequest!);
    ProtocolBuilder.Decode_ToInt(t);
    ProtocolBuilder.Decode_ToByte(t);
    const _seat_id = ProtocolBuilder.Decode_ToByte(t); // Reserved
    const bullet_id = ProtocolBuilder.Decode_ToInt(t);
    const _type = ProtocolBuilder.Decode_ToInt(t); // Reserved
    const t_length = ProtocolBuilder.Decode_ToInt(t);
    const hits: number[] = [];
    for (let n = 0; n < t_length; n++) {
      hits.push(ProtocolBuilder.Decode_ToInt(t));
    }

    let bet = this.sceneBullets["bid_" + bullet_id];
    if (bet === undefined) {
      bet = 0.01;
    }
    delete this.sceneBullets["bid_" + bullet_id];

    // WalletCache & RTPEngine
    const walletCache = WalletCache.getInstance();
    const userId = this.system.user!.id;
    const operatorId = this.system.user!.activeOperatorId;

    // Debit
    if (!walletCache.wager(userId, bet)) {
      return;
    }

    let totalWin = 0;
    const winsArr: {
      fish_id: number;
      kill: number;
      exp_win: number;
      win: number;
      hp: number;
    }[] = [];
    const bombArr = [61, 62, 71, 72, 73, 74, 75, 76];
    const targetFishes = [...hits];

    // Check for bomb
    const cf_ = targetFishes[0];
    let isBomb = false;
    let isBombId = 0;

    if (
      cf_ !== undefined &&
      this.sceneFishes["fish_" + cf_] &&
      this.sceneFishes["fish_" + cf_]!.fishHealth <= 1 &&
      bombArr.indexOf(this.sceneFishes["fish_" + cf_]!.fishId) !== -1
    ) {
      // It's a bomb candidate
      const bombMultiplier = 50;
      const bankBalance = walletCache.getBank(operatorId); // Placeholder

      const hitResult = await RTPEngine.resolveHitLegacy(
        bet,
        bombMultiplier,
        operatorId,
        bankBalance,
      );

      if (hitResult.success) {
        isBomb = true;
        isBombId = this.sceneFishes["fish_" + cf_]!.fishId;

        // Select extra targets
        for (const cf in this.sceneFishes) {
          const fish = this.sceneFishes[cf];
          if (!fish) continue;
          if (isBombId === 61) {
            if (GameUtils.RandomInt(1, 3) === 1) targetFishes.push(fish.curFishUID);
          } else {
            if (fish.fishId === isBombId) targetFishes.push(fish.curFishUID);
          }
        }
      } else {
        // Bomb failed to explode
        this.sceneFishes["fish_" + cf_]!.fishHealth += 2;
      }
    }

    // Process hits
    for (let fi = 0; fi < targetFishes.length; fi++) {
      const cfish = targetFishes[fi];
      if (cfish !== undefined && this.sceneFishes["fish_" + cfish]) {
        const fish = this.sceneFishes["fish_" + cfish]!;
        const fishPay = fish.fishPay;
        const _currentHealth = fish.fishHealth;

        let win = 0;
        let killed = 0;

        if (isBomb && targetFishes.includes(cfish)) {
          // It's part of the explosion
          win = fishPay * bet;
          killed = 1;
        } else {
          // Normal hit
          fish.fishHealth -= 1; // Simple damage

          if (fish.fishHealth <= 0) {
            // Check RTP for this kill
            const bankBalance = walletCache.getBank(operatorId);
            const hitResult = await RTPEngine.resolveHitLegacy(
              bet,
              fishPay,
              operatorId,
              bankBalance,
            );

            if (hitResult.success) {
              win = hitResult.winAmount;
              killed = 1;
            } else {
              fish.fishHealth += 1; // Heal back
            }
          }
        }

        if (killed) {
          totalWin += win;
          winsArr.push({
            fish_id: cfish,
            kill: 1,
            exp_win: 0,
            win: Math.round(win * 100),
            hp: 0,
          });
          delete this.sceneFishes["fish_" + cfish];
        } else {
          winsArr.push({ fish_id: cfish, kill: 0, win: 0, exp_win: 0, hp: 1 });
        }
      }
    }

    if (totalWin > 0) {
      walletCache.payout(userId, totalWin);
    }

    const endBalance = walletCache.getBalance(userId);
    this.gameBalanceInCents = endBalance;

    const response = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response, 10005);
    ProtocolBuilder.Encode_FromByte(response, 8);
    ProtocolBuilder.Encode_FromByte(response, 0);
    ProtocolBuilder.Encode_FromByte(response, 1);
    ProtocolBuilder.Encode_FromInt(response, bullet_id);
    ProtocolBuilder.Encode_FromInt(response, 0);
    ProtocolBuilder.Encode_FromInt(response, 4400);
    ProtocolBuilder.Encode_FromInt64(response, Math.round(this.gameBalanceInCents * 100));
    ProtocolBuilder.Encode_FromInt(response, winsArr.length);

    for (let kf = 0; kf < winsArr.length; kf++) {
      const win = winsArr[kf]!;
      ProtocolBuilder.Encode_FromInt(response, win.fish_id);
      ProtocolBuilder.Encode_FromByte(response, win.kill);
      ProtocolBuilder.Encode_FromInt64(response, win.win);
      ProtocolBuilder.Encode_FromInt64(response, win.exp_win);
      ProtocolBuilder.Encode_FromInt(response, win.hp);
    }

    this.sendMessage(response.getData());
  }

  public async EnterRoom(dat: ArcadeMessage) {
    const t = new MemoryStream();
    t.initialBuffer(dat.fullRequest!);
    ProtocolBuilder.Decode_ToInt(t);
    ProtocolBuilder.Decode_ToByte(t);
    const roomType = ProtocolBuilder.Decode_ToByte(t);

    this.gameData.CurrentBetMeter = 0;
    if (roomType === 1) {
      this.gameData.CurrentBet = 10;
      this.gameData.Bets = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    } else if (roomType === 2) {
      this.gameData.CurrentBet = 100;
      this.gameData.Bets = [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000];
    } else if (roomType === 3) {
      this.gameData.CurrentBet = 1000;
      this.gameData.Bets = [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000];
    }

    const balanceInCents = await this.getBalance();
    this.gameBalanceInCents = balanceInCents;

    // Response 1: User Info
    let response = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response, 10005);
    ProtocolBuilder.Encode_FromByte(response, 253);
    // ProtocolBuilder.Encode_FromInt64(response, sys.userName); // Original used sys.userName?
    // sys.userName is string? Encode_FromInt64 expects number.
    // Original JS: ProtocolBuilder.Encode_FromInt64(response, sys.userName);
    // Maybe sys.userName was a number ID?
    // I'll use 0 or parse it if possible.
    ProtocolBuilder.Encode_FromInt64(response, 0);
    this.sendMessage(response.getData());

    // Response 2: Room Info
    response = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response, 10005);
    ProtocolBuilder.Encode_FromByte(response, 1);
    ProtocolBuilder.Encode_FromInt64(response, 34500000039481); // Some ID
    ProtocolBuilder.Encode_FromInt(response, 39481);
    ProtocolBuilder.Encode_FromByte(response, roomType);
    ProtocolBuilder.Encode_FromInt(response, 10000);
    ProtocolBuilder.Encode_FromByte(response, 1);
    ProtocolBuilder.Encode_FromByte(response, 0);
    ProtocolBuilder.Encode_FromInt64(response, this.gameData.CurrentBet as number);
    ProtocolBuilder.Encode_FromInt(response, 0);
    ProtocolBuilder.Encode_FromInt(response, 800000);
    ProtocolBuilder.Encode_FromInt(response, 160000);
    this.sendMessage(response.getData());

    // Response 3: Config
    response = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response, 10005);
    ProtocolBuilder.Encode_FromByte(response, 6);
    ProtocolBuilder.Encode_FromByte(response, 1);
    ProtocolBuilder.Encode_FromDouble(response, 90);
    this.sendMessage(response.getData());

    // Response 4: Balance
    response = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response, 10005);
    ProtocolBuilder.Encode_FromByte(response, 255);
    ProtocolBuilder.Encode_FromByte(response, 1);
    ProtocolBuilder.Encode_FromInt(response, 39481);
    ProtocolBuilder.Encode_FromInt64(
      response,
      Math.round((this.gameBalanceInCents as number) * 100),
    );
    this.sendMessage(response.getData());

    this.startFishesUpdate(1000);
  }

  public async ExitRoom(_dat: ArcadeMessage) {
    this.stopFishesUpdate();
    const response = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response, 10005);
    ProtocolBuilder.Encode_FromByte(response, 3);
    ProtocolBuilder.Encode_FromInt64(response, 500000002272);
    ProtocolBuilder.Encode_FromInt(response, 39481);
    ProtocolBuilder.Encode_FromByte(response, 1);
    this.sendMessage(response.getData());
  }

  private GetBonusSum(): number {
    // Helper from JS
    let fpc = 0;
    let fpsum = 0;
    for (const f in this.fishPay) {
      const cf = this.fishPay[f];
      if (cf && cf[0] !== undefined && cf[0] > 0) {
        fpsum += cf[0];
        fpc++;
      }
    }
    return fpc > 0 ? (fpsum / fpc) * 2 : 0;
  }
}

export const Game = LuckyFishingCQ9;

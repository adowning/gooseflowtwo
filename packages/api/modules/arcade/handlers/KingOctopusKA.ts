import type { EventEmitter } from "events";
import { RTPEngine } from "../services/RTPEngine";
import type { SystemAdapter } from "../services/SystemAdapter";
import { WalletCache } from "../services/WalletCache";
import type { FishDamage, FishPayArray as FishPay } from "../types/arcade.types";
import { GameUtils } from "../utils/GameUtils";
import { type ArcadeMessage, BaseHandler, type FishData, type GameData } from "./BaseHandler";

interface KingOctopusMessage extends ArcadeMessage {
  action?: string;
  route?: string;
  rt?: string;
  mid?: number;
  p?: string;
  g?: string;
  b?: number;
  i?: boolean;
  fid?: number | number[];
  bid?: string;
  rl?: number;
  message?: Record<string, unknown>;
}

export class KingOctopusKA extends BaseHandler {
  private gameCommand: string | null = null;
  private gameSettingsObj: Record<string, unknown> | null = null;
  private fishesId: number[] = [];
  private fishesId_: number = 0;
  private sceneFishes: Record<string, FishData> = {};

  private fishPay: FishPay = {
    Fish_0: [0, 0],
    Fish_1: [0, 0],
    Fish_2: [0, 0],
    Fish_3: [0, 0],
    Fish_4: [0, 0],
    Fish_5: [68, 368],
    Fish_6: [68, 268],
    Fish_7: [68, 168],
    Fish_8: [68, 138],
    Fish_9: [68, 138],
    Fish_10: [60, 60],
    Fish_11: [50, 50],
    Fish_12: [45, 45],
    Fish_13: [40, 40],
    Fish_14: [35, 35],
    Fish_15: [30, 30],
    Fish_16: [20, 20],
    Fish_17: [18, 18],
    Fish_18: [15, 15],
    Fish_19: [12, 12],
    Fish_20: [10, 10],
    Fish_21: [9, 9],
    Fish_22: [8, 8],
    Fish_23: [7, 7],
    Fish_24: [6, 6],
    Fish_25: [5, 5],
    Fish_26: [5, 5],
    Fish_27: [4, 4],
    Fish_28: [3, 3],
    Fish_29: [3, 3],
    Fish_30: [2, 2],
    Fish_31: [2, 2],
  };

  private fishDamage: FishDamage = {
    Fish_0: [10, 80],
    Fish_1: [10, 80],
    Fish_2: [10, 80],
    Fish_3: [10, 80],
    Fish_4: [10, 80],
    Fish_5: [10, 80],
    Fish_6: [10, 80],
    Fish_7: [10, 80],
    Fish_8: [10, 80],
    Fish_9: [10, 80],
    Fish_10: [8, 65],
    Fish_11: [8, 54],
    Fish_12: [6, 50],
    Fish_13: [5, 44],
    Fish_14: [5, 38],
    Fish_15: [4, 32],
    Fish_16: [3, 22],
    Fish_17: [3, 20],
    Fish_18: [3, 17],
    Fish_19: [2, 15],
    Fish_20: [2, 12],
    Fish_21: [2, 11],
    Fish_22: [2, 10],
    Fish_23: [2, 9],
    Fish_24: [2, 8],
    Fish_25: [2, 7],
    Fish_26: [2, 7],
    Fish_27: [1, 6],
    Fish_28: [1, 4],
    Fish_29: [1, 4],
    Fish_30: [1, 3],
    Fish_31: [1, 3],
  };

  constructor(emitter: EventEmitter, system: SystemAdapter) {
    super(emitter, system);
    this.fishesId = [
      5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29,
      30, 31, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27,
      28, 29, 30, 31, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29,
      30, 31, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31,
      11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 11, 12,
      13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 11, 12, 13, 14,
      15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 11, 12, 13, 14, 15, 16,
      17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 11, 12, 13, 14, 15, 16, 17, 18,
      19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
      21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22,
      23, 24, 25, 26, 27, 28, 29, 30, 31,
    ];
    GameUtils.ShuffleArray(this.fishesId);
  }

  protected getInitialGameData(): GameData {
    return {
      Bet: 0.01,
      BetCnt: 0,
      BetArr: [0.01, 0.02, 0.03, 0.05, 0.08, 0.1, 0.2, 0.3, 0.5, 0.8, 1.0, 2, 3, 5, 8, 10],
      BetLevel: 0,
      GamePause: 0,
      WaveTime: 0,
      WaveTimeLimit: 0,
      CurScene: 0,
      IsGroupFish: 0,
      Fishes: {},
      Bullets: {} as Record<string, unknown>,
      GunId: 0,
      CurrentBet: 1, // Default to 1 cent
      freeInfo: { count: -1, index: 0 },
      slotState: "",
    };
  }

  protected fishesUpdate() {
    const curFishId = this.fishesId[GameUtils.RandomInt(0, this.fishesId.length - 1)]!;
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

    this.sceneFishes["fish_" + curFishUID] = {
      curFishUID: curFishUID,
      fishId: curFishId,
      fishHealth: cFishHealth,
      fishPay: cFishPay,
      fishTime: curTime.getTime(),
    };

    const fishPreset =
      '{"s":{"lst":0,"f":[{"pi":' +
      route +
      ',"ttl":' +
      GameUtils.RandomInt(10, 30) +
      ',"g":-1,"fid":' +
      curFishUID +
      ',"ft":' +
      curFishId +
      ',"st":1608376611110}],"sc":0,"map":{}},"rt":"fsb","mid":5103012989}';

    this.sendMessage(fishPreset);
    this.fishesId_++;
  }

  protected async handleMessage(data: ArcadeMessage) {
    let payload = data as KingOctopusMessage;
    if (data.gameData) {
      payload = data.gameData as KingOctopusMessage;
      if (data.mid && !payload.mid) {
        payload.mid = data.mid as number;
      }
    }

    this.gameCommand = payload.action || payload.route || payload.rt || null;

    if (!this.gameCommand) {
      if (payload.p && payload.g) {
        await this.Login(payload);
        return;
      }
      if (payload.b !== undefined && payload.mid !== undefined) {
        await this.Ping(payload);
        return;
      }
    }

    switch (this.gameCommand) {
      case "heart":
      case "hb":
      case "hbr":
        await this.Hbr(payload);
        break;
      case "pr":
        await this.Ping(payload);
        break;
      case "connector.accountHandler.twLogin":
      case "login":
      case "lr":
        await this.Login(payload);
        break;
      case "playerControl.tableHandler.leaveTable":
      case "logout":
      case "lrr":
        await this.ExitRoom(payload);
        break;
      case "fishHunter.areaHandler.onFire":
      case "fire":
      case "fr":
        await this.Fr(payload);
        break;
      case "fishHunter.areaHandler.onUpdateCannon":
      case "changebet":
      case "ubr":
        await this.ChangeBet(payload);
        break;
      case "playerControl.areaHandler.onCollider":
      case "hit":
      case "hr":
        await this.PrepareHit(payload);
        break;
      case "bombhit":
        await this.BombHit(payload);
        break;
      case "changescene":
        await this.ChangeBackstage(payload);
        break;
      case "jrr":
        await this.EnterRoom(payload);
        break;
      case "ptr":
        await this.Ptr(payload);
        break;
      default:
        break;
    }

    this.msgHandler = 1;
  }

  public async Login(dat: KingOctopusMessage) {
    const balanceInCents = await this.getBalance();
    this.gameBalanceInCents = balanceInCents;

    const response =
      '{"ctx":"d6b3e01bb7aabbc4fbbbd69345409065","p":"237558600","g":"KingOctopus","ip":"0.0.0.0","cr":"","b":' +
      balanceInCents * 100 +
      ',"bs":[1,2,3,5,8,10,10,20,30,50,80,100,100,200,300,500,800,1000],"dn":0.01,"crs":"$","crf":2,"crb":false,"tp":",","dp":".","nw":false,"rcg":[],"st":1608375133598,"ec":0,"mid":' +
      dat.mid +
      "}";

    this.sendMessage(response);
    this.startFishesUpdate(700);
  }

  public async Ping(dat: KingOctopusMessage) {
    const response =
      '{"b":' + (this.gameBalanceInCents as number) * 100 + ',"ec":0,"mid":' + dat.mid + "}";
    this.sendMessage(response);
  }

  public async ExitRoom(dat: KingOctopusMessage) {
    const balanceInCents = await this.getBalance();
    this.gameBalanceInCents = balanceInCents;
    const response = '{"ec":0,"mid":' + dat.mid + "}";
    this.sendMessage(response);
    this.stopFishesUpdate();
  }

  public async Fire(_dat: KingOctopusMessage) {
    const balanceInCents = this.gameBalanceInCents;
    const response =
      '{"message":{"type":3,"player":{"uid":7401,"ws":0,"pos":5,"gunid":' +
      this.gameData.GunId +
      ',"gunnum":0,"reward_rate":' +
      this.gameData.CurrentBet +
      ',"score":' +
      (balanceInCents as number) * 100 +
      ',"isvistor":0}},"succ":true,"errinfo":"ok","type":"broadplayer"}';
    this.sendMessage(response);
  }

  public async ChangeBackstage(_dat: KingOctopusMessage) {
    const curTime = new Date();
    const response =
      '{"message":{"sceneid":' +
      GameUtils.RandomInt(1, 3) +
      ',"btime":' +
      (curTime.getTime() + 60000) +
      ',"etime":' +
      curTime.getTime() +
      '},"succ":true,"errinfo":"ok","type":"changescene"}';
    this.sendMessage(response);
  }

  public async ChangeBet(dat: KingOctopusMessage) {
    let BetCnt = this.gameData.BetCnt as number;
    const BetArr = this.gameData.BetArr;

    if (dat.i) {
      BetCnt++;
    } else {
      BetCnt--;
    }

    if (BetCnt >= BetArr.length) {
      BetCnt = BetArr.length - 1;
    }

    if (BetCnt <= 0) {
      BetCnt = 0;
    }

    const Bet = BetArr[BetCnt]!;
    this.gameData.Bet = Bet / 100;
    this.gameData.BetCnt = BetCnt;
    this.gameData.CurrentBet = Bet * 100;

    const response = '{"cl":' + BetCnt + ',"b":' + Bet + ',"ec":0,"mid":' + dat.mid + "}";
    this.sendMessage(response);
  }

  public async PrepareHit(dat: KingOctopusMessage) {
    let curSpecId = -1;
    let curSpecUId = 0;
    const specialFishId: number[] = [23, 25, 27, 28, 29, 30, 31, 34, 35, 40];

    const targetFishes = (dat.fid as number[]) || [];
    const curTime = new Date();

    for (const cf in this.sceneFishes) {
      const fish = this.sceneFishes[cf];
      if (fish && curTime.getTime() - fish.fishTime >= 30000) {
        delete this.sceneFishes[cf];
      }
    }

    for (let fi = 0; fi < targetFishes.length; fi++) {
      const cfish = targetFishes[fi];
      if (cfish === undefined || this.sceneFishes["fish_" + cfish] === undefined) {
        continue;
      }

      const fish = this.sceneFishes["fish_" + cfish]!;

      if (specialFishId.indexOf(fish.fishId) !== -1) {
        fish.fishHealth -= 2;

        if (fish.fishHealth <= 0) {
          curSpecId = fish.fishId;
          curSpecUId = cfish;
          break;
        }
      }
    }

    switch (curSpecId) {
      case -1:
        await this.Hit(dat);
        break;
      case 23:
      case 25:
      case 27:
      case 28:
      case 29:
      case 30:
      case 31:
      case 34:
      case 35:
      case 40: {
        for (let fi = 0; fi < targetFishes.length; fi++) {
          const cfish = targetFishes[fi];
          if (cfish === undefined || this.sceneFishes["fish_" + cfish] === undefined) {
          }
        }

        this.gameData.BombUID = curSpecUId;
        this.gameData.BombType = curSpecId;

        let eTime = 5000;
        let shotTime = GameUtils.RandomInt(5, 10);
        if (curSpecId === 25) {
          eTime = 9000;
          shotTime = 1;
        }

        const response =
          '{"message":{"bombs":[{"id":' +
          curSpecUId +
          ',"uid":' +
          curSpecUId +
          ',"pos":5,"points":[{"x":' +
          GameUtils.RandomInt(300, 800) +
          ',"y":300}],"born_time":' +
          curTime.getTime() +
          ',"dead_time":' +
          (curTime.getTime() + eTime) +
          ',"use_rate":1,"rate":1,"brate":1,"fish_id":' +
          curSpecUId +
          ',"bomb_cnt":1,"num":1,"flag":1,"type":' +
          curSpecId +
          ',"del_time":' +
          (curTime.getTime() + eTime) +
          ',"ext":0,"cond_rate":1,"shot_time":' +
          shotTime +
          ',"class_id":' +
          curSpecId +
          ',"tons_list":[]}]},"succ":true,"errinfo":"ok","type":"increasebombs"}';
        this.sendMessage(response);
        break;
      }
      default:
        break;
    }
  }

  public async Hit(dat: KingOctopusMessage) {
    const curTime = new Date();

    for (const cf in this.sceneFishes) {
      const fish = this.sceneFishes[cf];
      if (fish && curTime.getTime() - fish.fishTime >= 30000) {
        delete this.sceneFishes[cf];
      }
    }

    const bullets = this.gameData.Bullets as Record<string, number>;
    let bet = bullets[dat.bid!];
    if (bet === undefined) {
      bet = this.gameData.Bet as number;
    } else {
      delete bullets[dat.bid!];
    }
    let totalWin = 0;

    const walletCache = WalletCache.getInstance();
    const userId = this.system.user!.id;
    const operatorId = this.system.user!.activeOperatorId;

    if (!walletCache.wager(userId, bet)) {
      return;
    }

    let targetFishes = dat.fid;
    if (!Array.isArray(targetFishes)) {
      targetFishes = [targetFishes as number];
    }

    const winsArr: string[] = [];
    const gameBank = walletCache.getBank(operatorId);

    for (let fi = 0; fi < (targetFishes as number[]).length; fi++) {
      const cfish = (targetFishes as number[])[fi];
      if (cfish !== undefined && this.sceneFishes["fish_" + cfish] !== undefined) {
        const fish = this.sceneFishes["fish_" + cfish]!;
        const multiplier = fish.fishPay;

        const hitResult = await RTPEngine.resolveHitLegacy(bet, multiplier, operatorId, gameBank);

        if (hitResult.success) {
          totalWin += hitResult.winAmount;

          const wa = Math.round((hitResult.winAmount || 0) * 100);
          const ba = Math.round(bet * 100);
          const bt = 28;

          winsArr.push(
            '{"bid":"' +
              dat.bid +
              '","fid":' +
              cfish +
              ',"w":true,"d":true,"wa":' +
              wa +
              ',"ba":' +
              ba +
              ',"bl":0,"rr":0,"bt":' +
              bt +
              "}",
          );

          delete this.sceneFishes["fish_" + cfish];
        }
      }
    }

    if (totalWin > 0) {
      walletCache.payout(userId, totalWin);
    }

    const endBalance = walletCache.getBalance(userId);
    this.gameBalanceInCents = endBalance;

    const ackResponse = '{"ec":0,"mid":' + dat.mid + "}";
    this.sendMessage(ackResponse);

    const response =
      '{"p":"accessKey||' +
      this.system.user?.username +
      '","hr":[' +
      winsArr.join(",") +
      '],"b":' +
      endBalance * 100 +
      ',"rt":"hb","mid":' +
      dat.mid +
      "}";
    this.sendMessage(response);
  }

  public async BombHit(dat: KingOctopusMessage) {
    const curTime = new Date();
    const fullscreenFishes: number[] = [];
    for (const cf in this.sceneFishes) {
      const fish = this.sceneFishes[cf];
      if (fish && curTime.getTime() - fish.fishTime >= 30000) {
        delete this.sceneFishes[cf];
      } else if (fish) {
        fullscreenFishes.push(fish.curFishUID);
      }
    }

    const bet = this.gameData.Bet as number;
    let totalWin = 0;
    const walletCache = WalletCache.getInstance();
    const userId = this.system.user!.id;
    const operatorId = this.system.user!.activeOperatorId;

    if (!walletCache.wager(userId, bet)) return;

    let targetFishes = ((dat.message as Record<string, unknown>)?.fishids as number[]) || [];
    if (targetFishes.length <= 0) {
      targetFishes = fullscreenFishes;
    }

    const winsArr: string[] = [];
    const gameBank = walletCache.getBank(operatorId);

    for (let fi = 0; fi < targetFishes.length; fi++) {
      const cfish = targetFishes[fi];
      if (cfish !== undefined && this.sceneFishes["fish_" + cfish] !== undefined) {
        const fish = this.sceneFishes["fish_" + cfish]!;
        const multiplier = fish.fishPay;

        fish.fishHealth -= 400;

        const hitResult = await RTPEngine.resolveHitLegacy(bet, multiplier, operatorId, gameBank);

        if (fish.fishHealth <= 0 && hitResult.success) {
          totalWin += hitResult.winAmount;
          winsArr.push(
            '{"bid":"' +
              dat.bid +
              '","fid":' +
              cfish +
              ',"w":true,"d":true,"wa":' +
              Math.round(hitResult.winAmount * 100) +
              ',"ba":' +
              Math.round(bet * 100) +
              ',"bl":0,"rr":0,"bt":' +
              fish.fishId +
              "}",
          );
          delete this.sceneFishes["fish_" + cfish];
        } else {
          winsArr.push(
            '{"bid":"' +
              dat.bid +
              '","fid":' +
              cfish +
              ',"w":false,"d":false,"wa":' +
              Math.round(multiplier * bet * 100) +
              ',"ba":' +
              Math.round(bet * 100) +
              ',"bl":0,"rr":0,"bt":' +
              fish.fishId +
              "}",
          );
        }
      }
    }

    if (totalWin > 0) {
      walletCache.payout(userId, totalWin);
    }

    const endBalance = walletCache.getBalance(userId);
    this.gameBalanceInCents = endBalance;

    const response =
      '{"p":"accessKey||' +
      this.system.user?.username +
      '","hr":[' +
      winsArr.join(",") +
      '],"b":' +
      endBalance * 100 +
      ',"rt":"hb","mid":' +
      dat.mid +
      "}";
    this.sendMessage(response);
  }

  public async EnterRoom(dat: KingOctopusMessage) {
    this.gameData.slotState = "";
    this.gameData.freeInfo = { count: -1, index: 0 };
    this.gameData.GunId = 1;

    await WalletCache.getInstance().loadWallet(
      this.system.user!.id,
      this.system.sessionToken || undefined,
    );

    const balanceInCents = await this.getBalance();
    this.gameBalanceInCents = balanceInCents;

    if (dat.rl === 0) {
      this.gameData.CurrentBet = 1;
      this.gameData.Bet = 0.01;
      this.gameData.BetCnt = 0;
      this.gameData.BetArr = [1, 2, 3, 5, 8, 10];
    } else if (dat.rl === 1) {
      this.gameData.CurrentBet = 10;
      this.gameData.Bet = 0.1;
      this.gameData.BetCnt = 0;
      this.gameData.BetArr = [10, 20, 30, 50, 80, 100];
    } else if (dat.rl === 2) {
      this.gameData.CurrentBet = 100;
      this.gameData.Bet = 1.0;
      this.gameData.BetCnt = 0;
      this.gameData.BetArr = [100, 200, 300, 500, 800, 1000];
    }

    const response =
      '{"me":{"pid":"accessKey||' +
      this.system.user?.username +
      '","n":"' +
      this.system.user?.username +
      '","cr":"","b":' +
      (this.gameBalanceInCents as number) * 100 +
      ',"bl":0,"ch":1},"rm":{"id":"66448BDCFC73765EF5C695289044F335","hst":"host","p":[{"pid":"accessKey||' +
      this.system.user?.username +
      '","n":"' +
      this.system.user?.username +
      '","cr":"","b":' +
      (this.gameBalanceInCents as number) * 100 +
      ',"bl":0,"ch":1}]},"fs":{"lst":0,"f":[],"sc":2,"map":{}},"rl":0,"ab":[' +
      this.gameData.BetArr.join(",") +
      '],"ec":0,"mid":' +
      dat.mid +
      "}";

    this.sendMessage(response);
    this.startFishesUpdate(700);
  }

  public async Fr(dat: KingOctopusMessage) {
    const bid = "64759016488698F" + GameUtils.RandomInt(1000, 99999);
    const bullets = this.gameData.Bullets as unknown as Record<string, number>;
    bullets[bid] = dat.b || 0;

    const response =
      '{"tx":"' +
      bid +
      '","c":0,"b":' +
      (this.gameBalanceInCents as number) * 100 +
      ',"bt":-1,"ec":0,"mid":' +
      dat.mid +
      "}";
    this.sendMessage(response);
  }

  public async Hbr(dat: KingOctopusMessage) {
    const response = '{"ec":0,"mid":' + dat.mid + "}";
    this.sendMessage(response);
  }

  public async Ptr(dat: KingOctopusMessage) {
    const response =
      '{"b":' +
      (this.gameBalanceInCents as number) * 100 +
      ',"cb":0,"ba":0,"pt":[[0,0,0,0,0,0,0,0,0,0,60,50,45,40,35,30,20,18,15,12,10,9,8,7,6,5,5,4,3,3,2,2]],"ec":0,"mid":' +
      dat.mid +
      "}";
    this.sendMessage(response);
  }
}

export const Game = KingOctopusKA;

/**
 * ai/packages/api/modules/arcade/handlers/AirCombatKA.ts
 */
import type { EventEmitter } from "events";
import { RTPEngine } from "../services/RTPEngine";
import type { SystemAdapter } from "../services/SystemAdapter";
import { WalletCache } from "../services/WalletCache";
import type { FishPay } from "../types/arcade.types";
import { GameUtils } from "../utils/GameUtils";
import { PacketUtils } from "../utils/PacketUtils";
import { type ArcadeMessage, BaseHandler, type GameData } from "./BaseHandler";

interface KAGameSettings {
  limits?: unknown[];
}

interface KAMessage extends ArcadeMessage {
  action: string;
  query?: unknown;
  messageView?: Uint8Array;
}

interface KAFishData {
  fishView: string;
  sid: number;
  pay: number;
  tl: number;
  state?: string;
}

interface KAOutcomingMessage {
  answerType?: string;
  responseView?: (number | string)[];
  msg?: Record<string, unknown>;
  data?: Record<string, unknown>;
  code?: number;
  type?: number;
  id?: number;
  [key: string]: unknown;
}

export class AirCombatKA extends BaseHandler {
  private gameCommand: string | null = null;
  private gameSettings: KAGameSettings | null = null;
  private PingRequest: KAMessage | undefined = undefined;

  private fishPay: FishPay = {
    Fish_21: 7,
    Fish_0: 0,
    Fish_22: 6,
    Fish_20: 8,
    Fish_7: 0,
    Fish_29: 2,
    Fish_8: 0,
    Fish_5: 0,
    Fish_27: 3,
    Fish_6: 0,
    Fish_28: 2,
    Fish_3: 0,
    Fish_25: 4,
    Fish_4: 0,
    Fish_26: 3,
    Fish_1: 0,
    Fish_23: 5,
    Fish_2: 0,
    Fish_24: 5,
    Fish_09: 60,
    Fish_10: 50,
    Fish_11: 40,
    Fish_18: 10,
    Fish_19: 9,
    Fish_16: 15,
    Fish_17: 12,
    Fish_14: 20,
    Fish_15: 18,
    Fish_12: 35,
    Fish_13: 30,
  };

  constructor(emitter: EventEmitter, system: SystemAdapter) {
    super(emitter, system);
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
      freeInfo: { count: -1, index: 0 },
      slotState: "",
    };
  }

  protected fishesUpdate() {
    if (this.PingRequest !== undefined) {
      this.Ping(this.PingRequest);
    }
  }

  public override async IncomingDataHandler(data: KAMessage) {
    // START TIMER: Mark entry time for performance tracking
    data._startTime = performance.now();

    if (data.action === "fishHunter.areaHandler.onFire") {
      // Prioritize firing
      this.msgHandlerStack.push(data);
      this.processQueue();
    } else {
      super.IncomingDataHandler(data);
    }
  }

  protected async handleMessage(data: KAMessage) {
    this.gameCommand = data.action;

    switch (this.gameCommand) {
      case "heart":
        await this.Ping(data);
        break;
      case "connector.accountHandler.twLogin":
        await this.Login(data);
        break;
      case "playerControl.tableHandler.searchTableAndJoin":
        this.PingRequest = data;
        await this.EnterRoom(data);
        break;
      case "connector.accountHandler.onPingBalance":
        this.PingRequest = data;
        await this.Ping(data);
        break;
      case "fishHunter.areaHandler.onFire":
        await this.Fire(data);
        break;
      case "playerControl.areaHandler.onCollider":
        await this.Hit(data);
        break;
      case "areaFishControl.fishHandler.fetchFishInfo":
        await this.Info(data);
        break;
      case "fishHunter.areaHandler.onUpdateCannon":
        await this.ChangeBet(data);
        break;
      case "playerControl.tableHandler.leaveTable":
        await this.ExitRoom(data);
        break;
      default:
        break;
    }
  }

  // Optimized Helper: takes Objects directly
  private FormatAndSendObject(
    jsnMsg: KAMessage,
    objects: KAOutcomingMessage[],
    messageView: Uint8Array | undefined,
  ) {
    if (!messageView) return;
    for (const obj of objects) {
      if (!obj) continue;

      const objStr = JSON.stringify(obj);
      let response: ArrayBuffer;

      if (jsnMsg["action"] === "areaFishControl.fishHandler.fetchFishInfo") {
        let adv_char = "++";
        if (messageView[6] !== 41) {
          adv_char = "+.";
          response = PacketUtils.EncodeMessage("+.....+" + objStr);
        } else {
          response = PacketUtils.EncodeMessage("+....+" + objStr);
        }

        const responseView = new Uint8Array(response);
        const allDataMsg = adv_char + objStr;
        const lenHex = GameUtils.DecimalToHex(allDataMsg.length, 4);

        responseView[0] = 4;
        responseView[1] = 0;
        responseView[2] = GameUtils.HexToDecimal((lenHex[0] ?? "0") + (lenHex[1] ?? "0"));
        responseView[3] = GameUtils.HexToDecimal((lenHex[2] ?? "0") + (lenHex[3] ?? "0"));
        responseView[4] = 4;
        responseView[5] = messageView[5]!;
        if (messageView[6] !== undefined && messageView[6] !== 41) {
          responseView[6] = messageView[6];
        }
        this.sendMessage(responseView);
      } else {
        const par0 = obj.answerType as string;
        const par1 = objStr;
        response = PacketUtils.EncodeMessage("+....+" + par0 + par1);

        const responseView = new Uint8Array(response);
        const allDataMsg = "++" + par0 + par1;
        const lenHex = GameUtils.DecimalToHex(allDataMsg.length, 4);

        responseView[0] = 4;
        responseView[1] = 0;
        responseView[2] = GameUtils.HexToDecimal((lenHex[0] ?? "0") + (lenHex[1] ?? "0"));
        responseView[3] = GameUtils.HexToDecimal((lenHex[2] ?? "0") + (lenHex[3] ?? "0"));
        responseView[4] = (obj.responseView?.[4] as number) || 4;
        responseView[5] = (obj.responseView?.[5] as number) || 0;
        this.sendMessage(responseView);
      }
    }
  }

  public async Login(dat: KAMessage) {
    const balanceInCents = await this.getBalance();
    const response = {
      responseView: [4, 0, 0, 0, 4, 1],
      answerType: "",
      data: {
        nickName: this.system.user?.username,
        gender: 1,
        playerId: `accessKey|USD|${this.system.user?.username}`,
        twSSOId: `accessKey|USD|${this.system.user?.username}`,
        state: 0,
        role: 0,
        creditAmount: balanceInCents,
        creditCode: "USD",
        rmpCannonCost: [1, 2, 3, 5, 8, 10, 10, 20, 30, 50, 80, 100, 100, 200, 300, 500, 800, 1000],
        denom: 0.01,
        currencySymbol: "$",
        currencyFractionDigits: 2,
        currencySymbolInBack: false,
        thousandGroupingSepartor: ",",
        decimalSeparator: ".",
        transactionBufferSize: 5,
        transactionBufferMilliseconds: 1000,
        rmpCredit: balanceInCents,
        roomLevel: 0,
        cannonLevel: 0,
        token: "72c4ab998854158b5ecf48c442b27353",
        recommendedGames: [],
        openRecommendedGamesInNewWindow: false,
        ip: "0.0.0.0",
        realIp: "0.0.0.0",
        gameId: "GoldenDragon",
        tableId: "",
      },
      code: 200,
      type: 2,
      id: 1,
    };
    this.FormatAndSendObject(dat, [response], dat.messageView);
  }

  public async Info(dat: KAMessage) {
    const Bet = this.gameData.Bet;
    const response = {
      data: {
        scores: {
          Fish_21: 7,
          Fish_00: 0,
          Fish_22: 6,
          Fish_20: 8,
          Fish_07: 0,
          Fish_29: 2,
          Fish_08: 0,
          Fish_05: 0,
          Fish_27: 3,
          Fish_06: 0,
          Fish_28: 2,
          Fish_03: 0,
          Fish_25: 4,
          Fish_04: 0,
          Fish_26: 3,
          Fish_01: 0,
          Fish_23: 5,
          Fish_02: 0,
          Fish_24: 5,
          Fish_09: 60,
          Fish_10: 50,
          Fish_11: 40,
          Fish_18: 10,
          Fish_19: 9,
          Fish_16: 15,
          Fish_17: 12,
          Fish_14: 20,
          Fish_15: 18,
          Fish_12: 35,
          Fish_13: 30,
        },
        cannonCost: Bet * 100,
      },
      code: 200,
      type: 2,
      id: 142,
    };
    this.FormatAndSendObject(dat, [response], dat.messageView);
  }

  public async Ping(dat: KAMessage) {
    const Bet = this.gameData.Bet || 0.01;
    const BetCnt = this.gameData.BetCnt || 0;
    const curTime = new Date();
    const balanceInCents = (this.gameBalanceInCents || 0) * 100;
    const responses: KAOutcomingMessage[] = [];
    const timestamp = curTime.getTime();

    // --- BASE MESSAGE ---
    const baseMsg: KAOutcomingMessage = {
      answerType: "game.fire",
      responseView: [4, 0, 0, 0, 6, "game.fire".length],
      msg: {
        player: {
          nickName: this.system.user?.username,
          gender: 1,
          avatar: "",
          gameServerId: "player-server-3",
          connectorId: "connector-server-3",
          teamId: "",
          gameId: "10007",
          tableId: "0AB57DB3C77E99746D9E0AE0BF896412",
          gameState: "playing",
          id: "9dab0ea6-0cb0-4b8c-951a-e10077945f2b",
          areaId: "0AB57DB3C77E99746D9E0AE0BF896412",
          gold: 100,
          delta: Bet * 100,
          gain: 0,
          cost: Bet * 100,
          ratio: 1,
          rmpRatioCredit: balanceInCents,
          denom: 0.01,
        },
        areaPlayer: {
          id: "13879583b6558342be4b011cf849ee29989667afd2eb4c993a7f06371e78a2d4",
          areaId: "0AB57DB3C77E99746D9E0AE0BF896412",
          playerId: "d607e29f-99cc-48bc-a37d-5590b80fa0f6",
          cannonLevel: BetCnt,
          cannonCost: Bet * 100,
          cannonMaxLen: 18,
          skin: 1,
          lockTargetId: 0,
          chairId: 2,
        },
      },
    };

    if (this.gameData.GamePause > timestamp) {
      responses.push(baseMsg);
    } else {
      this.gameData.GamePause = timestamp;
    }

    // --- WAVE LOGIC ---
    if (timestamp - this.gameData.WaveTime >= this.gameData.WaveTimeLimit) {
      this.gameData.Fishes = {};
      let curScene = this.gameData.CurScene + 1;
      if (curScene >= 3) curScene = 0;

      const changeSceneMsg: KAOutcomingMessage = {
        answerType: "game.changeScene",
        responseView: [4, 0, 0, 0, 6, "game.changeScene".length],
        msg: { scene: curScene },
      };
      responses.push(changeSceneMsg);

      this.gameData.WaveTime = timestamp;
      this.gameData.CurScene = curScene;
      this.gameData.IsGroupFish = 0;
      this.gameData.WaveTimeLimit = (this.gameData.IsGroupFish as number) === 1 ? 60000 : 120000;
    } else {
      responses.push(baseMsg);

      const fishesArr: unknown[] = [];
      const fishes = this.gameData.Fishes as unknown as Record<string, KAFishData>;
      let answerType = "game.onSpawnFishes";
      let groupData: Record<string, unknown> | undefined;

      if ((this.gameData.IsGroupFish as number) !== 1) {
        answerType = "game.onSpawnFishes";

        const rfish = GameUtils.RandomInt(3, 8);
        for (let i = 0; i < rfish; i++) {
          const sid = GameUtils.RandomInt(1, 99999999);
          // Shuffle Fish Types
          const fishViewArr = [
            0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23,
            24, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 13, 14, 15, 16, 17, 18, 19, 20, 21,
            22, 23, 24, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
          ];
          GameUtils.ShuffleArray(fishViewArr);
          const fishViewVal: number = fishViewArr[0]!;

          // State Logic
          let state = "solo";
          const stateArr = [
            "solo",
            "solo",
            "solo",
            "solo",
            "solo",
            "solo",
            "solo",
            "solo",
            "solo",
            "solo",
            "solo",
            "solo",
            "solo",
            "bomb",
            "flock",
            "flock",
          ];
          GameUtils.ShuffleArray(stateArr);

          if (fishViewVal > 15) {
            state = stateArr[0] || "solo";
          }
          const fishViewStr = fishViewVal < 10 ? "0" + fishViewVal : String(fishViewVal);

          fishes[sid] = {
            fishView: "Fish_" + fishViewStr,
            sid: sid,
            pay: this.fishPay["Fish_" + fishViewStr] || 0,
            tl: timestamp,
            state: state,
          };

          fishesArr.push({
            areaId: "0AB57DB3C77E99746D9E0AE0BF896412",
            id: sid,
            type: "Fish_" + fishViewStr,
            amount: 1,
            born: 1584296702070,
            alive: GameUtils.RandomInt(5, 10),
            state: state,
            path: "bezier_id_" + GameUtils.RandomInt(1, 22),
            index: 0,
            score: 1,
            teamid: "none",
            _id: "70AB57DB3C77E99746D9E0AE0BF896412",
            expired: 1584296782070,
          });
        }
      } else {
        // GROUP FISH LOGIC
        answerType = "game.onSpawnGroup";
        groupData = {
          state: "group",
          group: "group_id_rtol",
          path: [],
          seed: 1584453624058,
          alive: GameUtils.RandomInt(5, 10),
        };

        // Group 1: 20 fish
        let rfish = 20;
        let fishViewArr = [
          17, 18, 19, 20, 21, 22, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 13, 14, 15, 16, 17, 18,
          19, 20, 21, 22,
        ];
        GameUtils.ShuffleArray(fishViewArr);
        for (let i = 0; i < rfish; i++) {
          const sid = GameUtils.RandomInt(1, 999999999);
          const fishViewVal = fishViewArr[0]!;
          const fishViewStr = fishViewVal < 10 ? "0" + fishViewVal : String(fishViewVal);

          fishes[sid] = {
            fishView: "Fish_" + fishViewStr,
            sid: sid,
            pay: this.fishPay["Fish_" + fishViewStr] || 0,
            tl: timestamp,
            state: "group",
          };
          fishesArr.push({
            areaId: "0AB57DB3C77E99746D9E0AE0BF896412",
            id: sid,
            type: "Fish_" + fishViewStr,
            amount: 1,
            born: 1584296702070,
            alive: GameUtils.RandomInt(5, 10),
            state: "group",
            path: "bezier_group_B1",
            index: i,
            score: 1,
            teamid: "none",
            _id: "0AB57DB3C77E99746D9E0AE0BF8964121",
            expired: 1584296782070,
          });
        }

        // Group 2: 15 fish
        rfish = 15;
        fishViewArr = [
          17, 18, 19, 20, 21, 22, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 13, 14, 15, 16, 17, 18,
          19, 20, 21, 22,
        ];
        GameUtils.ShuffleArray(fishViewArr);
        for (let i = 0; i < rfish; i++) {
          // const bid = "64759016488698F" + String(GameUtils.RandomInt(1000, 99999));
          const sid = GameUtils.RandomInt(1, 999999);
          const fishViewVal = fishViewArr[0]!;
          const fishViewStr = fishViewVal < 10 ? "0" + fishViewVal : String(fishViewVal);

          fishes[sid] = {
            fishView: "Fish_" + fishViewStr,
            sid: sid,
            pay: this.fishPay["Fish_" + fishViewStr] || 0,
            tl: timestamp,
          };
          fishesArr.push({
            areaId: "0AB57DB3C77E99746D9E0AE0BF896412",
            id: sid,
            type: "Fish_" + fishViewStr,
            amount: 1,
            born: 1584296702070,
            alive: GameUtils.RandomInt(5, 10),
            state: "group",
            path: "bezier_group_B2",
            index: i,
            score: 1,
            teamid: "none",
            _id: "0AB57DB3C77E99746D9E0AE0BF8964121",
            expired: 1584296782070,
          });
        }
      }

      // Cleanup
      const fishesArrNew: Record<string, KAFishData> = {};
      for (const f in fishes) {
        const fish = fishes[f];
        if (fish !== undefined) {
          if (timestamp - fish["tl"] < 20000) {
            fishesArrNew[f] = fish;
          }
        }
      }
      this.gameData.Fishes = fishesArrNew as Record<string, unknown>;

      const spawnMsg: KAOutcomingMessage = {
        answerType: answerType,
        responseView: [4, 0, 0, 0, 6, answerType.length],
        msg: {
          fishes: fishesArr,
        },
      };

      if (groupData) {
        if (spawnMsg.msg) {
          spawnMsg.msg.group = groupData;
        }
      }

      if (fishesArr.length > 0) {
        responses.push(spawnMsg);
      }
    }

    this.FormatAndSendObject(dat, responses, dat.messageView);
  }

  public async ExitRoom(dat: KAMessage) {
    this.stopFishesUpdate();
    const balanceInCents = this.gameBalanceInCents;

    const response0 = {
      answerType: "table.quit",
      responseView: [4, 0, 0, 0, 6, "table.quit".length],
      msg: {
        table: {
          _id: "0AB57DB3C77E99746D9E0AE0BF896412",
          name: "0AB57DB3C77E99746D9E0AE0BF896412",
          hostId: "host",
          serverId: "",
          recycle: false,
          playerIds: [`accessKey|USD|${this.system.user?.username}`, null, null],
          chairIds: [`accessKey|USD|${this.system.user?.username}`, null, null],
          level: 0,
        },
        players: [
          {
            nickName: this.system.user?.username,
            gender: 1,
            teamId: "",
            gameState: "",
            id: `accessKey|USD|${this.system.user?.username}`,
            areaId: "0AB57DB3C77E99746D9E0AE0BF896412",
            gold: 0,
            delta: 0,
            gain: 0,
            cost: 0,
            ratio: 0,
            rmpRatioCredit: 0,
            denom: 0.0,
          },
        ],
      },
      route: "table.quit",
      id: 0,
      type: 3,
    };

    const response1 = {
      answerType: "game.quit",
      responseView: [4, 0, 0, 0, 6, "game.quit".length],
      msg: {
        area: {
          id: "0AB57DB3C77E99746D9E0AE0BF896412",
          scene: 0,
          state: "started",
          pauseTime: 0,
          stage: "normal",
        },
        areaPlayers: [
          {
            areaId: "0AB57DB3C77E99746D9E0AE0BF896412",
            playerId: `accessKey|USD|${this.system.user?.username}`,
            cannonLevel: 0,
            cannonCost: 0,
            cannonMaxLen: 18,
            skin: 1,
            lockTargetId: 0,
            chairId: 0,
          },
        ],
        players: [
          {
            nickName: this.system.user?.username,
            gender: 1,
            gameServerid: "",
            conectorId: "",
            teamId: "",
            gameState: "",
            id: `accessKey|USD|${this.system.user?.username}`,
            areaId: "0AB57DB3C77E99746D9E0AE0BF896412",
            gold: balanceInCents * 100,
            delta: 0,
            gain: 0,
            cost: 1,
            ratio: 1,
            rmpRatioCredit: balanceInCents * 100,
            denom: 0.01,
          },
        ],
      },
      route: "game.quit",
      id: 0,
      type: 3,
    };

    this.FormatAndSendObject(dat, [response0, response1], dat.messageView);
  }

  public async Fire(dat: KAMessage) {
    const walletCache = WalletCache.getInstance();
    const userId = this.system.user!.id;
    const balanceInCents = walletCache.getBalance(userId);

    const bulletBet = this.gameData.Bet || 0.01;
    const Bet = this.gameData.Bet || 0.01;
    const BetCnt = this.gameData.BetCnt || 0;

    const bulletId = GameUtils.RandomInt(1, 99999999);
    const query = dat.query as Record<string, unknown> | undefined;
    const lockTargetId = (query?.["lockId"] as number) || 0;

    let bulletObj: Record<string, unknown> | undefined;
    if (balanceInCents >= Bet) {
      bulletObj = {
        transactionId: "",
        createTime: 1608709290545,
        areaId: "0AB57DB3C77E99746D9E0AE0BF896412",
        playerId: `accessKey|USD|${this.system.user?.username}`,
        bulletId: String(bulletId),
        angle: query?.["angle"],
        cost: 0,
        lockTargetId: lockTargetId,
        chairId: 0,
        cannonlevel: 0,
        cannonskin: 1,
        level: 0,
      };
    }

    const response0: KAOutcomingMessage = {
      answerType: "game.fire",
      responseView: [4, 0, 0, 0, 6, "game.fire".length],
      msg: {
        player: {
          nickName: this.system.user?.username,
          gender: 1,
          avatarUrl: "",
          gameServerId: "player-server-3",
          connectorId: "connector-server-3",
          teamId: "",
          gameId: "10007",
          tableId: "0AB57DB3C77E99746D9E0AE0BF896412",
          gameState: "playing",
          id: "0AB57DB3C77E99746D9E0AE0BF896412",
          areaId: "0AB57DB3C77E99746D9E0AE0BF896412",
          gold: 100,
          delta: bulletBet,
          gain: 0,
          cost: 0,
          ratio: 1,
          rmpRatioCredit: 100,
          denom: 0.01,
        },
        areaPlayer: {
          id: `accessKey|USD|${this.system.user?.username}`,
          areaId: "0AB57DB3C77E99746D9E0AE0BF896412",
          playerId: `accessKey|USD|${this.system.user?.username}`,
          cannonLevel: BetCnt,
          cannonCost: Bet * 100,
          cannonMaxLen: 18,
          skin: 1,
          lockTargetId,
          chairId: 2,
        },
        bullet: bulletObj,
      },
    };

    const response1: KAOutcomingMessage = {
      answerType: "",
      responseView: [4, 0, 0, 0, 4, 2],
      data: {
        bulletId: String(bulletId),
        cannonlevel: 0,
        cannonskin: 1,
        balance: balanceInCents * 100,
        roundRemaining: 0,
      },
      code: 200,
      type: 2,
      id: 6,
    };

    this.FormatAndSendObject(dat, [response0, response1], dat.messageView);
  }

  public async ChangeBet(dat: KAMessage) {
    const balanceInCents = this.gameBalanceInCents || 0;
    let BetCnt = this.gameData.BetCnt || 0;
    const BetArr = this.gameData.BetArr || [0.01, 0.02, 0.03, 0.05, 0.08, 0.1];
    const BetLevel = this.gameData.BetLevel || 0;

    const query = dat.query as Record<string, unknown> | undefined;
    if (query?.["upgrade"]) {
      BetCnt++;
    } else {
      BetCnt--;
    }

    if (BetCnt >= BetArr.length) BetCnt = BetArr.length - 1;
    if (BetCnt <= 0) BetCnt = 0;

    const Bet = BetArr[BetCnt];
    if (Bet === undefined) return;

    this.gameData.Bet = Bet / 100;
    this.gameData.BetCnt = BetCnt;
    this.gameData.BetArr = BetArr;
    this.gameData.BetLevel = BetLevel;

    const response: KAOutcomingMessage = {
      answerType: "game.updateCannon",
      Balance: balanceInCents,
      curBet: this.gameData.Bet,
      responseView: [4, 0, 0, 0, 6, "game.updateCannon".length],
      msg: {
        areaPlayer: {
          areaId: "0AB57DB3C77E99746D9E0AE0BF896412",
          playerId: `accessKey|USD|${this.system.user?.username}`,
          cannonLevel: BetCnt,
          cannonCost: Bet * 100,
          cannonMaxLen: 18,
          skin: 1,
          lockTargetId: 0,
          chairId: 1,
        },
      },
      route: "game.updateCannon",
      id: 0,
      type: 3,
    };

    this.FormatAndSendObject(dat, [response], dat.messageView);
  }

  public async Hit(dat: KAMessage) {
    const curTime = new Date();
    const Bet = this.gameData.Bet || 0.01;
    const BetLevel = (this.gameData.BetLevel as number) || 0;
    const query = (dat.query as Record<string, unknown>[])?.[0];
    if (!query) return;

    const fid = query["fid"] as string;
    const bid = query["bid"] as string;
    const fishes = this.gameData.Fishes as unknown as Record<string, KAFishData>;
    const creditBet = (query["creditBet"] as number) || 0;
    const denom = (query["denom"] as number) || 0.01;
    const allbet = creditBet * denom;

    const walletCache = WalletCache.getInstance();
    const userId = this.system.user!.id;
    const operatorId = this.system.user?.activeOperatorId || "";

    if (allbet < 0.0001 || !Number.isFinite(allbet)) {
      this.emitter.emit("Error", "Invalid bet");
      return;
    }

    // Use optimized wager method
    if (!walletCache.wager(userId, allbet)) {
      return;
    }

    let totalWin = 0;
    let _fishKilled = false;
    let winRatio = 1;

    if (BetLevel === 0) winRatio = 100;
    else if (BetLevel === 1) winRatio = 10;
    else winRatio = 1;

    let results: Record<string, unknown>; // Object for result message

    if (fishes[fid] !== undefined) {
      const fish = fishes[fid]!;
      if (fish["state"] === undefined) {
        fish["state"] = "solo";
      }

      const multiplier = fish["pay"] || 0;
      const bankBalance = walletCache.getBank(operatorId);

      const hitResult = await RTPEngine.resolveHitLegacy(
        allbet,
        multiplier,
        operatorId,
        bankBalance,
      );

      if (hitResult.success) {
        _fishKilled = true;

        if (fish["state"] === "bomb") {
          const fidsArr: (string | number)[] = [];
          const winsArr: number[] = [];
          let fidsCnt = GameUtils.RandomInt(2, 5);

          const fishPay = fish["pay"] || 0;
          fidsArr.push(fid); // We send raw ID string in JSON, packet utils handles quoting if needed
          winsArr.push(Math.round((fishPay * Bet * winRatio || 0) * 100) / 100);
          totalWin += fishPay * Bet;

          for (const vv in fishes) {
            const v = fishes[vv];
            if (v && curTime.getTime() - v["tl"] < 20000) {
              const vPay = v["pay"] || 0;
              fidsArr.push(v["sid"]);
              winsArr.push(Math.round((vPay * Bet * winRatio || 0) * 100) / 100);
              totalWin += vPay * Bet;

              fidsCnt--;
              if (fidsCnt <= 0) break;
            }
          }

          const finalScore = Math.round((totalWin * winRatio || 0) * 100) / 100;
          results = {
            bid: bid,
            fid: fidsArr,
            ftypes: [fish["fishView"]],
            success: true,
            die: true,
            score: finalScore,
            income: 0,
            chairId: 0,
            typeBombs: fidsArr,
            pause: [],
            diefids: fidsArr,
            winscore: winsArr,
            cannonlevel: 0,
            fishscore: winsArr,
            pauseTime: 0,
          };
        } else {
          totalWin = (fish["pay"] || 0) * Bet;
          const finalScore = Math.round((totalWin * winRatio || 0) * 100) / 100;

          results = {
            bid: bid,
            fid: [fid],
            ftypes: [fish["fishView"]],
            success: true,
            die: true,
            score: finalScore,
            income: 0,
            chairId: 0,
            typeBombs: [],
            pause: [],
            diefids: [fid],
            winscore: [finalScore],
            cannonlevel: 0,
            fishscore: [finalScore],
            pauseTime: 0,
          };
        }

        const validWin = Number.isFinite(totalWin) ? totalWin : 0;
        // Use optimized payout method
        walletCache.payout(userId, validWin);
        delete fishes[fid];
      } else {
        results = {
          bid: bid,
          fid: [],
          success: false,
          die: false,
          score: 0,
          income: 0,
          chairId: 0,
          diefids: [],
          winscore: [0],
          cannonlevel: 0,
          fishscore: [],
          pauseTime: 0,
        };
      }
    } else {
      results = {
        bid: bid,
        fid: [],
        success: false,
        die: false,
        score: 0,
        income: 0,
        chairId: 0,
        diefids: [],
        winscore: [0],
        cannonlevel: 0,
        fishscore: [],
        pauseTime: 0,
      };
    }

    const endBalance = walletCache.getBalance(userId);
    this.gameBalanceInCents = endBalance;

    const winAmount = Math.round((totalWin || 0) * 10000) / 100;
    const balanceRounded = Math.round((endBalance || 0) * 100) / 100;
    const betRounded = Math.round((allbet || 0) * 100) / 100;
    const rmpCredit = Math.round((endBalance || 0) * 10000) / 100;

    const response: KAOutcomingMessage = {
      answerType: "game.colliderResult",
      Win: winAmount,
      Balance: balanceRounded,
      curBet: betRounded,
      responseView: [4, 0, 0, 0, 6, "game.colliderResult".length],
      msg: {
        player: {
          gender: 0,
          id: `accessKey|USD|${this.system.user?.username}`,
          gold: 0,
          delta: 0,
          gain: 0,
          cost: 0,
          ratio: 0,
          rmpRatioCredit: rmpCredit,
          denom: 0.0,
        },
        result: [results],
      },
      route: "game.colliderResult",
      id: 0,
      type: 3,
    };

    this.FormatAndSendObject(dat, [response], dat.messageView);
  }

  public async EnterRoom(dat: KAMessage) {
    this.gameSettings = { limits: [] };
    this.gameData.BetArr = [];
    this.gameData.slotState = "";
    this.gameData.freeInfo = { count: -1, index: 0 };

    const walletCache = WalletCache.getInstance();
    const userId = this.system.user!.id;
    await walletCache.loadWallet(userId, this.system.sessionToken || undefined);

    const balanceInCents = walletCache.getBalance(userId);
    this.gameBalanceInCents = balanceInCents;

    const curTime = new Date();
    this.gameData.WaveTimeLimit = 120000;
    this.gameData.Bullets = [];
    this.gameData.Fishes = {};
    this.gameData.WaveTime = curTime.getTime();
    this.gameData.CurScene = 0;
    this.gameData.IsGroupFish = 0;
    this.gameData.GamePause = curTime.getTime();

    const query = dat.query as Record<string, unknown> | undefined;
    const level = (query?.["level"] as number) || 0;
    if (level === 0) {
      this.gameData.Bet = 0.01;
      this.gameData.BetCnt = 0;
      this.gameData.BetArr = [0.01, 0.02, 0.03, 0.05, 0.08, 0.1];
    } else if (level === 1) {
      this.gameData.Bet = 0.1;
      this.gameData.BetCnt = 0;
      this.gameData.BetArr = [0.1, 0.2, 0.3, 0.5, 0.8, 1.0];
    } else if (level === 2) {
      this.gameData.Bet = 1;
      this.gameData.BetCnt = 0;
      this.gameData.BetArr = [1, 2, 3, 5, 8, 10];
    }

    // Override
    this.gameData.Bet = 0.01;
    this.gameData.BetCnt = 0;
    this.gameData.BetArr = [
      0.01, 0.02, 0.03, 0.05, 0.08, 0.1, 0.2, 0.3, 0.5, 0.8, 1.0, 2, 3, 5, 8, 10,
    ];

    const fBets = [...this.gameData.BetArr];
    for (let fb = 0; fb < fBets.length; fb++) {
      const betVal = fBets[fb];
      if (betVal !== undefined) {
        fBets[fb] = betVal * 100;
      }
    }

    this.gameData.BetLevel = level;

    const response0: KAOutcomingMessage = {
      answerType: "game.start",
      Balance: balanceInCents,
      curBet: this.gameData.Bet,
      responseView: [4, 0, 0, 0, 6, "game.start".length],
      msg: {
        area: {
          id: "0AB57DB3C77E99746D9E0AE0BF896412",
          scene: 0,
          state: "started",
          pauseTime: 0,
          stage: "normal",
        },
        areaPlayers: [
          {
            areaId: "0AB57DB3C77E99746D9E0AE0BF896412",
            playerId: `accessKey|USD|${this.system.user?.username}`,
            cannonLevel: 0,
            cannonCost: 0,
            cannonMaxLen: 18,
            skin: 1,
            lockTargetId: 0,
            chairId: 0,
          },
        ],
        table: {
          _id: "0AB57DB3C77E99746D9E0AE0BF896412",
          name: "0AB57DB3C77E99746D9E0AE0BF896412",
          hostId: "host",
          serverId: "",
          recycle: false,
          playerIds: [`accessKey|USD|${this.system.user?.username}`, null, null, null],
          chairIds: [`accessKey|USD|${this.system.user?.username}`, null, null, null],
          level: 0,
        },
        players: [
          {
            nickName: this.system.user?.username,
            gender: 1,
            teamId: "",
            gameState: "",
            id: `accessKey|USD|${this.system.user?.username}`,
            areaId: "0AB57DB3C77E99746D9E0AE0BF896412",
            gold: 0,
            delta: 0,
            gain: 0,
            cost: 0,
            ratio: 0,
            rmpRatioCredit: 0,
            denom: 0.0,
          },
        ],
        playerId: `accessKey|USD|${this.system.user?.username}`,
      },
      route: "game.start",
      id: 0,
      type: 3,
    };

    const response1: KAOutcomingMessage = {
      answerType: "",
      responseView: [4, 0, 0, 0, 4, 2],
      data: {
        table: {
          _id: "0AB57DB3C77E99746D9E0AE0BF896412",
          name: "0AB57DB3C77E99746D9E0AE0BF896412",
          hostId: "host",
          serverId: "",
          recycle: false,
          playerIds: [`accessKey|USD|${this.system.user?.username}`, null, null],
          chairIds: [`accessKey|USD|${this.system.user?.username}`, null, null],
          level: 0,
        },
        players: [
          {
            nickName: this.system.user?.username,
            gender: 1,
            teamId: "",
            gameState: "",
            id: `accessKey|USD|${this.system.user?.username}`,
            areaId: "0AB57DB3C77E99746D9E0AE0BF896412",
            gold: 0,
            delta: 0,
            gain: 0,
            cost: 0,
            ratio: 0,
            rmpRatioCredit: 0,
            denom: 0.0,
          },
        ],
        ratio: 1,
        rmpRatioCredit: balanceInCents,
        denom: 0.01,
        roomLevel: level,
        rmpCannonCost: [1, 2, 3, 5, 8, 10, 20, 30, 50, 80, 100, 200, 300, 500, 800, 1000],
      },
      code: 200,
      type: 2,
      id: 2,
    };

    const fishesArr: unknown[] = [];
    const fishes = this.gameData.Fishes as unknown as Record<string, KAFishData>;

    const rfish = GameUtils.RandomInt(12, 35);
    for (let i = 0; i < rfish; i++) {
      const sid = GameUtils.RandomInt(1, 9999999);
      let fishView: string | number = GameUtils.RandomInt(1, 22);

      let state = "solo";
      const stateArr = [
        "solo",
        "solo",
        "solo",
        "solo",
        "solo",
        "solo",
        "solo",
        "solo",
        "solo",
        "solo",
        "bomb",
        "bomb",
        "bomb",
        "flock",
        "flock",
        "flock",
      ];
      GameUtils.ShuffleArray(stateArr);

      if (typeof fishView === "number" && fishView > 18) {
        state = stateArr[0] || "solo";
      }

      if (typeof fishView === "number" && fishView < 10) {
        fishView = "0" + fishView;
      }

      fishes[sid] = {
        fishView: "Fish_" + fishView,
        sid: sid,
        pay: this.fishPay["Fish_" + fishView] || 0,
        tl: curTime.getTime(),
        state: state,
      };

      fishesArr.push({
        areaId: "0AB57DB3C77E99746D9E0AE0BF896412",
        id: sid,
        type: "Fish_" + fishView,
        amount: 1,
        born: 1584296702070,
        alive: GameUtils.RandomInt(5, 10),
        state: "solo",
        path: "bezier_id_" + GameUtils.RandomInt(1, 22),
        index: i,
        score: 1,
        teamid: "none",
        _id: "0AB57DB3C77E99746D9E0AE0BF8964121",
        expired: 1584296782070,
      });
    }

    const response2: KAOutcomingMessage = {
      answerType: "game.onSpawnFishes",
      responseView: [4, 0, 0, 0, 6, "game.onSpawnFishes".length],
      msg: {
        fishes: fishesArr,
      },
    };

    this.FormatAndSendObject(dat, [response0, response1, response2], dat.messageView);
    this.startFishesUpdate(1000);
  }
}

export const Game = AirCombatKA;

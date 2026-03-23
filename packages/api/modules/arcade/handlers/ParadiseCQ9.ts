import type { EventEmitter } from "events";
import { type HitRequest, RTPEngine } from "../services/RTPEngine";
import type { SystemAdapter } from "../services/SystemAdapter";
import { WalletCache } from "../services/WalletCache";
import { MemoryStream, ProtocolBuilder } from "../utils/PacketUtils";
import { type ArcadeMessage, BaseHandler, type GameData } from "./BaseHandler";

interface CQ9JsonPayload {
  route?: string;
  sessionId?: number;
  body?: {
    FishIDs?: number[];
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export class ParadiseCQ9 extends BaseHandler {
  private fishPay: Record<string, number[]> = {};
  private fishDamage: Record<string, number[]> = {};

  constructor(emitter: EventEmitter, system: SystemAdapter) {
    super(emitter, system);
    this.initializeFishData();
  }

  private initializeFishData() {
    // Ported from ParadiseCQ9.js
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
    this.fishPay["Fish_101"] = [500, 500];

    // Default damage (Health)
    this.fishDamage["Fish_1"] = [1, 2];
    // ... (Simplified for now, RTPEngine handles kill prob)
  }

  protected getInitialGameData(): GameData {
    return {
      Bet: 1,
      BetCnt: 0,
      BetArr: [1, 2, 3, 5, 10],
      BetLevel: 0,
      GamePause: 0,
      WaveTime: 0,
      WaveTimeLimit: 0,
      CurScene: 0,
      IsGroupFish: 0,
      Fishes: [],
      Bullets: [],
    };
  }

  protected fishesUpdate(): void {
    // TODO: Implement fish movement/spawning logic
  }

  // Override incomingDataHandler if needed, but BaseHandler's version is fine (pushes to stack)
  // We handle the parsing in handleMessage

  private sessionId: number = 0;

  public async handleMessage(data: ArcadeMessage) {
    console.log(`[ParadiseCQ9] handleMessage called`);
    let gameCommand = "";
    let jsn: CQ9JsonPayload = {};

    // Handle JSON Handshake
    if (data.json) {
      console.log(`[ParadiseCQ9] Handling JSON Handshake:`, data.json);
      const jsonData = data.json as CQ9JsonPayload;
      if (jsonData.sessionId) {
        this.sessionId = jsonData.sessionId;
      }
      // Original code does NOT send a response here.
      // We just capture the sessionId for the Login response later.
      return;
    }

    try {
      const t = new MemoryStream();
      // data is { fullRequest: Uint8Array } pushed by CQ9Player
      if (data.fullRequest) {
        t.initialBuffer(data.fullRequest);
        const cmd = ProtocolBuilder.Decode_ToInt(t); // 10003 or 0
        const subCmd = ProtocolBuilder.Decode_ToByte(t);

        console.log(`[ParadiseCQ9] Cmd=${cmd}, SubCmd=${subCmd}`);

        if (cmd === 10003) {
          const jsnStr = ProtocolBuilder.Decode_ToString(t);
          console.log(`[ParadiseCQ9] JSON=${jsnStr}`);
          jsn = JSON.parse(jsnStr) as CQ9JsonPayload;
          gameCommand = jsn.route || "";
        } else if (cmd === 0) {
          gameCommand = "login";
        }
      }
    } catch (e: unknown) {
      console.error("Protocol Error:", e);
      return;
    }

    console.log(`[ParadiseCQ9] Route=${gameCommand}`);

    switch (gameCommand) {
      case "login":
        await this.Login(data);
        break;
      case "fish.hit":
        await this.Hit(jsn);
        break;
      case "fish.bet": // Fire
        await this.Fire(jsn);
        break;
      case "fish.joinroom":
        await this.EnterRoom(jsn);
        break;
      // ... Add other cases as needed
    }
  }

  public async Login(_dat: ArcadeMessage) {
    const walletCache = WalletCache.getInstance();
    const userId = this.system.user!.id;
    await walletCache.loadWallet(userId, this.system.sessionToken || undefined);

    const balance = walletCache.getBalance(userId);
    this.gameBalanceInCents = balance;

    // Send Login Response (Binary)
    const response = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response, 0);
    ProtocolBuilder.Encode_FromByte(response, 1);
    ProtocolBuilder.Encode_FromByte(response, 1);
    console.log(this.system.user?.username);
    console.log(this.system.user?.id);

    const param = JSON.stringify({
      Currency: "USD",
      DealerID: 21923,
      UserID: this.sessionId || this.system.user?.id, // Use sessionId if available
      UserName: this.system.user?.username,
    });
    ProtocolBuilder.Encode_FromString(response, param);
    this.emitter.emit("outcomingMessage", response.getData(), false);

    // Second packet
    const response2 = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response2, 0);
    ProtocolBuilder.Encode_FromByte(response2, 2);
    ProtocolBuilder.Encode_FromByte(response2, 1);
    ProtocolBuilder.Encode_FromInt(response2, 10003);
    this.emitter.emit("outcomingMessage", response2.getData(), false);

    // Third packet (Game Config)
    const response3 = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response3, 10003);
    ProtocolBuilder.Encode_FromByte(response3, 1); // SubCmd is Byte
    const config = JSON.stringify({
      code: 200,
      route: "fish.first",
      sys: {
        dict: { "fish.bet": 3, "fish.hit": 4 },
        heartbeat: 30,
        version: "2.0.19",
      },
    });
    ProtocolBuilder.Encode_FromString(response3, config);
    this.emitter.emit("outcomingMessage", response3.getData(), false);
  }

  public async EnterRoom(_dat: CQ9JsonPayload) {
    console.log(`[ParadiseCQ9] EnterRoom called`);
    const response = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response, 10003);
    ProtocolBuilder.Encode_FromByte(response, 4); // SubCmd is Byte
    const body = JSON.stringify({
      body: {
        Balance: [this.gameBalanceInCents],
        PlayerID: this.system.user?.username,
        StartTime: Date.now(),
      },
      compressRoute: 1,
      id: 0,
      route: "fish.joinroom",
      type: 4,
    });
    ProtocolBuilder.Encode_FromString(response, body);
    this.emitter.emit("outcomingMessage", response.getData(), false);
  }

  public async Fire(_dat: CQ9JsonPayload) {
    // dat is the JSON payload
    // "body":{"Balance":"...","BetSerial":2,"BuffTypes":[],"ClientData":"...","PlayerID":"..."}
    // But wait, the JS code parsed ClientData to get x, y.
    // And it updated staticBalance.

    const walletCache = WalletCache.getInstance();
    const userId = this.system.user!.id;

    // In this game, 'Fire' comes as 'fish.bet' route?
    // JS: _self.gameData.CurrentBet = dat.data.PlayerBetMultiples[0];
    // Wait, the JS code for Fire (line 374) parses dat.data.ClientData.
    // And it sends back 'fish.bet'.

    // Let's assume dat contains the bet info.
    // For now, just deduct a default bet or parse it if possible.
    // The JS code is a bit messy with 'dat.data'.

    const bet = 1; // Default for now
    walletCache.wager(userId, bet);

    const balance = walletCache.getBalance(userId);
    this.gameBalanceInCents = balance;

    const response = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response, 10003);
    ProtocolBuilder.Encode_FromByte(response, 3); // SubCmd is Byte (3 for fish.bet)
    const body = JSON.stringify({
      body: {
        Balance: this.gameBalanceInCents,
        BetSerial: 2, // Dummy
        PlayerID: this.system.user?.username,
      },
      compressRoute: 1,
      id: 0,
      route: "fish.bet",
      type: 4,
    });
    ProtocolBuilder.Encode_FromString(response, body);
    this.emitter.emit("outcomingMessage", response.getData(), false);
  }

  public ClearGameData() {
    this.clearGameData();
  }

  public async Hit(jsn: CQ9JsonPayload) {
    if (!jsn || !jsn.body) return;
    const walletCache = WalletCache.getInstance();
    const userId = this.system.user!.id;
    const balance = walletCache.getBalance(userId);

    console.log(`[ParadiseCQ9] Hit: User=${userId}, Balance=${balance}`);

    const fishIds = (jsn.body.FishIDs as number[]) || [];
    let totalWin = 0;
    const winsArr: { fish_id: number; kill: number; prize: number }[] = [];
    const bet = 1; // Default bet for now

    for (const fishId of fishIds) {
      const fishType = `Fish_${fishId}`;
      const payData = this.fishPay[fishType];

      if (!payData) {
        console.warn(`Missing pay data for ${fishType}`);
        continue;
      }

      const multiplier = payData[0]; // Min multiplier

      const hitRequest: HitRequest = {
        bet: bet,
        fishConfig: {
          id: String(fishId),
          multiplier: multiplier as number,
          hitClass: "INSTANT",
        },
        rtpConfig: { targetRtp: 0.96, volatility: "MEDIUM" },
        bankState: { currentBalance: balance },
      };

      const result = RTPEngine.resolveHit(hitRequest);
      console.log(
        `[ParadiseCQ9] Fish=${fishId}, Mult=${multiplier}, Killed=${result.killed}, Win=${result.winAmount}`,
      );

      if (result.killed) {
        totalWin += result.winAmount;
        winsArr.push({
          fish_id: fishId,
          kill: 1,
          prize: result.winAmount,
        });
      }
    }

    if (totalWin > 0) {
      walletCache.payout(userId, totalWin);
      this.gameBalanceInCents += totalWin;
    }
    this.gameBalanceInCents = walletCache.getBalance(userId);

    // Send Response
    const response = new MemoryStream();
    ProtocolBuilder.Encode_FromInt(response, 10003);
    ProtocolBuilder.Encode_FromByte(response, 4); // SubCmd is Byte

    // Correcting body construction:
    const realBody = {
      body: {
        Balance: this.gameBalanceInCents,
        FishWin: winsArr.map((w) => ({
          FishId: w.fish_id,
          KillBy: 0,
          Prize: w.prize,
          TypeId: w.fish_id,
        })),
        PlayerID: this.system.user?.username,
      },
      compressRoute: 1,
      id: 0,
      route: "fish.hit",
      type: 4,
    };

    ProtocolBuilder.Encode_FromString(response, JSON.stringify(realBody));
    this.emitter.emit("outcomingMessage", response.getData(), false);
  }
}

export const Game = ParadiseCQ9;

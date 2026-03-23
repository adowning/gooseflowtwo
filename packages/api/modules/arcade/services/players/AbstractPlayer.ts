import { env } from "@cashflow/core/config/server.env";
import type { ServerWebSocket } from "bun";
import { EventEmitter } from "events";
import fs from "fs";
import path from "path";
import type { ArcadeMessage, BaseHandler } from "../../handlers/BaseHandler";
import { PacketUtils } from "../../utils/PacketUtils";
import { SystemAdapter } from "../SystemAdapter";

// Config loaded from validated server env and local arcade_config.json
export const ServerConfig = (() => {
  try {
    const configPath = path.resolve("./arcade_config.json");
    if (fs.existsSync(configPath)) {
      return JSON.parse(fs.readFileSync(configPath, "utf8"));
    }
    // Fallback or dev defaults
    return {
      port: "8080/tcp",
      timezone: "UTC",
      host: "localhost",
      prefix: "http://",
      ssl: false,
    };
  } catch {
    console.warn("Could not load arcade_config.json, using defaults.");
    return {
      port: "8080/tcp",
      timezone: "UTC",
    };
  }
})();

export abstract class AbstractPlayer {
  public ws: ServerWebSocket<unknown>;
  public emitter: EventEmitter;

  public modUtils: typeof PacketUtils | null; // Using PacketUtils via loose typing for legacy compat
  public modSystem: SystemAdapter | null;
  public gameController: BaseHandler | null = null;
  public sessionStorage: unknown[] = [];
  public serverStorage: unknown[] = [];
  public gameName: string | null = null;
  public session: string | null = null;
  protected firstRequest: unknown[] = [];

  constructor(ws: ServerWebSocket<unknown>) {
    this.ws = ws;
    this.emitter = new EventEmitter();

    // Use PacketUtils as the bridge for legacy game logic
    this.modUtils = PacketUtils;

    this.modSystem = new SystemAdapter(
      this.emitter,
      this.sessionStorage,
      this.serverStorage,
      this.modUtils,
      new EventEmitter(), // Dummy DB Queue
      ServerConfig.timezone,
    );

    this.setupCommonEvents();
  }

  protected setupCommonEvents() {
    this.emitter.on(
      "outcomingMessage",
      (dataStr: string | ArrayBuffer, isBArr: boolean = false) => {
        if (this.ws.readyState === 1) {
          const dataToSend = isBArr ? PacketUtils.EncodeMessage(dataStr as string) : dataStr;
          this.ws.send(dataToSend);
        }
      },
    );

    this.emitter.on("Log", (advr = "") => {
      if (env.NODE_ENV === "development") console.log("Log", advr);
    });

    this.emitter.on("Error", (eMsg: string) => {
      console.error("Player Error:", eMsg);
      this.emitter.emit(
        "outcomingMessage",
        JSON.stringify({
          responseEvent: "error",
          responseType: "",
          serverResponse: eMsg,
        }),
      );
    });

    this.emitter.on("CloseSocket", () => {
      this.ws.close();
    });

    // Legacy "IncomingMessage" event is still useful for routing data to Game Controller
    this.emitter.on("IncomingMessage", (data: unknown) => {
      if (this.gameController) {
        this.gameController.IncomingDataHandler(data as ArcadeMessage);
      } else {
        // If message arrives before game is loaded, queue it
        this.firstRequest.push(data);
      }
    });
  }

  /**
   * Called by WebSocketServer immediately after connection open
   */
  public async start() {
    if (!this.modSystem || !this.modSystem.gameName) {
      console.error("Cannot start player: No Game Name set.");
      this.ws.close();
      return;
    }

    console.log(
      `[Player] Starting Game: ${this.modSystem.gameName} for User: ${this.modSystem.userId}`,
    );

    try {
      // Dynamic load of the legacy game logic
      let gameName = this.modSystem.gameName;
      if (gameName === "SpaceKatKA") gameName = "SpaceCatKA";

      const gamePath = __dirname + "/../../handlers/" + gameName;
      const gct = await import(gamePath);

      // Instantiate the game — handlers export the class by name (e.g. SpaceCatKA),
      // not as "Game", so we resolve the constructor dynamically
      const GameClass =
        gct.Game ||
        gct[gameName] ||
        Object.values(gct).find(
          (v: unknown) => typeof v === "function" && (v as Function).prototype,
        );
      if (!GameClass) {
        throw new Error(`No game class found in module: ${gamePath}`);
      }
      this.gameController = new GameClass(this.emitter, this.modSystem, this.modUtils);

      // Process any queued messages
      const count = this.firstRequest.length;
      for (let i = 0; i < count; i++) {
        const sM = this.firstRequest.shift();
        if (this.gameController) {
          // @ts-expect-error
          await this.gameController.IncomingDataHandler(sM);
        }
      }
    } catch (e) {
      console.error("Error loading game controller:", e);
      this.ws.close();
    }
  }

  public cleanup() {
    try {
      if (this.modSystem) this.modSystem.EndConnection();
      //   if (this.gameController) this.gameController.ClearGameData()
      this.emitter.removeAllListeners();
      if (this.modSystem) this.modSystem.ClearTicker();
      this.gameController = null;
      this.modSystem = null;
      this.modUtils = null;
    } catch (e) {
      console.error("Error during cleanup", e);
    }
    console.log("Player Disconnected");
  }

  public abstract handleMessage(message: ArrayBuffer | string): Promise<void>;
}

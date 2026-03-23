import { PacketUtils } from "../../utils/PacketUtils.js";
import { AbstractPlayer, ServerConfig } from "./AbstractPlayer.js";

export class KAPlayer extends AbstractPlayer {
  private MessageId: number = 0;

  public async handleMessage(message: ArrayBuffer | string) {
    // KA protocol expects raw ArrayBuffer mostly
    let messageView: Int8Array;
    let msgStr: string;

    if (typeof message === "string") {
      // Should not happen in Bun websocket binary mode usually, but safety check
      msgStr = message;
      messageView = new Int8Array(PacketUtils.EncodeMessage(message));
    } else {
      messageView = new Int8Array(message);
      msgStr = PacketUtils.DecodeMessage(message);
    }

    // console.log('---[KAPlayer:MSG_IN]---');
    // console.log(`[KAPlayer] Content: ${msgStr.substring(0, 100)}${msgStr.length > 100 ? '...' : ''}`);
    // console.log('-----------------------');

    // Heartbeat / Handshake check (Legacy Logic)
    if (
      msgStr.length === 4 &&
      messageView[1] === 0 &&
      messageView[2] === 0 &&
      messageView[3] === 0
    ) {
      const response = new ArrayBuffer(4);
      const bufView = new Int8Array(response);
      bufView[0] = 3;
      bufView[1] = 0;
      bufView[2] = 0;
      bufView[3] = 0;
      this.ws.send(response);
      return;
    }

    // Check for specific JSON handshake (AirCombat/KingOctopus style)
    if (msgStr.includes('"sys"')) {
      try {
        const data = this.responseHandler(msgStr);
        if (data.sys) {
          if (data.sys) {
            console.log("[KAPlayer] Handling SYS Handshake");
            const jsonStr = JSON.stringify({
              code: 200,
              sys: {
                type: "js-websocket",
                version: "0.0.1",
                rsa: {},
              },
            });
            // Encode string to bytes first (using TextEncoder for proper UTF-8)
            const body = new TextEncoder().encode(jsonStr);
            // TYPE_HANDSHAKE = 1
            const response = PacketUtils.EncodePackage(1, body);
            this.ws.send(response);
            this.MessageId++;
            return;
          }
        }
      } catch {}
    }

    // Initial Handshake response
    if (this.MessageId === 0) {
      // KingOctopusKA uses plain JSON, so we skip the binary handshake
      if (this.modSystem?.gameName === "KingOctopusKA") {
        // Do nothing here, let it fall through to JSON parsing
      } else {
        console.log("sending heartbeat");
        const response = PacketUtils.EncodeMessage('...#{"code":200,"sys":{"heartbeat":30}}');
        const responseView = new Int8Array(response);
        responseView[0] = 1;
        responseView[1] = 0;
        responseView[2] = 0;
        this.ws.send(response);
        this.MessageId++;
        return;
      }
    }

    let incomingMess: Record<string, unknown>;
    let incomingCookie: Record<string, string>;

    try {
      incomingMess = this.responseHandler(msgStr);
      console.log(incomingMess.action);
      incomingCookie = PacketUtils.CookieParse(incomingMess.cookie as string);
      incomingMess.fullRequest = message;
      this.gameName = incomingMess.gameName as string;
      this.session = incomingCookie["laravel_session"] || null;
      // wsLogger.logIncoming(message, { parsed: msgStr, action: incomingMess.action }, incomingMess.action);
    } catch {
      this.emitter.emit("Error", "MessageParseError");
      return;
    }

    if (this.modSystem && !this.modSystem.userId && this.firstRequest.length > 0) {
      console.log("modsystem not read pushing to que");
      this.firstRequest.push(incomingMess);
      return;
    }

    if (this.modSystem && !this.modSystem.userId) {
      if (!incomingCookie || !incomingCookie["laravel_session"]) {
        this.emitter.emit("Error", "InvalidSession");
      } else {
        if (!incomingMess.gameName) {
          incomingMess.gameName = "FishHunterKA";
        }
        console.log("modsystem not read pushing to que");

        this.firstRequest.push(incomingMess);

        const gameUrl =
          ServerConfig.prefix +
          ServerConfig.host +
          "/game/" +
          (incomingMess.gameName as string) +
          "/server?sessionId=" +
          (incomingMess.sessionId as string);
        this.modSystem.gameName = incomingMess.gameName as string;
        this.emitter.emit("GetAuth", incomingMess.cookie, gameUrl, incomingMess.sessionId);
      }
    } else if (this.modSystem && !this.modSystem.gameName) {
      this.emitter.emit("Error", "InvalidGame");
    } else {
      incomingMess.messageView = messageView;
      this.emitter.emit("IncomingMessage", incomingMess);
    }
  }

  private responseHandler(msg: string): Record<string, unknown> {
    let cMsg = "";
    const wf = msg.indexOf('{"');
    if (wf !== -1) {
      cMsg = msg.substring(wf, msg.length);
    }
    return JSON.parse(cMsg);
  }
}

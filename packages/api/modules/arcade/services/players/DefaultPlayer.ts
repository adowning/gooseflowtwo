import { PacketUtils } from "../../utils/PacketUtils.js";
import { AbstractPlayer, ServerConfig } from "./AbstractPlayer.js";

export class DefaultPlayer extends AbstractPlayer {
  public async handleMessage(message: ArrayBuffer | string) {
    let incomingMess: Record<string, unknown> = {};
    let incomingCookie: Record<string, string> = {};

    // Complex legacy parsing logic preserved
    try {
      // If string, try handling split logic
      let msgStr =
        typeof message === "string" ? message : PacketUtils.DecodeMessage(message as ArrayBuffer);

      try {
        const tmp_r = msgStr.split(": ::");
        if (tmp_r[1] !== undefined) {
          msgStr = tmp_r[1];
        }
      } catch {}

      try {
        const splitResult = msgStr.split(":::");
        const messageToParse =
          splitResult.length > 1 && splitResult[1] !== undefined
            ? splitResult[1]
            : splitResult[0] || "";
        if (messageToParse) {
          incomingMess = JSON.parse(messageToParse);
        } else {
          // Handle empty message case
          incomingMess = {};
        }
        incomingCookie = PacketUtils.CookieParse(incomingMess.cookie as string);
      } catch {
        try {
          incomingMess = JSON.parse(msgStr);
          incomingCookie = PacketUtils.CookieParse(incomingMess.cookie as string);
        } catch {
          try {
            const decoded = PacketUtils.DecodeMessage(message as ArrayBuffer);
            incomingMess = JSON.parse(decoded);
            incomingCookie = PacketUtils.CookieParse(incomingMess.cookie as string);
          } catch {
            // Final fallback for OceanKing/LuckyFishing special cases
            incomingMess = { fullRequest: msgStr };
            // Usually implies a binary protocol or specific game logic
          }
        }
      }
    } catch {
      console.error("Message Parsing Fatal Error");
      return;
    }

    /* ----------------------- */
    /* Logic flow from Legacy */
    /* ----------------------- */

    if (this.modSystem && !this.modSystem.userId && this.firstRequest.length > 0) {
      this.firstRequest.push(incomingMess);
      return;
    }

    if (this.modSystem && !this.modSystem.userId) {
      if (!incomingCookie || !incomingCookie["laravel_session"]) {
        this.emitter.emit("Error", "InvalidSession");
      } else {
        this.firstRequest.push(incomingMess);

        // Construct Game URL for Auth
        const gameUrl =
          ServerConfig.prefix +
          ServerConfig.host +
          "/game/" +
          (incomingMess.gameName as string) +
          "/server?sessionId=" +
          (incomingMess.sessionId as string);
        this.modSystem.gameName = incomingMess.gameName as string;

        this.emitter.emit(
          "GetAuth",
          incomingMess.cookie as string,
          gameUrl,
          incomingMess.sessionId as string,
        );
      }
    } else if (this.modSystem && !this.modSystem.gameName) {
      this.emitter.emit("Error", "InvalidGame");
    } else {
      if (this.gameController) {
        // await this.gameController.IncomingDataHandler(incomingMess);
      }
    }
  }
}

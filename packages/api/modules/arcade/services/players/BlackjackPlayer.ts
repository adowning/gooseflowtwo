import { AbstractPlayer } from "./AbstractPlayer";

export class BlackjackPlayer extends AbstractPlayer {
  public async handleMessage(message: ArrayBuffer | string): Promise<void> {
    let data: Record<string, unknown>;

    try {
      if (typeof message === "string") {
        data = JSON.parse(message);
      } else {
        // Convert ArrayBuffer to string
        const decoder = new TextDecoder();
        data = JSON.parse(decoder.decode(message));
      }
    } catch (e) {
      console.error("[BlackjackPlayer] Failed to parse message:", e);
      this.emitter.emit("Error", "InvalidMessageFormat");
      return;
    }

    // Handle handshake/auth on first message
    if (this.modSystem && !this.modSystem.userId) {
      if (!data.sessionId) {
        this.emitter.emit("Error", "InvalidSession");
        return;
      }

      if (!data.gameName) {
        data.gameName = "Blackjack";
      }

      this.modSystem.gameName = data.gameName as string;
      this.emitter.emit("GetAuth", (data.cookie as string) || "", "", data.sessionId);

      // Queue message for after auth
      this.firstRequest.push(data);
      return;
    }

    // Route message to game controller
    if (this.modSystem) {
      data.gameName = this.modSystem.gameName;
      this.emitter.emit("IncomingMessage", data);
    }
  }
}

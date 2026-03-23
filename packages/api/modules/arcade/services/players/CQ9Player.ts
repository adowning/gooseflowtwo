import { AbstractPlayer } from "./AbstractPlayer.js";

export class CQ9Player extends AbstractPlayer {
  public async handleMessage(message: ArrayBuffer | string) {
    // CQ9 uses binary protocol
    // Bun sends Buffer (Uint8Array) for binary messages
    let buffer: Uint8Array;

    // Check for JSON Handshake
    if (typeof message === "string" && message.trim().startsWith("{")) {
      try {
        const json = JSON.parse(message);
        console.log(`[CQ9Player] Received JSON message:`, json);
        if (this.gameController) {
          await this.gameController.IncomingDataHandler({ json: json });
        } else {
          this.firstRequest.push({ json: json });
        }
        return;
      } catch (e) {
        console.warn(
          "[CQ9Player] Failed to parse string message as JSON, treating as binary/text",
          e,
        );
      }
    }

    if (typeof message === "string") {
      // Should not happen for main game loop, but maybe for some text frames?
      buffer = new TextEncoder().encode(message);
    } else if (message instanceof ArrayBuffer) {
      buffer = new Uint8Array(message);
    } else if (ArrayBuffer.isView(message)) {
      // Handle Buffer/Uint8Array if passed despite type signature
      const view = message as ArrayBufferView;
      buffer = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    } else {
      console.error("Unknown message type:", typeof message);
      return;
    }

    // Pass to Game Controller
    if (this.gameController) {
      console.log(`[CQ9Player] Forwarding ${buffer.length} bytes to GameController`);
      // Wrap in object expected by ParadiseCQ9 IncomingDataHandler
      // It expects { fullRequest: Uint8Array }
      await this.gameController.IncomingDataHandler({ fullRequest: buffer });
    } else {
      // Queue it?
      // AbstractPlayer queues 'incomingMess' which is usually parsed JSON.
      // But here we have binary.
      // Let's queue the raw wrapper.
      this.firstRequest.push({ fullRequest: buffer });
    }
  }
}

/** biome-ignore-all lint/complexity/noStaticOnlyClass: fuck that shit */
// Porting the Utils.js logic required for packet decoding
// to ensure type safety and separation of concerns.

import type { NormalizedAuth, NormalizedFire, NormalizedHit, NormalizedInbound, NormalizedJoinRoom, NormalizedLeaveRoom, NormalizedPing } from "../../arcade/engine/types";

export class PacketUtils {
  private constructor() { }

  static EncodeMessage(str: string): ArrayBuffer {
    const buf = new ArrayBuffer(str.length * 1);
    const bufView = new Uint8Array(buf);
    for (let i = 0, strLen = str.length; i < strLen; i++) {
      bufView[i] = str.charCodeAt(i);
    }
    return buf;
  }
  static EncodePackage(type: number, body: Uint8Array): Uint8Array {
    const length = body.length;
    // allocUnsafe is faster for temporary buffers we immediately overwrite
    const result = Buffer.allocUnsafe(4 + length);

    result[0] = type & 0xff;
    result[1] = (length >> 16) & 0xff;
    result[2] = (length >> 8) & 0xff;
    result[3] = length & 0xff;

    result.set(body, 4);
    return result;
  }

  static DecodeMessage(arrayBuffer: ArrayBuffer): string {
    let result = "";
    let i = 0;
    let c = 0;
    let c2 = 0;
    let c3 = 0;

    const data = new Uint8Array(arrayBuffer);

    // Skip BOM
    if (data.length >= 3 && data[0] === 0xef && data[1] === 0xbb && data[2] === 0xbf) {
      i = 3;
    }

    while (i < data.length) {
      c = data[i] ?? 0;

      if (c < 128) {
        result += String.fromCharCode(c);
        i++;
      } else if (c > 191 && c < 224) {
        if (i + 1 >= data.length) break; // Truncated
        c2 = data[i + 1] ?? 0;
        result += String.fromCharCode(((c & 31) << 6) | (c2 & 63));
        i += 2;
      } else {
        if (i + 2 >= data.length) break; // Truncated
        c2 = data[i + 1] ?? 0;
        c3 = data[i + 2] ?? 0;
        result += String.fromCharCode(((c & 15) << 12) | ((c2 & 63) << 6) | (c3 & 63));
        i += 3;
      }
    }
    return result;
  }

  static CookieParse(cStr: string): Record<string, string> {
    const CArr: Record<string, string> = {};
    if (!cStr) return CArr;

    const tmpCArr = cStr.split(";");
    for (let i = 0; i < tmpCArr.length; i++) {
      const entry = tmpCArr[i];
      if (!entry) continue;
      const parts = entry.split("=");
      if (parts.length >= 2) {
        const key = (parts[0] ?? "").replace(/ +/g, " ").trim();
        CArr[key] = parts[1] ?? "";
      }
    }
    return CArr;
  }
}

export const packetUtils = PacketUtils;

// Helper classes for Binary Protocol
export class MemoryStream {
  buffer: Buffer = Buffer.alloc(0);
  position = 0;

  concatenate(data: Buffer | number[] | Uint8Array) {
    const bufToAppend = Buffer.isBuffer(data) ? data : Buffer.from(data);
    this.buffer = Buffer.concat([this.buffer, bufToAppend]);
    this.position = this.buffer.length - 1;
  }

  initialBuffer(data: Buffer | number[] | Uint8Array) {
    this.buffer = Buffer.isBuffer(data) ? data : Buffer.from(data);
    this.position = 0;
  }

  getData(): Buffer {
    return this.buffer;
  }

  getPosition(): number {
    return this.position;
  }

  setPosition(pos: number) {
    this.position = pos;
  }

  getLength(): number {
    return this.buffer.length;
  }
}

export class ProtocolBuilder {
  static Encode_FromBool(stream: MemoryStream, value: boolean) {
    const buf = Buffer.alloc(1);
    buf.writeUInt8(value ? 1 : 0);
    stream.concatenate(buf);
  }

  static Encode_FromByte(stream: MemoryStream, value: number) {
    const buf = Buffer.alloc(1);
    buf.writeUInt8(value);
    stream.concatenate(buf);
  }

  static Encode_FromShort(stream: MemoryStream, value: number) {
    const buf = Buffer.alloc(2);
    buf.writeInt16LE(value);
    stream.concatenate(buf);
  }

  static Encode_FromUShort(stream: MemoryStream, value: number) {
    const buf = Buffer.alloc(2);
    buf.writeUInt16LE(value);
    stream.concatenate(buf);
  }

  static Encode_FromInt(stream: MemoryStream, value: number) {
    const buf = Buffer.alloc(4);
    buf.writeInt32LE(value);
    stream.concatenate(buf);
  }

  static Encode_FromInt64(stream: MemoryStream, value: number) {
    // JS numbers are doubles (53 bits integer precision).
    // For game balance (cents), it fits in 53 bits.
    // We can use BigInt64 if available, or write two 32-bit ints.
    // The original JS used a custom encoder. Standard LE Int64:
    const buf = Buffer.alloc(8);
    buf.writeBigInt64LE(BigInt(Math.round(value)));
    stream.concatenate(buf);
  }

  static Encode_FromDouble(stream: MemoryStream, value: number) {
    const buf = Buffer.alloc(8);
    buf.writeDoubleLE(value);
    stream.concatenate(buf);
  }

  static Encode_FromString(stream: MemoryStream, value: string) {
    const strBuf = Buffer.from(value, "utf8"); // UTF-8 encoding
    ProtocolBuilder.Encode_FromInt(stream, strBuf.length);
    stream.concatenate(strBuf);
  }

  static Decode_ToBool(stream: MemoryStream): boolean {
    return ProtocolBuilder.Decode_ToByte(stream) > 0;
  }

  static Decode_ToByte(stream: MemoryStream): number {
    const buf = stream.getData();
    const val = buf.readUInt8(stream.getPosition());
    stream.setPosition(stream.getPosition() + 1);
    return val;
  }

  static Decode_ToShort(stream: MemoryStream): number {
    const buf = stream.getData();
    const val = buf.readInt16LE(stream.getPosition());
    stream.setPosition(stream.getPosition() + 2);
    return val;
  }

  static Decode_ToInt(stream: MemoryStream): number {
    const buf = stream.getData();
    const val = buf.readInt32LE(stream.getPosition());
    stream.setPosition(stream.getPosition() + 4);
    return val;
  }

  static Decode_ToDouble(stream: MemoryStream): number {
    const buf = stream.getData();
    const val = buf.readDoubleLE(stream.getPosition());
    stream.setPosition(stream.getPosition() + 8);
    return val;
  }

  static Decode_ToString(stream: MemoryStream): string {
    const len = ProtocolBuilder.Decode_ToInt(stream);
    const buf = stream.getData();
    const str = buf.toString("utf8", stream.getPosition(), stream.getPosition() + len);
    stream.setPosition(stream.getPosition() + len);
    return str;
  }
}
export const checkHeartBeat = (messageView: Int8Array, msgStr: string, ws: { send: (data: ArrayBuffer | Uint8Array) => void }): boolean => {

  // KA protocol expects raw ArrayBuffer mostly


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
    ws.send(response);
    // return { 'heartbeat': null }
  }

  // Check for specific JSON handshake (AirCombat/KingOctopus style)
  if (msgStr.includes('"sys"')) {
    try {
      const data = responseHandler(msgStr);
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
          const response = packetUtils.EncodePackage(1, body);
          // this.ws.send(response);
          // this.MessageId++;
          ws.send(response);
          return false
          // return { 'handshake': null }
        }
      }
    } catch { return true }
  }
  return true
}
export const handleHandshake = (ws: { send: (data: ArrayBuffer | Uint8Array) => void }, gameName: string): boolean => {


  // Initial Handshake response
  // KingOctopusKA uses plain JSON, so we skip the binary handshake
  if (gameName === "KingOctopusKA") {
    // Do nothing here, let it fall through to JSON parsing
    return true
  } else {
    console.log("sending heartbeat");
    const response = PacketUtils.EncodeMessage('...#{"code":200,"sys":{"heartbeat":30}}');
    const responseView = new Int8Array(response);
    responseView[0] = 1;
    responseView[1] = 0;
    responseView[2] = 0;
    ws.send(response);

    return false
  }
}

export function decodeKA(raw: string): NormalizedInbound | null {
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  switch (data.action) {
case "heart":
    return {
      type: "ping",
      userId: "",
      clientTime: Number((data as { client_time?: unknown })?.client_time ?? Date.now()),
    } satisfies NormalizedPing;
  case "connector.accountHandler.twLogin": {
    const authData = data as { accessCode?: unknown; gameId?: unknown };
    return {
      type: "auth",
      userId: String(authData.accessCode ?? ""),
      gameId: String(authData.gameId ?? ""),
    } satisfies NormalizedAuth;
  }
  case "playerControl.tableHandler.searchTableAndJoin": {
    const joinData = data as { board_id?: number; seat?: number };
    const boardId = joinData.board_id ?? 0;
    return {
      type: "join",
      userId: "", // Handler fills from session
      roomType: boardId,
      pos: joinData.seat,
    } satisfies NormalizedJoinRoom;
  }
    case "connector.accountHandler.onPingBalance":
      return {
        type: "balance",
        userId: "", // Handler fills this in from session
      };
case "fishHunter.areaHandler.onFire": {
    const fireData = data as { bullet?: { bullet_id?: number; bet?: number; x?: number; target_serial?: number } };
    const bullet = fireData.bullet;
    if (!bullet) return null;
    return {
      type: "fire",
      userId: "",
      bulletId: bullet.bullet_id ?? 0,
      bet: Number(bullet.bet ?? 0),
      angle: Number(bullet.x ?? 0), // NetGame sends angle as x coord
      lockFishId: bullet.target_serial,
    } satisfies NormalizedFire;
  }
case "playerControl.areaHandler.onCollider": {
    const hitData = data as { request?: { targets?: { serial: unknown }[]; bullet_id?: number } };
    const targets = hitData.request?.targets;
    const fishSerials: string[] = [];
    if (Array.isArray(targets)) {
      for (const t of targets) {
        fishSerials.push(String(t.serial));
      }
    }
    return {
      type: "hit",
      userId: "",
      bulletId: hitData.request?.bullet_id ?? 0,
      fishSerials,
    } satisfies NormalizedHit;
  }
    case "areaFishControl.fishHandler.fetchFishInfo":
      return null;
    case "fishHunter.areaHandler.onUpdateCannon":
      return null;
    case "playerControl.tableHandler.leaveTable":
      return {
        type: "leave",
        userId: "",
      } satisfies NormalizedLeaveRoom;
    default:
      return null;
  }
}
// let incomingMess: Record<string, unknown>;
// let incomingCookie: Record<string, string>;

// try {
//   incomingMess = this.responseHandler(msgStr);
//   console.log(incomingMess.action);
//   incomingCookie = PacketUtils.CookieParse(incomingMess.cookie as string);
//   incomingMess.fullRequest = message;
//   this.gameName = incomingMess.gameName as string;
//   this.session = incomingCookie["laravel_session"] || null;
//   // wsLogger.logIncoming(message, { parsed: msgStr, action: incomingMess.action }, incomingMess.action);
// } catch {
//   this.emitter.emit("Error", "MessageParseError");
//   return;
// }

// if (this.modSystem && !this.modSystem.userId && this.firstRequest.length > 0) {
//   console.log("modsystem not read pushing to que");
//   this.firstRequest.push(incomingMess);
//   return;
// }

// if (this.modSystem && !this.modSystem.userId) {
//   if (!incomingCookie || !incomingCookie["laravel_session"]) {
//     this.emitter.emit("Error", "InvalidSession");
//   } else {
//     if (!incomingMess.gameName) {
//       incomingMess.gameName = "FishHunterKA";
//     }
//     console.log("modsystem not read pushing to que");

//     this.firstRequest.push(incomingMess);

//     const gameUrl =
//       ServerConfig.prefix +
//       ServerConfig.host +
//       "/game/" +
//       (incomingMess.gameName as string) +
//       "/server?sessionId=" +
//       (incomingMess.sessionId as string);
//     this.modSystem.gameName = incomingMess.gameName as string;
//     this.emitter.emit("GetAuth", incomingMess.cookie, gameUrl, incomingMess.sessionId);
//   }
// } else if (this.modSystem && !this.modSystem.gameName) {
//   this.emitter.emit("Error", "InvalidGame");
// } else {
//   incomingMess.messageView = messageView;
//   this.emitter.emit("IncomingMessage", incomingMess);
// }


// }

const responseHandler = (msg: string): Record<string, unknown> => {
  let cMsg = "";
  const wf = msg.indexOf('{"');
  if (wf !== -1) {
    cMsg = msg.substring(wf, msg.length);
  }
  return JSON.parse(cMsg);
}
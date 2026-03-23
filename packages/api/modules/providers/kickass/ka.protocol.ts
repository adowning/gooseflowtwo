//@ts-nocheck
/** biome-ignore-all lint/complexity/noStaticOnlyClass: fuck that shit */
// Porting the Utils.js logic required for packet decoding
// to ensure type safety and separation of concerns.

export class PacketUtils {
  private constructor() {}

  static EncodeMessage(str: string): ArrayBuffer {
    const buf = new ArrayBuffer(str.length * 1);
    const bufView = new Uint8Array(buf);
    for (let i = 0, strLen = str.length; i < strLen; i++) {
      bufView[i] = str.charCodeAt(i);
    }
    return buf;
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
      c = data[i];

      if (c < 128) {
        result += String.fromCharCode(c);
        i++;
      } else if (c > 191 && c < 224) {
        if (i + 1 >= data.length) break; // Truncated
        c2 = data[i + 1];
        result += String.fromCharCode(((c & 31) << 6) | (c2 & 63));
        i += 2;
      } else {
        if (i + 2 >= data.length) break; // Truncated
        c2 = data[i + 1];
        c3 = data[i + 2];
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
      const parts = tmpCArr[i].split("=");
      if (parts.length >= 2) {
        const key = parts[0].replace(/ +/g, " ").trim();
        CArr[key] = parts[1];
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

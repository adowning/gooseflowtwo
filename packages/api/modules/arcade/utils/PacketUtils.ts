/**
 * ai/packages/api/modules/arcade/utils/PacketUtils.ts
 */

export class PacketUtils {
  constructor() {}

  static EncodeMessage(str: string): ArrayBuffer {
    // Optimization: Use native Buffer.from (C++ binding)
    // This produces correct UTF-8 bytes (fixing potential corruption in the original manual loop)
    // and is significantly faster.
    const buffer = Buffer.from(str, "utf8");
    return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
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
    const buf = Buffer.from(arrayBuffer);
    // Explicitly handle BOM (Byte Order Mark) just like the original code did
    if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
      return buf.toString("utf8", 3);
    }
    return buf.toString("utf8");
  }

  static CookieParse(cStr: string): Record<string, string> {
    const CArr: Record<string, string> = {};
    if (!cStr) return CArr;

    const tmpCArr = cStr.split(";");
    for (let i = 0; i < tmpCArr.length; i++) {
      const item = tmpCArr[i];
      if (!item) continue;

      const parts = item.split("=");
      if (parts.length >= 2) {
        // Safe access with optional chaining
        const key = parts[0]?.trim();
        const val = parts[1];

        if (key && val !== undefined) {
          CArr[key] = val;
        }
      }
    }
    return CArr;
  }
}

export const rUtils = new PacketUtils();

// --- Helper classes for Binary Protocol (Optimized) ---

export class MemoryStream {
  buffer: Buffer = Buffer.alloc(0);
  position: number = 0;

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
    const buf = Buffer.allocUnsafe(1);
    buf.writeUInt8(value ? 1 : 0);
    stream.concatenate(buf);
  }

  static Encode_FromByte(stream: MemoryStream, value: number) {
    const buf = Buffer.allocUnsafe(1);
    buf.writeUInt8(value);
    stream.concatenate(buf);
  }

  static Encode_FromShort(stream: MemoryStream, value: number) {
    const buf = Buffer.allocUnsafe(2);
    buf.writeInt16LE(value);
    stream.concatenate(buf);
  }

  static Encode_FromUShort(stream: MemoryStream, value: number) {
    const buf = Buffer.allocUnsafe(2);
    buf.writeUInt16LE(value);
    stream.concatenate(buf);
  }

  static Encode_FromInt(stream: MemoryStream, value: number) {
    const buf = Buffer.allocUnsafe(4);
    buf.writeInt32LE(value);
    stream.concatenate(buf);
  }

  static Encode_FromInt64(stream: MemoryStream, value: number) {
    const buf = Buffer.allocUnsafe(8);
    // Round to safe integer before writing to 64-bit buffer
    buf.writeBigInt64LE(BigInt(Math.round(value)));
    stream.concatenate(buf);
  }

  static Encode_FromDouble(stream: MemoryStream, value: number) {
    const buf = Buffer.allocUnsafe(8);
    buf.writeDoubleLE(value);
    stream.concatenate(buf);
  }

  static Encode_FromString(stream: MemoryStream, value: string) {
    const strBuf = Buffer.from(value, "utf8");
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

export class GameUtils {
  static RandomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  static ShuffleArray<T>(array: T[]): T[] {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      // TS Fix: Strict Null Checks / No Unchecked Index Access
      // We know i and j are valid indices, use non-null assertion or temporary variable
      const temp = array[i]!;
      array[i] = array[j]!;
      array[j] = temp;
    }
    return array;
  }

  static DecimalToHex(d: number, padding: number): string {
    let hex = Number(d).toString(16);
    const pad = typeof padding === "undefined" || padding === null ? 2 : padding;

    while (hex.length < pad) {
      hex = "0" + hex;
    }

    return hex;
  }

  static HexToDecimal(h: string): number {
    return parseInt(h, 16);
  }

  static FixNumber(num: number): number {
    return parseFloat(num.toFixed(2));
  }
}

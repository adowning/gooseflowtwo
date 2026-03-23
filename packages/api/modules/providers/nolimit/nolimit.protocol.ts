/**
 * Nolimit Protocol Utilities
 * Provides RC4 encryption/decryption and LZW compression/decompression
 * for Nolimit City WebSocket communication.
 */

// --- Constants ---
const HEX_CHARS = "0123456789abcdef";

// =============================================================================
// RC4 Encryption/Decryption
// =============================================================================

/**
 * Converts a hexadecimal string into an array of bytes.
 */
function hexStringToByteArray(hexString: string): number[] {
  if (typeof hexString !== "string") {
    return [];
  }

  const bytes: number[] = [];
  for (let i = 0; i < hexString.length; i += 2) {
    const high = HEX_CHARS.indexOf(hexString[i]!);
    const low = HEX_CHARS.indexOf(hexString[i + 1]!);
    bytes.push((high << 4) | low);
  }
  return bytes;
}

/**
 * Converts an array of bytes into a hexadecimal string.
 */
function byteArrayToHexString(bytes: number[]): string {
  let result = "";
  for (const byte of bytes) {
    result += HEX_CHARS[(byte >> 4) & 0x0f];
    result += HEX_CHARS[byte & 0x0f];
  }
  return result;
}

/**
 * RC4 stream cipher implementation.
 * WARNING: RC4 is considered cryptographically insecure and should not be
 * used for sensitive data. It is provided here for protocol compatibility only.
 */
class RC4 {
  private s: number[];
  private i: number;
  private j: number;

  constructor(key: string | number[]) {
    const keyBytes = typeof key === "string" ? this.stringToByteArray(key) : key;
    this.s = [];
    this.i = 0;
    this.j = 0;
    this.initialize(keyBytes);
  }

  private initialize(key: number[]): void {
    // Initialize state array
    for (let i = 0; i < 256; i++) {
      this.s[i] = i;
    }

    // Key-scheduling algorithm (KSA)
    let j = 0;
    for (let i = 0; i < 256; i++) {
      j = (j + this.s[i]! + (key[i % key.length] || 0)) % 256;
      this.swap(i, j);
    }

    // Reset indices
    this.i = 0;
    this.j = 0;
  }

  private swap(i: number, j: number): void {
    const temp = this.s[i]!;
    this.s[i] = this.s[j]!;
    this.s[j] = temp;
  }

  private nextByte(): number {
    this.i = (this.i + 1) % 256;
    this.j = (this.j + this.s[this.i]!) % 256;
    this.swap(this.i, this.j);
    return this.s[(this.s[this.i]! + this.s[this.j]!) % 256]!;
  }

  crypt(data: string | number[]): number[] {
    const input = typeof data === "string" ? this.stringToByteArray(data) : data;
    const output: number[] = [];

    for (let k = 0; k < input.length; k++) {
      output[k] = input[k]! ^ this.nextByte();
    }

    return output;
  }

  private stringToByteArray(str: string): number[] {
    const bytes: number[] = [];
    for (let i = 0; i < str.length; i++) {
      bytes.push(str.charCodeAt(i) & 0xff);
    }
    return bytes;
  }
}

/**
 * Encrypts a message using RC4.
 * @param message - The message to encrypt.
 * @param key - The encryption key.
 * @returns The encrypted message as a hexadecimal string.
 */
export function rc4Encrypt(message: string, key: string): string {
  const rc4 = new RC4(key);
  const encrypted = rc4.crypt(message);
  return byteArrayToHexString(encrypted);
}

/**
 * Decrypts a message using RC4.
 * @param encryptedMessage - The encrypted message as a hexadecimal string.
 * @param key - The decryption key.
 * @returns The decrypted message.
 */
export function rc4Decrypt(encryptedMessage: string, key: string): string {
  const rc4 = new RC4(key);
  const encryptedBytes = hexStringToByteArray(encryptedMessage);
  const decryptedBytes = rc4.crypt(encryptedBytes);
  return String.fromCharCode(...decryptedBytes);
}

// =============================================================================
// LZW Compression/Decompression
// =============================================================================

// LZW encode dictionary: string keys -> number codes
type LzwEncodeDict = Record<string, number>;

// LZW decode dictionary: number codes -> string values
type LzwDecodeDict = Record<number, string>;

/**
 * Encodes a string using LZW compression.
 * @param input - The string to encode.
 * @returns Compressed string with 'lzw:' prefix.
 */
export function lzwEncode(input: string): string {
  if (!input) return "lzw:";

  const dict: LzwEncodeDict = {};
  let nextCode = 256;
  let current = input[0] || "";
  let result = "";

  // Initialize dictionary with all single characters
  for (let i = 0; i < 256; i++) {
    dict[String.fromCharCode(i)] = i;
  }

  for (let i = 1; i < input.length; i++) {
    const char = input[i];
    const combined = current + char;

    if (dict[combined] !== undefined) {
      current = combined;
    } else {
      result += String.fromCharCode(dict[current] as number);
      dict[combined] = nextCode++;
      current = char || "";
    }
  }

  // Add the last sequence
  if (current) {
    result += String.fromCharCode(dict[current] as number);
  }

  return `lzw:${result}`;
}

/**
 * Decodes a string compressed with LZW.
 * @param encoded - The compressed string with 'lzw:' prefix.
 * @returns The original uncompressed string.
 * @throws {Error} If the input is not a valid LZW-encoded string.
 */
export function lzwDecode(encoded: string): string {
  if (!encoded.startsWith("lzw:")) {
    throw new Error("Invalid LZW encoded string");
  }

  const data = encoded.substring(4);
  if (!data) return "";

  const dict: LzwDecodeDict = {};
  let nextCode = 256;

  // Initialize dictionary with all single characters
  for (let i = 0; i < 256; i++) {
    dict[i] = String.fromCharCode(i);
  }

  let current = String.fromCharCode(data.charCodeAt(0));
  let result = current;

  for (let i = 1; i < data.length; i++) {
    const code = data.charCodeAt(i);
    let entry: string;

    if (dict[code] !== undefined) {
      entry = dict[code] as string;
    } else if (code === nextCode) {
      entry = current + current[0];
    } else {
      throw new Error("Invalid LZW encoding");
    }

    result += entry;
    dict[nextCode++] = current + entry[0];
    current = entry;
  }

  return result;
}

// Default export for convenience
export default {
  rc4Encrypt,
  rc4Decrypt,
  lzwEncode,
  lzwDecode,
};

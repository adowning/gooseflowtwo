export class GameUtils {
  static RandomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  static ShuffleArray<T>(array: T[]): T[] {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j]!, array[i]!];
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

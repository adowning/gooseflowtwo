interface GameSettings {
  paytable?: string;
  wilds?: string;
  scatters?: string;
  [key: string]: string | undefined;
}

interface SlotArea {
  SlotArea: number[];
}

interface WinSymbol {
  WinSymbol: number;
  CountSymbols: number;
  Pay: number;
  Positions: number[];
  l: number;
}

export class WinChecker {
  private paytable: number[][];
  private wild: number;
  private scatter: number;

  constructor(gameSettings: GameSettings) {
    const paytableString = gameSettings.paytable || "";
    const paytableArr = paytableString.split(";");
    this.paytable = paytableArr.map((item) => item.split(",").map(Number));

    this.wild = Number((gameSettings.wilds || "").split("~")[0]);
    this.scatter = Number((gameSettings.scatters || "").split("~")[0]);
  }

  public getWin(
    _pur: unknown,
    _log: unknown,
    bet: number,
    slotArea: SlotArea,
  ): { TotalWin: number; WinLines: WinSymbol[] } {
    let totalWin = 0;
    const winSymbols: WinSymbol[] = [];

    // Frequency map: Symbol -> Positions
    const symbolPositions: Map<number, number[]> = new Map();

    slotArea.SlotArea.forEach((symbol, index) => {
      if (!symbolPositions.has(symbol)) {
        symbolPositions.set(symbol, []);
      }
      symbolPositions.get(symbol)!.push(index);
    });

    symbolPositions.forEach((positions, symbol) => {
      // Scatters are handled separately (usually by FreeSpin.ts or as a special case, but paytable might have them)
      // In Gates of Olympus, Scatters pay in any position.
      // Logic for Scatter pay is usually here if it's in the paytable.
      // init.ts shows scatter is 1. Paytable row 1 (index 1)? No, usually scatter is distinct.
      // Checking Paytable: Row 4,5,6... are symbols.
      // Row 1,2,3... are 0s.
      // Symbol ID 3 is 7,8,4...

      // Standard symbol check
      if (symbol === this.scatter || symbol === this.wild) {
        // Scatters are often handled in FreeSpin.ts check or distinct logic.
        // But if they are in paytable, we calculate here.
        // For now, let's treat them like any symbol if they have paytable values.
        // Actually Gates of Olympus scatter (Zeus) pays x100, x5, x3 for 6, 5, 4.
        // Let's check paytable row for scatter.
      }

      if (!this.paytable[symbol]) return;

      const count = positions.length;
      // Paytable mapping: Index = 30 - count.
      // e.g. Count 8 -> Index 22.
      const payIndex = 30 - count;

      if (payIndex >= 0 && payIndex < this.paytable[symbol].length) {
        const payValue = this.paytable[symbol][payIndex];

        if (payValue !== undefined && payValue > 0) {
          const win = payValue * bet; // Win = Paytable Value * Coin Value
          totalWin += win;

          winSymbols.push({
            WinSymbol: symbol,
            CountSymbols: count,
            Pay: win,
            Positions: positions,
            l: winSymbols.length, // minimal index for the "line"
          });
        }
      }
    });

    return { TotalWin: parseFloat(totalWin.toFixed(2)), WinLines: winSymbols };
  }
}

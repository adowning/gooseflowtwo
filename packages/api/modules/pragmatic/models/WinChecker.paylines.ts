interface GameSettings {
  paytable: string;
  payline: string;
  wilds: string;
  scatters: string;
}

interface SlotArea {
  SlotArea: number[];
}

interface WinSymbol {
  WinSymbol: number;
  CountSymbols: number;
  Pay: string;
  Positions: number[];
  l: number;
}

export class WinChecker {
  private paytable: number[][];
  private paylines: number[][];
  private wild: number;
  private scatter: number;

  constructor(gameSettings: GameSettings) {
    const paytable = gameSettings.paytable.split(";");
    this.paytable = paytable.map((item) => item.split(",").map(Number));

    const paylines = gameSettings.payline.split(";");
    this.paylines = paylines.map((payline) => payline.split(",").map(Number));

    this.wild = Number(gameSettings.wilds.split("~")[0]);
    this.scatter = Number(gameSettings.scatters.split("~")[0]);
  }

  public getWin(
    _pur: unknown,
    _log: unknown,
    bet: number,
    slotArea: SlotArea,
  ): { TotalWin: string; WinLines: WinSymbol[] } {
    let totalWin = 0;
    const winSymbols: WinSymbol[] = [];

    this.paylines.forEach((payline, index) => {
      if (payline.length !== 5) return;

      const line: number[] = payline.map((pos) => {
        return slotArea.SlotArea[pos] !== undefined ? slotArea.SlotArea[pos] : 0;
      });

      let cnt = 1;
      let winSymbol = 0;

      line.forEach((lineValue, lineKey) => {
        if (lineKey === 0) {
          winSymbol = lineValue;
        } else {
          if (lineValue !== this.wild && winSymbol === this.wild) {
            winSymbol = lineValue;
          }
          if (winSymbol !== this.wild && winSymbol !== lineValue && lineValue !== this.wild) {
            return;
          }
          cnt++;
        }
      });

      let win = 0;
      const symbolPay = this.paytable[winSymbol];
      if (cnt > 1 && symbolPay && cnt <= symbolPay.length) {
        const payout = symbolPay[cnt - 1];
        if (payout !== undefined) {
          win = Math.round(payout * bet * 100) / 100;
        }
      }

      if (win > 0) {
        const winPositions: number[] = [];
        line.forEach((_lineValue, col) => {
          if (col < cnt) {
            const pos = payline[col];
            if (pos !== undefined) {
              winPositions.push(pos);
            }
          }
        });

        winSymbols.push({
          WinSymbol: winSymbol,
          CountSymbols: cnt,
          Pay: win.toFixed(2),
          Positions: winPositions,
          l: index,
        });
        totalWin += win;
      }
    });

    return { TotalWin: totalWin.toFixed(2), WinLines: winSymbols };
  }
}

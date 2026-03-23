interface GameSettings {
  sh?: string | number;
  [key: string]: string | number | undefined;
}

interface PragmaticLogForSlotArea {
  State?: string;
  SlotArea?: number[];
  WinLines?: WinLine[];
  [key: string]: unknown;
}

interface WinLine {
  WinSymbol: number;
}

export class SlotArea {
  public static getSlotArea(
    gameSettings: GameSettings,
    reelset: number,
    log: PragmaticLogForSlotArea | null,
  ): { SlotArea: number[]; SymbolsAfter: number[]; SymbolsBelow: number[] } {
    const reelsetSettings =
      (gameSettings[`reel_set${reelset}`] as string)
        ?.split("~")
        .map((reel: string) => reel.split(",").map(Number)) || [];

    const positions: number[] = [];
    reelsetSettings.forEach((reel: number[]) => {
      positions.push(Math.floor(Math.random() * reel.length));
    });

    let reels: number[][] = [];
    let symbolsAfter: number[] = [];
    let symbolsBelow: number[] = [];

    positions.forEach((value, key) => {
      const reelSetData = reelsetSettings[key];
      if (reelSetData) {
        const reelsetCycled = [...reelSetData, ...reelSetData.slice(0, 10)];
        const sh = Number(gameSettings.sh);
        reels[key] = reelsetCycled.slice(value, value + sh);
        const afterValue = reelsetCycled.slice(value - 1, value)[0];
        if (afterValue !== undefined) {
          symbolsAfter[key] = afterValue;
        }
        const currentReel = reels[key];
        if (currentReel && currentReel.length > 0) {
          const belowValue = currentReel[currentReel.length - 1];
          if (belowValue !== undefined) {
            symbolsBelow[key] = belowValue;
          }
        }
      }
    });

    if (log && (log.State === "Respin" || log.State === "FirstRespin")) {
      const currentSymbolsAfter = symbolsAfter;
      reels.forEach((reel, key) => {
        const symbol = currentSymbolsAfter[key];
        if (symbol !== undefined) {
          reel.push(symbol);
        }
      });

      const tmpSlotArea: number[][] = [];
      if (log.SlotArea) {
        for (let i = 0; i < log.SlotArea.length; i += reels.length) {
          tmpSlotArea.push(log.SlotArea.slice(i, i + reels.length));
        }
      }

      const currentSlotArea: number[][] = [];
      for (let k = 0; k < reels.length; k++) {
        currentSlotArea[k] = [];
        const sh = Number(gameSettings.sh);
        for (let i = 0; i < sh; i++) {
          const tmpReel = tmpSlotArea[i];
          if (tmpReel) {
            const symbol = tmpReel[k];
            if (symbol !== undefined) {
              const reel = currentSlotArea[k];
              if (reel) {
                reel[i] = symbol;
              }
            }
          }
        }
      }

      const winSymbols: number[] = [];
      if (log.WinLines) {
        log.WinLines.forEach((winLine) => {
          winSymbols.push(winLine.WinSymbol);
        });
      }

      const sortSlotArea: (number | undefined)[][] = [];
      currentSlotArea.forEach((sortReel, sortReelKey) => {
        sortSlotArea[sortReelKey] = [];
        sortReel.forEach((value) => {
          if (value !== undefined && !winSymbols.includes(value)) {
            sortSlotArea[sortReelKey]!.push(value);
          }
        });
      });

      sortSlotArea.forEach((currentReel, reelKey) => {
        const reelCount = currentReel.length;
        const sh = Number(gameSettings.sh);
        if (reelCount < sh) {
          const reelData = reels[reelKey];
          if (reelData) {
            currentReel.unshift(...reelData.slice(reelCount - sh));
          }
        }
      });

      symbolsBelow = [];
      sortSlotArea.forEach((item) => {
        if (item.length > 0) {
          const last = item[item.length - 1];
          if (last !== undefined) {
            symbolsBelow.push(last);
          }
        }
      });

      symbolsAfter = [];
      reels.forEach((reelAndSymbolsAfter) => {
        const first = reelAndSymbolsAfter[0];
        if (first !== undefined) {
          symbolsAfter.push(first);
        }
      });

      reels = sortSlotArea as number[][];
    }

    const slotArea: number[] = [];
    const sh = Number(gameSettings.sh);
    for (let i = 0; i < sh; i++) {
      for (let k = 0; k < reels.length; k++) {
        const reel = reels[k];
        if (reel) {
          const symbol = reel[i];
          if (symbol !== undefined) {
            slotArea.push(symbol);
          }
        }
      }
    }

    return {
      SlotArea: slotArea,
      SymbolsAfter: symbolsAfter,
      SymbolsBelow: symbolsBelow,
    };
  }
}

interface GameSettings {
  scatters?: string;
  settings_needaddfs?: string;
  settings_addfs?: string;
  settings_fs?: string;
  [key: string]: string | undefined;
}

interface PragmaticLogForFreeSpin {
  FreeSpinNumber?: number;
  FreeState?: string;
  [key: string]: unknown;
}

export class FreeSpin {
  public static check(
    slotArea: number[],
    log: PragmaticLogForFreeSpin,
    gameSettings: GameSettings,
    bet: number,
  ) {
    let freeSpins = false;
    let addFreeSpins = false;
    let win = 0;

    const scatterTmp = (gameSettings.scatters || "").split("~");
    const scatterStr = scatterTmp[0];
    const scatter = scatterStr ? parseInt(scatterStr) : 0;
    const scatterPayTable = (scatterTmp[1] || "").split(",").map(Number).reverse();

    const scatterPositions: number[] = slotArea.reduce(
      (acc: number[], val, i) => (val === scatter ? [...acc, i] : acc),
      [],
    );
    const scatterCount = scatterPositions.length;

    // Parse settings values
    const settingsNeedAddFS = parseInt(gameSettings.settings_needaddfs || "0");
    const settingsAddFS = parseInt(gameSettings.settings_addfs || "0");
    const settingsFS = parseInt(gameSettings.settings_fs || "0");

    if (scatterCount > 0) {
      if (log && log.FreeSpinNumber && log.FreeState !== "LastFreeSpin") {
        if (scatterCount >= settingsNeedAddFS) {
          addFreeSpins = true;
        }
      } else {
        const payIndex = scatterCount - 1;
        if (payIndex >= 0 && payIndex < scatterPayTable.length) {
          const pay = scatterPayTable[payIndex];
          if (pay !== undefined) {
            win = Math.round(pay * bet * 100) / 100;
            if (win > 0) {
              freeSpins = true;
            }
          }
        }
      }
    }

    if (freeSpins) {
      return {
        FreeSpins: settingsFS,
        Pay: win,
        ScatterPositions: scatterPositions,
        Scatter: scatter,
      };
    }
    if (addFreeSpins) {
      return { AddFreeSpins: settingsAddFS };
    }
    return false;
  }
}

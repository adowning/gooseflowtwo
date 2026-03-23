import { BuyFreeSpins } from "./BuyFreeSpins";
import { FreeSpin } from "./FreeSpin";
import type { GameSettings } from "./GameSettings";
import type { Jackpot } from "./Jackpots";
import type { Log } from "./Log";
import { LogAndServer } from "./LogAndServer";
import { Multiple } from "./Multiple";
import { SlotArea } from "./SlotArea";
import { type Bank, type Game, type Shop, SwitchMoney, type User } from "./SwitchMoney";
import { WinChecker } from "./WinChecker";
import { WinPermission } from "./WinPermission";

export class Spin {
  public static spinResult(
    user: User,
    game: Game,
    bet: number,
    lines: number,
    log: Log,
    gameSettings: GameSettings,
    index: number,
    counter: number,
    callbackUrl: string,
    doubleChance: number,
    buyFS: string,
    bank: Bank,
    shop: Shop,
    jpgs: Jackpot[],
  ): string | false {
    // console.log('[SPIN] === START ===');
    // console.log('[SPIN] bet:', bet, 'lines:', lines, 'doubleChance:', doubleChance, 'buyFS:', buyFS);
    // console.log('[SPIN] currentLog:', JSON.stringify(log.getLog()));
    const pur1 = buyFS;
    const gameSettingsAll = gameSettings.all;
    const currentLog = log.getLog();
    const adjustedLines = doubleChance === 0 ? lines : lines * 1.25;

    let changeBalance = 0;
    if (
      currentLog &&
      ((currentLog.State !== "Spin" && currentLog.State !== "LastRespin") ||
        (currentLog.FreeState && currentLog.FreeState !== "LastFreeSpin"))
    ) {
      changeBalance = 0;
    } else {
      changeBalance = bet * adjustedLines * -1;
      if (buyFS === "0") {
        changeBalance *= 100;
      }
    }

    if (user.balance < -1 * changeBalance) {
      return false;
    }

    let response: string | false = false;
    let winPermission: boolean | { CurrentWin: number } = false;

    do {
      const reelSet = doubleChance === 0 ? 0 : 2;
      if (
        currentLog &&
        currentLog.FreeState &&
        currentLog.FreeState !== "LastFreeSpin" &&
        (currentLog.FreeSpinNumber ?? 0) > 1
      ) {
        // reelSet = 1; // if free spins - then the set of reels is 4th
      }
      const slotArea = SlotArea.getSlotArea(gameSettingsAll, reelSet, currentLog);

      if (buyFS && buyFS !== "0") {
        BuyFreeSpins.getFreeSpin(slotArea.SlotArea, gameSettingsAll);
      }

      const winChecker = new WinChecker(gameSettingsAll);
      const win = winChecker.getWin(pur1, currentLog, bet, slotArea);

      const freeSpins = FreeSpin.check(slotArea.SlotArea, currentLog, gameSettingsAll, bet);

      const multipliers =
        currentLog && currentLog.FreeSpins && currentLog.FreeState !== "LastFreeSpin"
          ? Multiple.getBonanzaMultiple(slotArea.SlotArea, gameSettingsAll, currentLog)
          : false;

      const logAndServer = LogAndServer.getResult(
        slotArea,
        index,
        counter,
        bet,
        adjustedLines,
        doubleChance,
        reelSet,
        win,
        currentLog,
        user,
        freeSpins || null,
        multipliers || null,
        changeBalance,
        bank,
        game,
      );

      if (win.TotalWin > 0 || logAndServer.Log.tmb_win) {
        winPermission = WinPermission.winCheck(
          freeSpins || null,
          buyFS,
          bank,
          logAndServer.Log,
          win.TotalWin,
          multipliers || null,
          currentLog,
        );
      } else {
        winPermission = true;
      }

      if (winPermission) {
        SwitchMoney.set(
          changeBalance,
          shop,
          bank,
          jpgs,
          user,
          game,
          callbackUrl,
          win.TotalWin,
          slotArea,
          !!freeSpins,
          logAndServer.Log,
          typeof winPermission === "object" ? winPermission : null,
        );
        log.setLog(logAndServer.Log);
        response = logAndServer.Server.join("&");
      }
    } while (!winPermission);

    return response;
  }
}

import { type Jackpot, Jackpots } from "./Jackpots";
import { SlotBank } from "./SlotBank";
import { Statistic } from "./Statistic";

export interface User {
  id: number;
  balance: number;
  count_balance: number;
  shop_id: number;
}

export interface Shop {
  percent: number;
}

export interface Bank {
  slots: number;
  bonus: number;
  fish_bank: number;
  table_bank: number;
  little: number;
}

export interface Game {
  id: number;
  name: string;
  stat_out: number;
  stat_in: number;
  denomination: number;
  rtp_stat_in?: number;
  rtp_stat_out?: number;
}

export interface SlotArea {
  SlotArea?: number[];
}

export interface CurrentLog {
  FSPay?: number;
  FreeState?: string;
  tw?: number;
  [key: string]: unknown; // Allow other properties
}

export interface WinPermission {
  CurrentWin?: number;
}

export class SwitchMoney {
  public static set(
    bet: number,
    shop: Shop,
    bank: Bank,
    jpgs: Jackpot[],
    user: User,
    game: Game,
    _callbackUrl: string,
    win: number,
    slotArea: SlotArea,
    freespins: boolean,
    currentLog: CurrentLog,
    win_permission: WinPermission | null,
  ) {
    let currentBet = bet;
    let currentWin = win;

    if (currentBet) {
      currentBet *= -1;
      user.balance -= currentBet;
    }

    if (win_permission?.CurrentWin) {
      currentWin = win_permission.CurrentWin;
    }

    const toBonus = currentLog.FSPay ? currentLog.FSPay : false;

    let myMoney = 0;
    if (user.count_balance > 0 && user.count_balance > currentBet) {
      user.count_balance -= currentBet;
      myMoney = currentBet;
    } else if (user.count_balance < currentBet && user.count_balance > 0) {
      myMoney = user.count_balance;
      user.count_balance = 0;
    } else {
      myMoney = 0;
    }

    const jackpotInfo = Jackpots.toJP(myMoney, jpgs);
    const toJackpot = jackpotInfo.toJackpots;
    const toProfit = myMoney * ((100 - shop.percent) / 100);

    const toSlotBank = SlotBank.addBank(currentBet, bank, toJackpot, toProfit, !!toBonus);

    if (currentLog.FSPay) {
      currentWin = currentLog.FSPay;
    }

    game.stat_out += currentWin;
    game.stat_in += toSlotBank;

    Statistic.setStatistic(
      user,
      currentWin,
      game,
      bank,
      currentBet,
      toSlotBank,
      toJackpot,
      toProfit,
      freespins,
      slotArea as unknown as Record<string, number[]>,
    );

    if (currentLog.FreeState) {
      bank.bonus -= currentWin;
    } else {
      bank.slots -= win;
    }
  }
}

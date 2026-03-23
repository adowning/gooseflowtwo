import { init } from "./games/GatesOfOlympus/init";
import { Collect } from "./models/Collect";
import { DoMysteryScatter } from "./models/DoMysteryScatter";
import { GameSettings } from "./models/GameSettings";
import type { Jackpot } from "./models/Jackpots";
import { GameLoader } from "./models/Loader";
import { Log } from "./models/Log";
import { Spin } from "./models/Spin";
import type { Bank, Game, Shop, User } from "./models/SwitchMoney";

interface Request {
  userId: number;
  balance: number;
  shop_id: number;
  game_id: number;
  callbackUrl: string;
  action: string;
  c: number;
  l: number;
  index: number;
  counter: number;
  pur: string;
  bl: number;
  settings?: string;
}

// In-memory store for game logs
const gameLogs = new Map<number, string>();

export class PragmaticServer {
  public get(request: Request): string | false {
    try {
      if (!request.userId) {
        return '{"responseEvent":"error","responseType":"","serverResponse":"invalid login"}';
      }

      const user: User = {
        id: request.userId,
        balance: request.balance,
        count_balance: 0,
        shop_id: request.shop_id,
      };
      const shop: Shop = { percent: 8 }; // Default percent
      const game: Game = {
        id: request.game_id,
        name: "GatesofOlympus",
        stat_in: 0,
        stat_out: 0,
        denomination: 1,
      };
      const bank: Bank = {
        slots: 1000000,
        bonus: 1000000,
        fish_bank: 0,
        table_bank: 0,
        little: 0,
      };
      const jpgs: Jackpot[] = [];

      // Get existing log from memory or create new one
      const existingLogStr = gameLogs.get(request.userId) || "";
      // console.log('[SERVER] Existing log for user', request.userId, ':', existingLogStr ? 'found' : 'none');
      const log = new Log({ str: existingLogStr });
      const callbackUrl = request.callbackUrl;

      switch (request.action) {
        case "doInit": {
          const loader = new GameLoader(init, user.balance, log);
          return loader.initStr();
        }
        case "doSpin": {
          // console.log('[SERVER] doSpin action received');
          const gameSettings = new GameSettings(init);
          const response = Spin.spinResult(
            user,
            game,
            request.c,
            request.l,
            log,
            gameSettings,
            request.index,
            request.counter,
            callbackUrl,
            request.bl || 0,
            request.pur,
            bank,
            shop,
            jpgs,
          );
          // Get the log from the log object after spin
          if (response) {
            const currentLog = log.getLog();
            const logStr = JSON.stringify(currentLog);
            gameLogs.set(request.userId, logStr);
            // console.log('[SERVER] Saved log for user', request.userId);
          }
          return response;
        }
        case "doCollect": {
          return Collect.collect(user, request.index, request.counter, log, callbackUrl, game);
        }
        case "doMysteryScatter": {
          return DoMysteryScatter.doMystery(user, game);
        }
        case "settings": {
          return "SoundState=true_true_true_false_false;FastPlay=false;Intro=true;StopMsg=0;TurboSpinMsg=0;BetInfo=0_0;BatterySaver=false;ShowCCH=false;ShowFPH=true;CustomGameStoredData=;Coins=false;Volume=1;InitialScreen=1,3,6,6,3_10,4,9,10,8_6,3,8,5,4_10,8,7,7,8_5,4,4,8,1_7,8,5,9,10;SBPLock=true";
        }
        case "update": {
          const time = new Date().getTime();
          return `balance_bonus=0.00&balance=${user.balance}&balance_cash=${user.balance}&stime=${time}`;
        }
        default: {
          return JSON.stringify({ error: 0, description: "OK" });
        }
      }
    } catch (e) {
      console.error("[SERVER] Internal Error:", e);
      return '{"responseEvent":"error","responseType":"","serverResponse":"Internal Server Error"}';
    }
  }
}

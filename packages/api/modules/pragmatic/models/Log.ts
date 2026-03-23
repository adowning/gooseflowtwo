interface History {
  str?: string;
}

export interface PragmaticLogData {
  State: string;
  ServerState: string[];
  FreeSpinNumber?: number;
  FreeState?: string;
  FreeSpins?: number;
  Respin?: number;
  RespinWin?: number;
  TotalWin?: number;
  tmb_res?: number;
  tmb_win?: number;
  PrgSum?: number;
  [key: string]: unknown;
}

export class Log {
  private log: PragmaticLogData;

  constructor(history: History) {
    if (history.str) {
      this.log = JSON.parse(history.str);
    } else {
      // Default log state for new session
      this.log = {
        State: "Spin",
        ServerState: [],
      };
    }
  }

  public getLog(): PragmaticLogData {
    // console.log('[LOG] getLog called, returning:', JSON.stringify(this.log));
    return this.log;
  }

  public setLog(newLog: Record<string, unknown>) {
    this.log = newLog as PragmaticLogData;
  }

  public static setLog(
    log: Record<string, unknown>,
    gameId: number,
    userId: number,
    shopId: number,
  ) {
    return {
      game_id: gameId,
      user_id: userId,
      ip: "127.0.0.1",
      str: JSON.stringify(log),
      shop_id: shopId,
    };
  }

  public static changeLog(gameId: number, userId: number, ms: number) {
    // Placeholder for changing log state (mystery symbol)
    console.log(`[LOG] changeLog for game ${gameId}, user ${userId}, mystery symbol ${ms}`);
  }
}

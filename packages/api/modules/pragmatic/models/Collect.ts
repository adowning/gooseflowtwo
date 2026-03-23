import type { Log } from "./Log";
import type { Game, User } from "./SwitchMoney";

export class Collect {
  public static collect(
    user: User,
    index: number,
    counter: number,
    log: Log,
    _callbackUrl: string,
    _game: Game,
  ): string {
    const currentLog = log.getLog();
    user.balance += currentLog.TotalWin || 0;
    // In a real application, you would save the user and game data to a database.
    // user.save();
    // game.save();

    const time = new Date().getTime();
    const response = [
      `balance=${user.balance}`,
      `index=${index}`,
      `balance_cash=${user.balance}`,
      "balance_bonus=0.00",
      "na=s",
      `stime=${time}`,
      "sver=5",
      `counter=${counter}`,
    ];
    return response.join("&");
  }
}

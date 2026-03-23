interface Log {
  getLog(): { ServerState: string[] } | null;
}

export class GameLoader {
  private initFile: string[];
  private log: { ServerState: string[] } | null;

  constructor(initFile: string[], balance: number, log: Log) {
    this.initFile = initFile;
    this.log = log.getLog();

    // Insert balance right after def_s (matching working format)
    const balanceStr = `Balance=${balance.toFixed(2)}`;
    const balanceCashStr = `BalanceCash=${balance.toFixed(2)}`;
    const bonusBalanceStr = `BonusBalance=0.00`;

    // Find def_s position and insert after it
    const defSIndex = this.initFile.findIndex((s) => s.startsWith("def_s="));
    if (defSIndex !== -1) {
      this.initFile.splice(defSIndex + 1, 0, balanceStr, balanceCashStr, bonusBalanceStr);
    } else {
      this.initFile.push(balanceStr, balanceCashStr, bonusBalanceStr);
    }

    // Add timestamp
    const time = new Date().getTime();
    this.initFile.push(`stime=${time}`);

    // Always add default screen symbols for new sessions
    const def_set = this.mergeLog();
    this.initFile = [...this.initFile, ...def_set];

    if (this.log && this.log.ServerState && this.log.ServerState.length > 0) {
      this.initFile.push(this.log.ServerState.join("&"));
    }
  }

  public initStr(): string {
    return this.initFile.join("&");
  }

  private mergeLog(): string[] {
    const defS = this.initFile.find((s) => s.startsWith("def_s="));
    const defSValue = defS ? defS.split("=")[1] : "";

    return [
      "sa=4,10,8,8,6,11",
      "sb=11,3,7,5,9,10",
      "def_sa=4,10,8,8,6,11",
      "def_sb=11,3,7,5,9,10",
      "s=" + defSValue,
      "defc=0.10",
      "c=0.10",
      "l=20",
    ];
  }
}

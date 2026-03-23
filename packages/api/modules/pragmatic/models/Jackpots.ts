export interface Jackpot {
  id: number;
  name: string;
  percent: number;
  balance: number;
  shop_id: number;
}

export class Jackpots {
  public static toJP(bet: number, jpgs: Jackpot[]) {
    let toJackpots = 0;
    const updatedJackpots: {
      id: number;
      name: string;
      balance: number;
      shop_id: number;
    }[] = [];

    jpgs.forEach((jpg) => {
      const contribution = bet * (jpg.percent / 100);
      updatedJackpots.push({
        id: jpg.id,
        name: jpg.name,
        balance: jpg.balance + contribution,
        shop_id: jpg.shop_id,
      });
      toJackpots += contribution;
    });

    return {
      toJackpots,
      updatedJackpots,
    };
  }

  public static isEnough(win: number, jpgs: Jackpot[]): boolean {
    const totalJP = jpgs.reduce((acc, jpg) => acc + jpg.balance, 0);
    return win <= totalJP;
  }

  public static fromJP(win: number, jpgs: Jackpot[]): number {
    const totalJP = jpgs.reduce((acc, jpg) => acc + jpg.balance, 0);
    if (win <= totalJP) {
      // In a real app, you would subtract from JP balance
      return 1;
    }
    return 0;
  }
}

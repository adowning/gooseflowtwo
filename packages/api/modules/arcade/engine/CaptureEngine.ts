import type { BulletJson } from "./Bullet";
import { Bullet } from "./Bullet";
import type { Fish } from "./Fish";
import { BulletType, FISH_SCORE, FishKind } from "./FishGameConstants";

export const GAME_FEE = 0.05;

export const FISH_KIND_BOMB_START = FishKind.KIND_23;
export const FISH_KIND_BOMB_END = FishKind.KIND_40;

export interface FishStateManager {
  getFish(fishId: number): Fish | null;
  removeFish(fishId: number): void;
  freeze(): void;
  getUserId(): string;
}

export interface JackpotManager {
  getEnabled(): boolean;
  getWinRate(): number;
  getKillRate(): number;
  getMinBet(): number;
  getJackpot(): number;
  getMinJackpot(): number;
  getMaxJackpot(): number;
  getUserJackpot(userId: string): number;
  getWinGoldRate(): number;
  getLoseGoldRate(): number;
  getWinGold(): number;
  getLoseGold(): number;
}

export interface RoomConfig {
  get(attr: string): unknown;
  getAttr(name: string): unknown;
}

export interface EventBus {
  emit(event: string, data: unknown): void;
}

export interface Logger {
  info(userId: string, ...args: unknown[]): void;
  debug(userId: string, ...args: unknown[]): void;
  warn(userId: string, ...args: unknown[]): void;
  error(userId: string, ...args: unknown[]): void;
}

export interface BombJson {
  id: number;
  seat: number;
  bulletId: number;
  fishIds: number[];
}

export class Bomb {
  private readonly id: number;
  private readonly seatIndex: number;
  private readonly bullet: Bullet;
  private readonly fishIds: number[] = [];

  constructor(id: number, seatIndex: number, bullet: Bullet, fishIds: number[] = []) {
    this.id = id;
    this.seatIndex = seatIndex;
    this.bullet = bullet;
    this.fishIds = fishIds;
  }

  getId(): number {
    return this.id;
  }

  getSeatIndex(): number {
    return this.seatIndex;
  }

  getBullet(): Bullet {
    return this.bullet;
  }

  addFishId(fishId: number): void {
    this.fishIds.push(fishId);
  }

  getFishIds(): number[] {
    return [...this.fishIds];
  }

  toJson(): BombJson {
    return {
      id: this.id,
      seat: this.seatIndex,
      bulletId: this.bullet.getId(),
      fishIds: this.fishIds,
    };
  }
}

export interface CaptureEngineDeps {
  stateManager: FishStateManager;
  jackpotManager: JackpotManager;
  config: RoomConfig;
  eventBus: EventBus;
  logger: Logger;
  userId: string;
  seatIndex: number;
  cannon: boolean;
  baseScore: number;
}

export interface CatchFishResult {
  caught: boolean;
  income: number;
  coin: number;
}

export interface BombFishResult {
  caught: boolean;
  fishResults: Array<{ id: number; income: number }>;
  coin: number;
}

export interface CatchBombResult {
  seat: number;
  bulletId: number;
  bomb_id: number;
}

export class CaptureEngine {
  private readonly stateManager: FishStateManager;
  private readonly jackpotManager: JackpotManager;
  private readonly config: RoomConfig;
  private readonly eventBus: EventBus;
  private readonly logger: Logger;
  private readonly userId: string;
  private readonly seatIndex: number;
  private readonly cannon: boolean;
  private readonly baseScore: number;

  private vBullet: Map<number, Bullet> = new Map();
  private vBomb: Map<number, Bomb> = new Map();
  private nextBombId: number = 1;

  private userCoin: number = 0;
  private fishCoin: number = 0;
  private fishCost: number = 0;
  private fishFee: number = 0;

  constructor(deps: CaptureEngineDeps) {
    this.stateManager = deps.stateManager;
    this.jackpotManager = deps.jackpotManager;
    this.config = deps.config;
    this.eventBus = deps.eventBus;
    this.logger = deps.logger;
    this.userId = deps.userId;
    this.seatIndex = deps.seatIndex;
    this.cannon = deps.cannon;
    this.baseScore = deps.baseScore;
  }

  addBullet(
    bulletId: number,
    bulletMulriple: number,
    angle: number,
    lockFishId: number | null,
  ): boolean {
    if (this.vBullet.has(bulletId)) {
      return false;
    }

    const cost = bulletMulriple * this.getBaseScore();
    if (!this.canCost(cost)) {
      return false;
    }

    const bulletKind = this.cannon ? BulletType.CANNON : BulletType.NORMAL;
    const bullet = new Bullet(
      this.seatIndex,
      bulletId,
      bulletKind,
      bulletMulriple,
      angle,
      lockFishId,
    );

    this.vBullet.set(bulletId, bullet);
    this.addFishCoin(-cost);

    const bulletJson: BulletJson = bullet.toJson();
    this.eventBus.emit("fish.fire", bulletJson);

    return true;
  }

  catchFish(bulletId: number, fishId: number): CatchFishResult {
    const bullet = this.vBullet.get(bulletId);
    if (!bullet) {
      return { caught: false, income: 0, coin: this.getTotalCoin() };
    }

    const bulletKind = bullet.getKind();
    const bulletMulriple = bullet.getMulriple();

    const fish = this.stateManager.getFish(fishId);
    if (!fish || fish.isDead()) {
      this.vBullet.delete(bulletId);
      return { caught: false, income: 0, coin: this.getTotalCoin() };
    }

    let income = 0;
    let caught = false;
    const fishKind = fish.getKind();

    if (this.isBombFishKind(fishKind)) {
      this.addBomb(fishId, bullet);
      this.eventBus.emit("fish.catchBomb", {
        seat: this.seatIndex,
        bulletId,
        bomb_id: fishId,
      } satisfies CatchBombResult);
    } else {
      const bulletScore = this.changeBulletScore(1, fish.getScore(), bullet);
      caught = this.bet(bulletScore, fish.getScore());

      if (caught) {
        this.stateManager.removeFish(fishId);
        income = fish.getScore() * bulletMulriple * this.getBaseScore();
        if (bullet.isCannon()) {
          income *= 2;
        }
        const fee = Math.max(1, parseInt(String(income * GAME_FEE)));
        income -= fee;
        if (income > 0) {
          this.addFishCoin(income);
          this.fishFee += fee;
        }

        if (fishKind === FishKind.KIND_22) {
          this.stateManager.freeze();
          this.releaseSkill(1);
        }
      } else if (fish.canChangeScore()) {
        const score = fish.addScore();
        if (score !== 0) {
          this.eventBus.emit("fish.changeScore", { fishId, score });
        }
      }
    }

    this.vBullet.delete(bulletId);

    this.eventBus.emit("fish.catch", {
      seat: this.seatIndex,
      bulletId,
      fishId,
      result: caught,
      bulletKind,
      bulletMulriple,
      income,
      coin: this.getTotalCoin(),
    });

    return { caught, income, coin: this.getTotalCoin() };
  }

  bombFish(seatId: number, bombId: number, fishArray: number[]): BombFishResult {
    const bomb = this.vBomb.get(bombId);
    if (!bomb) {
      return { caught: false, fishResults: [], coin: this.getTotalCoin() };
    }

    const bullet = bomb.getBullet();
    if (!bullet) {
      this.vBomb.delete(bombId);
      return { caught: false, fishResults: [], coin: this.getTotalCoin() };
    }

    let totalScore = 0;
    const fishResults: Array<{ id: number; income: number }> = [];

    for (let i = 0; i < fishArray.length; i++) {
      const fishId = fishArray[i]!;
      const fish = this.stateManager.getFish(fishId);
      if (!fish) {
        fishResults.push({ id: fishId, income: 0 });
        continue;
      }
      totalScore += fish.getScore();
    }

    const caught = this.bet(this.changeBulletScore(1, totalScore, bullet), totalScore);

    if (caught) {
      for (let i = 0; i < fishArray.length; i++) {
        const fishId = fishArray[i]!;
        const fish = this.stateManager.getFish(fishId);
        if (!fish) {
          fishResults.push({ id: fishId, income: 0 });
          continue;
        }

        let income = fish.getScore() * bullet.getMulriple() * this.getBaseScore();
        if (bullet.isCannon()) {
          income *= 2;
        }

        if (income > 0) {
          const fee = Math.max(1, parseInt(String(income * GAME_FEE)));
          income -= fee;
          this.fishFee += fee;
        }

        fishResults.push({ id: fishId, income });
        if (income > 0) {
          this.addFishCoin(income);
        }
        this.stateManager.removeFish(fishId);
      }

      this.eventBus.emit("fish.bomb", {
        seat: seatId,
        bomb_id: bombId,
        fish_array: fishResults,
        bulletKind: bullet.getKind(),
        bulletMulriple: bullet.getMulriple(),
        result: caught,
        coin: this.getTotalCoin(),
      });
    }

    this.vBomb.delete(bombId);
    return { caught, fishResults, coin: this.getTotalCoin() };
  }

  changeBulletScore(bulletScore: number, fishScore: number, bullet: Bullet): number {
    const isFree = this.config.get("free") as boolean;
    if (isFree) {
      return bulletScore * 2;
    }

    const enabled = this.jackpotManager.getEnabled();
    const winRate = this.jackpotManager.getWinRate();
    const killRate = this.jackpotManager.getKillRate();
    const minBet = this.jackpotManager.getMinBet();
    const jackpot = this.jackpotManager.getJackpot();
    const minJackpot = this.jackpotManager.getMinJackpot() ?? -100;
    const maxJackpot = this.jackpotManager.getMaxJackpot();
    const bulletMulti = bullet.getMulriple();
    const bulletCannon = bullet.isCannon();
    const baseScore = this.getBaseScore();

    const bonus = fishScore * bulletMulti * baseScore * (bulletCannon ? 2 : 1);

    const userJackpot = this.jackpotManager.getUserJackpot(this.userId);
    const userJackpotContrib = userJackpot / (baseScore * 100000);

    const r = this.random(0, 100);
    let change = 1;
    let control = enabled && bulletScore >= minBet;

    if (control) {
      if (jackpot < minJackpot) {
        if (r <= killRate) {
          change = 0.8 - ((minJackpot - jackpot) / maxJackpot) * 0.1;
        } else {
          control = false;
        }
        if (fishScore >= FISH_SCORE[10]!.min) {
          control = true;
          change = 0;
        }
      } else if (jackpot > maxJackpot) {
        if (r <= winRate) {
          change = ((jackpot - maxJackpot) / maxJackpot) * 0.2 + 1.2;
        } else {
          control = false;
        }
        if (bonus >= jackpot * 2) {
          control = true;
          change = 0;
        }
      } else {
        if (r <= winRate) {
          change = 1.2;
        }
        control = false;
      }
    }

    change -= userJackpotContrib;
    const result = bulletScore * change;

    this.logger.info(
      this.userId,
      "随机",
      r,
      "change",
      change,
      "control",
      control,
      "jackpot",
      jackpot,
      "minJackpot",
      minJackpot,
      "maxJackpot",
      maxJackpot,
      "winRate",
      winRate,
      "killRate",
      killRate,
      "userJackpot",
      userJackpot,
    );

    return result;
  }

  bet(bulletScore: number, fishScore: number): boolean {
    if (fishScore === 0) {
      return false;
    }

    const r = this.randomFloat();
    let caught = r <= bulletScore / fishScore;

    const jackpotMgr = this.jackpotManager;
    const userJackpot = jackpotMgr.getUserJackpot(this.userId);
    const payTotal = this.getPayTotal();

    const winGoldRate = jackpotMgr.getWinGoldRate();
    const loseGoldRate = jackpotMgr.getLoseGoldRate();
    const winGold = jackpotMgr.getWinGold();
    const loseGold = jackpotMgr.getLoseGold();

    const payRate = payTotal ? ((userJackpot + payTotal) / payTotal) * 100 : 0;

    if (winGoldRate && payRate > 100 && payRate > winGoldRate + 100) {
      caught = false;
    }
    if (loseGoldRate && payRate < 100 && 100 - payRate > loseGoldRate) {
      caught = true;
    }
    if (winGold && userJackpot > 0 && userJackpot > winGold) {
      caught = false;
    }
    if (loseGold && userJackpot < 0 && -userJackpot > loseGold) {
      caught = true;
    }

    this.logger.info(
      this.userId,
      "弹分",
      bulletScore,
      "鱼分",
      fishScore,
      "payRate",
      payRate,
      "caught",
      caught,
    );

    return caught;
  }

  balance(): number {
    return this.userCoin + this.fishCoin + this.fishCost;
  }

  recordIncome(_balance: number): void {
    // TODO: emit event for DB logging
  }

  addFishCoin(amount: number): void {
    this.fishCoin += amount;
  }

  getFishCoin(): number {
    return this.fishCoin;
  }

  getTotalCoin(): number {
    return this.userCoin + this.fishCoin + this.fishCost;
  }

  setUserCoin(coin: number): void {
    this.userCoin = coin;
  }

  getUserCoin(): number {
    return this.userCoin;
  }

  getFishFee(): number {
    return this.fishFee;
  }

  resetFishFee(): void {
    this.fishFee = 0;
  }

  private canCost(cost: number): boolean {
    return this.fishCoin + this.userCoin >= cost;
  }

  private getBaseScore(): number {
    const baseScore = this.config.getAttr("baseScore");
    if (typeof baseScore === "number") {
      return baseScore;
    }
    return this.baseScore;
  }

  private addBomb(fishId: number, bullet: Bullet): void {
    const bomb = new Bomb(this.nextBombId++, this.seatIndex, bullet, [fishId]);
    this.vBomb.set(bomb.getId(), bomb);
  }

  private getBomb(bombId: number): Bomb | undefined {
    return this.vBomb.get(bombId);
  }

  private removeBomb(bombId: number): void {
    this.vBomb.delete(bombId);
  }

  private isBombFishKind(kind: FishKind): boolean {
    return kind >= FISH_KIND_BOMB_START && kind <= FISH_KIND_BOMB_END;
  }

  private releaseSkill(_skillId: number): void {
    // TODO: implement skill release logic if needed
  }

  private random(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  private randomFloat(): number {
    return Math.random();
  }

  private getPayTotal(): number {
    // TODO: get from user repository
    return 0;
  }

  isRobot(): boolean {
    return false;
  }

  isTest(): boolean {
    return false;
  }
}

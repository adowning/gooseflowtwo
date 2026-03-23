import { BulletType } from "./FishGameConstants";

export interface BulletJson {
  seat: number;
  id: number;
  kind: number;
  mulriple: number;
  angle: number;
  lockFishId: number | null;
}

export class Bullet {
  private readonly seatIndex: number;
  private readonly id: number;
  private readonly kind: BulletType;
  private readonly mulriple: number;
  private readonly angle: number;
  private readonly lockFishId: number | null;

  constructor(
    seatIndex: number,
    id: number,
    kind: BulletType,
    mulriple: number,
    angle: number,
    lockFishId: number | null,
  ) {
    this.seatIndex = seatIndex;
    this.id = id;
    this.kind = kind;
    this.mulriple = mulriple;
    this.angle = angle;
    this.lockFishId = lockFishId;
  }

  getId(): number {
    return this.id;
  }

  getKind(): BulletType {
    return this.kind;
  }

  getAngle(): number {
    return this.angle;
  }

  getMulriple(): number {
    return this.mulriple;
  }

  isCannon(): boolean {
    return this.kind === BulletType.CANNON;
  }

  toJson(): BulletJson {
    return {
      seat: this.seatIndex,
      id: this.id,
      kind: this.kind,
      mulriple: this.mulriple,
      angle: this.angle,
      lockFishId: this.lockFishId,
    };
  }
}

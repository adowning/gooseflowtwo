import { FISH_SCORE, FishKind } from "./FishGameConstants";
import type { FishPath, FishPathJson } from "./FishPath";

export interface FishJson {
  id: number;
  kind: FishKind;
  path: FishPathJson;
  age: number;
  score: number;
  isFrozen: boolean;
  canChangeScore: boolean;
}

export interface FishLibrary {
  getPathLength(path: FishPath): number;
  getFishScore(kind: FishKind): number;
}

export interface StateManager {
  getNextFishId(): number;
  library: FishLibrary;
}

export class Fish {
  private readonly id: number;
  private readonly kind: FishKind;
  private readonly path: FishPath;
  private readonly life: number;
  private readonly birth: number;
  private score: number;
  private readonly shoal: boolean;

  private dead: boolean;
  private freezeCnt: number;
  private isFrozen: boolean;
  private freezeMilliseconds: number;
  private freezeBegin: number = 0;

  constructor(stateManager: StateManager, kind: FishKind, path: FishPath, shoal: boolean = false) {
    this.id = stateManager.getNextFishId();
    this.kind = kind;
    this.path = path;
    this.life = stateManager.library.getPathLength(this.path);
    this.score = stateManager.library.getFishScore(this.kind);
    this.birth = Date.now();
    this.dead = false;
    this.freezeCnt = 0;
    this.isFrozen = false;
    this.freezeMilliseconds = 0;
    this.shoal = shoal;
  }

  getId(): number {
    return this.id;
  }

  getKind(): FishKind {
    return this.kind;
  }

  getPath(): FishPath {
    return this.path;
  }

  getLife(): number {
    return this.life;
  }

  getBirth(): number {
    return this.birth;
  }

  getScore(): number {
    return this.score;
  }

  canChangeScore(): boolean {
    return this.kind === FishKind.KIND_21;
  }

  addScore(): number {
    if (this.kind === FishKind.KIND_21 && this.score < FISH_SCORE[21]!.max!) {
      return ++this.score;
    }
    return 0;
  }

  isDead(): boolean {
    if (this.dead) return this.dead;
    if (this.isFrozen) return false;
    if (!this.shoal && this.getAge() > this.life) {
      this.dead = true;
    }
    return this.dead;
  }

  freeze(): void {
    if (!this.isFrozen) {
      this.freezeBegin = Date.now();
      this.isFrozen = true;
    }
  }

  unfreeze(): void {
    if (this.isFrozen) {
      this.freezeMilliseconds += Date.now() - this.freezeBegin;
      this.isFrozen = false;
    }
  }

  getAge(): number {
    if (this.isFrozen) {
      return Math.ceil(((this.freezeBegin - this.birth - this.freezeMilliseconds) / 1000) * 30);
    }
    return Math.ceil(((Date.now() - this.birth - this.freezeMilliseconds) / 1000) * 30);
  }

  toJson(): FishJson {
    const json: FishJson = {
      id: this.id,
      kind: this.kind,
      path: this.path.toJson(),
      age: this.getAge(),
      score: this.score,
      isFrozen: this.isFrozen,
      canChangeScore: this.canChangeScore(),
    };
    return json;
  }
}

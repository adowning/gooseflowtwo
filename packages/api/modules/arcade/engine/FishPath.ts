export interface FishPathJson {
  kind: string;
  id: string;
  direction: string;
}

export class FishPath {
  kind: string;
  id: string;
  direction: string;

  constructor(kind: string, id: string, direction: string) {
    this.kind = kind;
    this.id = id;
    this.direction = direction;
  }

  toJson(): FishPathJson {
    return {
      kind: this.kind,
      id: this.id,
      direction: this.direction,
    };
  }
}

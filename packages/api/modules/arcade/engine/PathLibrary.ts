import { dirname, resolve } from "path";
import { FISH_SCORE, type FishKind, PathKind } from "./FishGameConstants";

export interface FishPathData {
  x: number[];
  y: number[];
  angle?: number[];
}

export class PathLibrary {
  private vPath: Map<number, Map<string, FishPathData>> = new Map();
  private basePath: string;

  constructor(basePath?: string) {
    this.basePath = basePath ?? resolve(dirname(__filename), "../path");
  }

  private getFilePath(kind: PathKind | number, id: string): string {
    switch (kind) {
      case PathKind.SPECIAL:
        return `${this.basePath}/special/${id}_new.json`;
      case PathKind.SMALL:
        return `${this.basePath}/small/${id}_new.json`;
      case PathKind.BIG:
        return `${this.basePath}/big/${id}_new.json`;
      case PathKind.HUGE:
        return `${this.basePath}/huge/${id}_new.json`;
      case PathKind.SHOAL_1:
        return `${this.basePath}/shoal_1/${id}_new.json`;
      case PathKind.SHOAL_2:
        return `${this.basePath}/shoal_2/${id}_new.json`;
      case PathKind.SHOAL_3:
        return `${this.basePath}/shoal_3/${id}_new.json`;
      case PathKind.SHOAL_4:
        return `${this.basePath}/shoal_4/${id}_new.json`;
      case PathKind.SHOAL_5:
        return `${this.basePath}/shoal_5/${id}_new.json`;
      default:
        throw new Error(`Unknown path kind: ${kind}`);
    }
  }

  getPathLength(path: { kind: PathKind | number; id: string }): FishPathData | null {
    const kindKey = path.kind;

    if (!this.vPath.has(kindKey)) {
      this.vPath.set(kindKey, new Map());
    }

    const kindPaths = this.vPath.get(kindKey)!;
    if (kindPaths.has(path.id)) {
      return kindPaths.get(path.id)!;
    }

    const filePath = this.getFilePath(path.kind, path.id);
    const file = Bun.file(filePath);
    if (!file.exists()) {
      console.warn(`Path file not found: ${filePath}`);
      return null;
    }

    const content = file.text() as unknown as string;
    const result: FishPathData = JSON.parse(content);

    kindPaths.set(path.id, result);
    return result;
  }

  getFishScore(fishKind: FishKind | number): number {
    const scoreConfig = FISH_SCORE[fishKind];
    if (!scoreConfig) {
      return 0;
    }

    const { min, max } = scoreConfig;
    if (max === null) {
      return min;
    }

    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
}

export const pathLibrary = new PathLibrary();

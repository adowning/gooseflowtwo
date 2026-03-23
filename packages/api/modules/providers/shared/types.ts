import type { ActiveSession } from "../../gameSession";

export interface GameUrlParams {
  gameName: string;
  gameId?: string | null;
  token: string;
  sessionId: string;
  version?: string;
  session?: ActiveSession;
}

export interface GameUrlResult {
  gameUrl: string;
  session?: ActiveSession;
  token: string;
}

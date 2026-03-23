/**
 * Game session factory — generates game session records.
 */
import { createId } from "@paralleldrive/cuid2";

export interface GeneratedGameSession {
  id: string;
  userId: string;
  walletId: string;
  operatorId: string;
  gameId: string;
  gameName: string;
  developer: string;
  status: "completed";
  createdAt: Date;
  updatedAt: Date;
}

export function createGameSession(
  userId: string,
  walletId: string,
  operatorId: string,
  gameId: string,
  gameName: string,
  developer: string,
  startTime: Date,
): GeneratedGameSession {
  return {
    id: createId(),
    userId,
    walletId,
    operatorId,
    gameId,
    gameName,
    developer,
    status: "completed",
    createdAt: startTime,
    updatedAt: startTime,
  };
}

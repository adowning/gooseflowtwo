/**
 * @file repositories/index.ts
 * @description Repository layer exports and factory.
 */

import { RedisClient } from "bun";

export { AgentProfileRepository } from "./agent-profile-repository";
export { GameSessionPersistenceAdapter } from "./gameSession/game-session-persistence";
export { GameSessionRepository } from "./gameSession/game-session-repository";
export { OperatorPersistenceAdapter } from "./operator/operator-persistence";
export { OperatorRepository } from "./operator/operator-repository";
export { type Cleanable, ShutdownManager, shutdownManager } from "./shutdown";
export { UserPersistenceAdapter } from "./user/user-persistence";
export { UserRepository } from "./user/user-repository";
export { WalletPersistenceAdapter } from "./wallet/wallet-persistence";
export { WalletRepository } from "./wallet/wallet-repository";

import { AgentProfileRepository } from "./agent-profile-repository";
import { GameSessionRepository } from "./gameSession/game-session-repository";
import { OperatorRepository } from "./operator/operator-repository";
import { UserRepository } from "./user/user-repository";
import { WalletRepository } from "./wallet/wallet-repository";

let globalRedis: RedisClient | null = null;

export function initRedis(url: string): RedisClient {
  if (!globalRedis) {
    console.log("Initializing Redis client with URL:", url);
    globalRedis = new RedisClient(url);
  }
  return globalRedis;
}

export function getRedis(): RedisClient {
  if (!globalRedis) {
    throw new Error("Redis not initialized. Call initRedis() first.");
  }
  return globalRedis;
}

export async function closeRedis(): Promise<void> {
  if (globalRedis) {
    globalRedis.close();
    globalRedis = null;
  }
}

let walletRepositoryInstance: WalletRepository | null = null;
let userRepositoryInstance: UserRepository | null = null;
let operatorRepositoryInstance: OperatorRepository | null = null;
let gameSessionRepositoryInstance: GameSessionRepository | null = null;
let agentProfileRepositoryInstance: AgentProfileRepository | null = null;

export function initRepositories(config?: {
  redisUrl: string;
  ttl?: number;
  debug?: boolean;
}): void {
  initRedis(config?.redisUrl || "redis://localhost:6379");

  walletRepositoryInstance = new WalletRepository({
    redis: getRedis(),
    ttl: config?.ttl || 300,
    debug: config?.debug,
  });

  userRepositoryInstance = new UserRepository({
    redis: getRedis(),
    ttl: config?.ttl || 300,
    debug: config?.debug,
    walletRepository: walletRepositoryInstance,
  });

  operatorRepositoryInstance = new OperatorRepository({
    redis: getRedis(),
    ttl: config?.ttl || 300,
    debug: config?.debug,
  });

  gameSessionRepositoryInstance = new GameSessionRepository({
    redis: getRedis(),
    ttl: config?.ttl || 300,
    debug: config?.debug,
  });

  agentProfileRepositoryInstance = new AgentProfileRepository({
    redis: getRedis(),
    ttl: config?.ttl || 300,
  });
}

export const repositories = {
  get wallet(): WalletRepository {
    if (!walletRepositoryInstance) {
      throw new Error("WalletRepository not initialized. Call initRepositories() first.");
    }
    return walletRepositoryInstance;
  },

  get user(): UserRepository {
    if (!userRepositoryInstance) {
      throw new Error("UserRepository not initialized. Call initRepositories() first.");
    }
    return userRepositoryInstance;
  },

  get operator(): OperatorRepository {
    if (!operatorRepositoryInstance) {
      throw new Error("OperatorRepository not initialized. Call initRepositories() first.");
    }
    return operatorRepositoryInstance;
  },

  get gameSession(): GameSessionRepository {
    if (!gameSessionRepositoryInstance) {
      throw new Error("GameSessionRepository not initialized. Call initRepositories() first.");
    }
    return gameSessionRepositoryInstance;
  },

  get agentProfile(): AgentProfileRepository {
    if (!agentProfileRepositoryInstance) {
      throw new Error("AgentProfileRepository not initialized. Call initRepositories() first.");
    }
    return agentProfileRepositoryInstance;
  },
};

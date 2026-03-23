/**
 * @file cache/index.ts
 * @description Cache layer exports and factory with registry-based management.
 */

import { RedisClient } from "bun";

// Import registry
import { registry } from "./registry";

// Import factory
import { entityConfigs, createPersistenceAdapter } from "./factory";

// Import base classes and interfaces
import {
	BaseCachedRepository,
	CachedRepository,
	GenericPersistenceAdapter,
	type CleanableRepository,
	type RepositoryConfig,
	type CachedRepositoryOptions,
} from "./base";

// Import shutdown manager
import { ShutdownManager, shutdownManager } from "./shutdown";

// Import repository classes from repositories subdirectory
import {
	AgentProfileRepository,
	GameSessionRepository,
	OperatorRepository,
	UserRepository,
	WalletRepository,
} from "./repositories";



// =============================================================================
// Redis Initialization
// =============================================================================

let globalRedis: RedisClient | null = null;

/**
 * Initialize Redis client singleton
 * @param url - Redis connection URL (default: redis://localhost:6379)
 * @returns RedisClient instance
 */
export function initRedis(url: string): RedisClient {
	if (!globalRedis) {
		console.log("Initializing Redis client with URL:", url);
		globalRedis = new RedisClient(url);
	}
	return globalRedis;
}

/**
 * Get the Redis client instance
 * @throws Error if Redis not initialized
 */
export function getRedis(): RedisClient {
	if (!globalRedis) {
		throw new Error("Redis not initialized. Call initRedis() first.");
	}
	return globalRedis;
}

/**
 * Close and cleanup Redis connection
 */
export async function closeRedis(): Promise<void> {
	if (globalRedis) {
		globalRedis.close();
		globalRedis = null;
	}
}

// =============================================================================
// Repository Initialization
// =============================================================================

/**
 * Configuration for initRepositories
 */
export interface InitRepositoriesConfig {
	/** Redis connection URL */
	redisUrl?: string;
	/** Cache TTL in seconds (default: 300) */
	ttl?: number;
	/** Enable debug logging */
	debug?: boolean;
}

/**
 * Initialize all repositories with dependency injection
 * @param config - Repository configuration options
 *
 * Registration order matters for dependencies:
 * 1. wallet (no dependencies)
 * 2. operator (no dependencies)
 * 3. gameSession (no dependencies)
 * 4. user (depends on wallet)
 * 5. agentProfile (no dependencies)
 */
export function initRepositories(config?: InitRepositoriesConfig): void {
	// Initialize Redis
	const redis = initRedis(config?.redisUrl || "redis://localhost:6379");

	// Create base repository config
	const baseConfig: RepositoryConfig = {
		redis,
		ttl: config?.ttl || 300,
		debug: config?.debug,
	};

	// Register repositories in dependency order

	// 1. WalletRepository (no dependencies)
	const walletRepository = new WalletRepository({ ...baseConfig });
	registry.register<WalletRepository>("wallet", walletRepository, baseConfig);

	// 2. OperatorRepository (no dependencies)
	const operatorRepository = new OperatorRepository({ ...baseConfig });
	registry.register<OperatorRepository>("operator", operatorRepository, baseConfig);

	// 3. GameSessionRepository (no dependencies)
	const gameSessionRepository = new GameSessionRepository({ ...baseConfig });
	registry.register<GameSessionRepository>("gameSession", gameSessionRepository, baseConfig);

	// 4. UserRepository (depends on wallet)
	const userRepository = new UserRepository({
		...baseConfig,
		walletRepository,
	});
	registry.register<UserRepository>("user", userRepository, baseConfig);

	// 5. AgentProfileRepository (no dependencies)
	const agentProfileRepository = new AgentProfileRepository({ ...baseConfig });
	registry.register<AgentProfileRepository>("agentProfile", agentProfileRepository, baseConfig);
}

// =============================================================================
// Type-Safe Repository Proxy
// =============================================================================

/**
 * Type-safe repository proxy using Proxy for dynamic access
 * Throws helpful errors if repository not initialized
 */
export const repositories = new Proxy(
	{},
	{
		get(_target, prop: string) {
			if (!registry.has(prop)) {
				throw new Error(
					`Repository '${prop}' not found. Did you forget to call initRepositories()? ` +
						`Available: ${registry.getNames().join(", ")}`,
				);
			}
			return registry.get(prop);
		},
	},
) as {
	wallet: WalletRepository;
	user: UserRepository;
	operator: OperatorRepository;
	gameSession: GameSessionRepository;
	agentProfile: AgentProfileRepository;
};

// =============================================================================
// Shutdown Functions
// =============================================================================

/**
 * Shutdown all repositories gracefully
 * @param timeoutMs - Maximum time to wait for flush (default: 10000ms)
 */
export async function shutdownRepositories(timeoutMs: number = 10000): Promise<void> {
	await registry.shutdown(timeoutMs);
	await closeRedis();
}

// =============================================================================
// Backward Compatibility - Legacy Exports
// =============================================================================

// These are kept for backward compatibility with existing code
export { registry, shutdownManager, ShutdownManager };

// Repository classes
export {
	AgentProfileRepository,
	GameSessionRepository,
	OperatorRepository,
	UserRepository,
	WalletRepository,
};

// Use GenericPersistenceAdapter from base instead (legacy persistence adapters removed)

// Base classes
export {
	BaseCachedRepository,
	CachedRepository,
	GenericPersistenceAdapter,
	type CleanableRepository,
	type RepositoryConfig,
	type CachedRepositoryOptions,
};

// Factory exports
export { entityConfigs, createPersistenceAdapter };

// Registry exports
export { getRepository } from "./registry";

// Type utilities
export {
	assertDefined,
	ensurePositive,
	firstOrNull,
	isDefined,
	isString,
	isNumber,
	undefinedToNull,
	safeGet,
} from "./utils";

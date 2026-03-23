/**
 * @file cache/repositories/agent-profile-repository.ts
 * @description AgentProfile repository using BaseCachedRepository with write-back caching.
 */

import type { RedisClient } from "bun";

import type { Database } from "../../connection";
import type { AgentProfile } from "../../tables";
import { BaseCachedRepository, type RepositoryConfig } from "../base";
import { createPersistenceAdapter } from "../factory";

/**
 * Configuration for AgentProfileRepository
 */
export interface AgentProfileRepositoryConfig extends RepositoryConfig {
  /** Redis client instance */
  redis: RedisClient;
  /** Database instance (optional, uses default if not provided) */
  db?: Database;
  /** Cache TTL in seconds (default: 300 = 5 minutes) */
  ttl?: number;
  /** Enable debug logging */
  debug?: boolean;
}

export class AgentProfileRepository extends BaseCachedRepository<AgentProfile> {
  constructor(config: AgentProfileRepositoryConfig) {
    // Create persistence adapter using factory
    const persistenceAdapter = createPersistenceAdapter("agentProfile", config.db);

    // Call base class constructor with options
    super(
      config,
      persistenceAdapter,
      {
        prefix: "agent:",
        flushIntervalMs: 1000,
        maxBatchSize: 100,
      },
    );
  }

  /**
   * Find profile by ID using read-through caching
   */
  async findById(id: string): Promise<AgentProfile | null> {
    return await this.cache.fetch(id, async () => {
      const result = await this.db.query.agentProfiles.findFirst({
        where: { id },
      });
      return (result as AgentProfile) || null;
    });
  }

  /**
   * Save profile using write-through caching
   * Also maintains the userId→profile pointer
   */
  async save(profile: AgentProfile): Promise<AgentProfile> {
    // Use write-through caching via base class
    await this.cache.write(profile.id, profile);

    // Also maintain userId mapping
    if (profile.userId) {
      await this.cache.set(`user:${profile.userId}`, profile, this.cache.config.ttl);
    }

    return profile;
  }

  /**
   * Delete profile using cache invalidation
   */
  async delete(id: string): Promise<void> {
    // Invalidate user pointer if we can find the profile first
    const profile = await this.cache.get<AgentProfile>(id);
    if (profile?.userId) {
      await this.cache.invalidate([`user:${profile.userId}`]);
    }
    await this.cache.invalidate([id]);
  }

  /**
   * Find profile by userId using pointer pattern.
   * Key: `agent:user:{userId}` → profile
   */
  async findByUserId(userId: string): Promise<AgentProfile | null> {
    const profile = await this.cache.get<AgentProfile>(`user:${userId}`);

    if (profile) {
      return profile;
    }

    // Fallback to DB
    const result = await this.db.query.agentProfiles.findFirst({
      where: { userId },
    });

    const profileData = (result as AgentProfile) || null;
    if (profileData) {
      // Populate cache with both id and user pointer
      await this.cache.set(profileData.id, profileData);
      await this.cache.set(`user:${userId}`, profileData, this.cache.config.ttl);
    }

    return profileData;
  }

  /**
   * Find profile by agentId (same as findById, added for semantic clarity)
   */
  async findByAgentId(agentId: string): Promise<AgentProfile | null> {
    return this.findById(agentId);
  }

  /**
   * Update profile with mutation function
   * Uses in-memory locking from base class for atomic updates
   */
  async update(
    userId: string,
    mutation: (profile: AgentProfile) => AgentProfile | Promise<AgentProfile>,
  ): Promise<AgentProfile | undefined> {
    return this.withLock(userId, async () => {
      const profile = await this.findByUserId(userId);
      if (!profile) return undefined;

      const updated = await mutation(profile);
      updated.updatedAt = new Date();
      return this.save(updated);
    });
  }

  /**
   * Increment agent stats using the update method which has proper locking
   */
  async incrementStats(
    userId: string,
    stats: {
      totalCustomers?: number;
      netCustomers?: number;
      netDeposited?: number;
      totalCommission?: number;
    },
  ): Promise<AgentProfile | undefined> {
    return this.update(userId, (profile) => {
      return {
        ...profile,
        totalCustomers: profile.totalCustomers + (stats.totalCustomers || 0),
        netCustomers: profile.netCustomers + (stats.netCustomers || 0),
        netDeposited: profile.netDeposited + (stats.netDeposited || 0),
        totalCommission: profile.totalCommission + (stats.totalCommission || 0),
        updatedAt: new Date(),
      };
    });
  }

  /**
   * Create a new profile
   */
  async create(profile: AgentProfile): Promise<AgentProfile> {
    return this.save(profile);
  }
}

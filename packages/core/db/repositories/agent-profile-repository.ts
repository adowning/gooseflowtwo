import type { RedisClient } from "bun";
import { eq } from "drizzle-orm";
import { CacheClient } from "../_archive/caching/cache";
import type { PersistenceAdapter, WriteQueueEntry } from "../_archive/caching/types";

import { type Database, useDatabase } from "../connection";
import type { AgentProfile } from "../tables/users/agent_profiles";
import { agentProfiles } from "../tables/users/agent_profiles";
import { CachedRepository } from "./base";
import { shutdownManager } from "./shutdown";

/**
 * Persistence adapter for AgentProfile
 */
class AgentProfilePersistenceAdapter implements PersistenceAdapter {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async flush(entries: WriteQueueEntry[]): Promise<void> {
    for (const entry of entries) {
      if (entry.operation === "set") {
        await this.persistSet(entry.value as AgentProfile);
      } else if (entry.operation === "delete") {
        await this.persistDelete(entry.key);
      }
    }
  }

  private async persistSet(data: AgentProfile): Promise<void> {
    await this.db.insert(agentProfiles).values(data).onConflictDoUpdate({
      target: agentProfiles.id,
      set: data,
    });
  }

  private async persistDelete(id: string): Promise<void> {
    await this.db.delete(agentProfiles).where(eq(agentProfiles.id, id));
  }
}

export interface AgentProfileRepositoryConfig {
  redis: RedisClient;
  db?: Database;
  ttl?: number;
}

export class AgentProfileRepository extends CachedRepository<AgentProfile> {
  private cache: CacheClient;
  private db: Database;

  constructor(config: AgentProfileRepositoryConfig) {
    super();
    this.db = config.db || useDatabase();

    this.cache = new CacheClient({
      enabled: true,
      redis: config.redis,
      strategy: "write-back",
      ttl: config.ttl || 300,
      prefix: "agent_profile:",
      writeBack: {
        flushIntervalMs: 1000,
        maxBatchSize: 100,
        persistence: new AgentProfilePersistenceAdapter(this.db),
      },
    });

    shutdownManager.register(this as any);
  }

  async findById(id: string): Promise<AgentProfile | null> {
    const cached = await this.cache.get<AgentProfile>(id);
    return cached ?? null;
  }

  async save(profile: AgentProfile): Promise<AgentProfile> {
    await this.cache.write(profile.id, profile);
    await this.cache.set(`user:${profile.userId}`, profile);
    return profile;
  }

  stop(): void {
    this.cache.shutdown();
  }

  async findByUserId(userId: string): Promise<AgentProfile | null> {
    const cached = await this.cache.get<AgentProfile>(`user:${userId}`);
    if (cached) return cached;

    const result = await this.db
      .select()
      .from(agentProfiles)
      .where(eq(agentProfiles.userId, userId))
      .limit(1);

    const profile = (result[0] as AgentProfile) || null;
    if (profile) {
      await this.cache.set(`user:${userId}`, profile);
      await this.cache.set(profile.id, profile);
    }
    return profile;
  }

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
      };
    });
  }

  async create(profile: AgentProfile): Promise<AgentProfile> {
    return this.save(profile);
  }
}

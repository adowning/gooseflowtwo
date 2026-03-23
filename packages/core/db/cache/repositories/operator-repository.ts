/**
 * @file cache/repositories/operator-repository.ts
 * @description Operator repository using BaseCachedRepository with write-back caching.
 */

import type { RedisClient } from "bun";

import type { Database } from "../../connection";
import type { OperatorWithProducts } from "../../tables";
import { BaseCachedRepository, type RepositoryConfig } from "../base";
import { createPersistenceAdapter } from "../factory";

/**
 * Configuration for OperatorRepository
 */
export interface OperatorRepositoryConfig extends RepositoryConfig {
  /** Redis client instance */
  redis: RedisClient;
  /** Database instance (optional, uses default if not provided) */
  db?: Database;
  /** Cache TTL in seconds (default: 300 = 5 minutes) */
  ttl?: number;
  /** Enable debug logging */
  debug?: boolean;
}

export class OperatorRepository extends BaseCachedRepository<OperatorWithProducts> {
  constructor(config: OperatorRepositoryConfig) {
    // Create persistence adapter using factory
    const persistenceAdapter = createPersistenceAdapter("operator", config.db);

    // Call base class constructor with options
    super(
      config,
      persistenceAdapter,
      {
        prefix: "operator:",
        flushIntervalMs: 1000,
        maxBatchSize: 100,
      },
    );
  }

  /**
   * Find operator by ID using read-through caching
   */
  async findById(id: string): Promise<OperatorWithProducts | null> {
    return await this.cache.fetch(id, async () => {
      const result = await this.db.query.operators.findFirst({
        where: { id },
        with: {
          products: true,
        },
      });
      return (result as OperatorWithProducts) || null;
    });
  }

  /**
   * Save operator using write-through caching
   */
  async save(operator: OperatorWithProducts): Promise<OperatorWithProducts> {
    // Use write-through caching via base class
    await this.cache.write(operator.id, operator);

    // Cache by slug for quick lookup
    if (operator.slug) {
      await this.cache.set(`slug:${operator.slug}`, operator.id, this.cache.config.ttl);
    }

    return operator;
  }

  /**
   * Delete operator using cache invalidation
   */
  async delete(id: string): Promise<void> {
    await this.cache.invalidate([id]);
  }

  async invalidatePattern(pattern: string): Promise<void> {
    await this.cache.invalidatePattern(pattern);
  }

  async findBySlug(slug: string): Promise<OperatorWithProducts | null> {
    const operatorId = await this.cache.get<string>(`slug:${slug}`);

    if (operatorId) {
      const operator = await this.cache.get<OperatorWithProducts>(operatorId);
      if (operator) return operator;
    }

    const operator = await this.db.query.operators.findFirst({
      where: { slug },
    });

    if (!operator) {
      return null;
    }

    await this.cache.set(operator.id, operator);
    await this.cache.set(`slug:${slug}`, operator.id, this.cache.config.ttl);

    return operator as OperatorWithProducts;
  }

  async updateWeeklyStats(
    operatorId: string,
    stats: Partial<
      Pick<
        OperatorWithProducts,
        | "weeklyTurnoverCredits"
        | "weeklyPayoutCredits"
        | "weeklyNetGgrCredits"
        | "weeklyGgrBonusCredits"
        | "weeklyGgrRealCredits"
      >
    >,
  ): Promise<OperatorWithProducts> {
    return (
      (await this.update(operatorId, (op) => {
        if (stats.weeklyTurnoverCredits !== undefined)
          op.weeklyTurnoverCredits = Number(stats.weeklyTurnoverCredits);
        if (stats.weeklyPayoutCredits !== undefined)
          op.weeklyPayoutCredits = Number(stats.weeklyPayoutCredits);
        if (stats.weeklyNetGgrCredits !== undefined)
          op.weeklyNetGgrCredits = Number(stats.weeklyNetGgrCredits);
        if (stats.weeklyGgrBonusCredits !== undefined)
          op.weeklyGgrBonusCredits = Number(stats.weeklyGgrBonusCredits);
        if (stats.weeklyGgrRealCredits !== undefined)
          op.weeklyGgrRealCredits = Number(stats.weeklyGgrRealCredits);
        op.updatedAt = new Date();
        return op;
      })) ??
      (() => {
        throw new Error(`Operator not found: ${operatorId}`);
      })()
    );
  }

  async updateBankBalance(operatorId: string, amount: number): Promise<OperatorWithProducts> {
    return (
      (await this.update(operatorId, (op) => {
        op.currentBankCreditBalance = Number(op.currentBankCreditBalance) + amount;
        op.updatedAt = new Date();
        return op;
      })) ??
      (() => {
        throw new Error(`Operator not found: ${operatorId}`);
      })()
    );
  }

  async issueCreditsFromBank(operatorId: string, amount: number): Promise<OperatorWithProducts> {
    const operator = await this.findById(operatorId);
    if (!operator) throw new Error(`Operator not found: ${operatorId}`);

    const currentBalance = Number(operator.currentBankCreditBalance);
    if (currentBalance < amount) {
      throw new Error(`Insufficient bank balance: have ${currentBalance}, need ${amount}`);
    }

    operator.currentBankCreditBalance = currentBalance - amount;
    operator.totalCreditsIssuedFromBank = Number(operator.totalCreditsIssuedFromBank) + amount;
    operator.updatedAt = new Date();
    return await this.save(operator);
  }

  async updateLoyaltyContribution(
    operatorId: string,
    amount: number,
  ): Promise<OperatorWithProducts> {
    return (
      (await this.update(operatorId, (op) => {
        op.totalLoyaltyContributionCents = Number(op.totalLoyaltyContributionCents) + amount;
        op.updatedAt = new Date();
        return op;
      })) ??
      (() => {
        throw new Error(`Operator not found: ${operatorId}`);
      })()
    );
  }

  async updatePlayerLiability(operatorId: string, amount: number): Promise<OperatorWithProducts> {
    return (
      (await this.update(operatorId, (op) => {
        op.currentPlayerLiabilityCredits = Number(op.currentPlayerLiabilityCredits) + amount;
        op.updatedAt = new Date();
        return op;
      })) ??
      (() => {
        throw new Error(`Operator not found: ${operatorId}`);
      })()
    );
  }

  async updateFiatStats(
    operatorId: string,
    stats: Partial<
      Pick<OperatorWithProducts, "lifetimeGrossCashInCents" | "totalDiscountsGrantedCents">
    >,
  ): Promise<OperatorWithProducts> {
    return (
      (await this.update(operatorId, (op) => {
        if (stats.lifetimeGrossCashInCents !== undefined)
          op.lifetimeGrossCashInCents = Number(stats.lifetimeGrossCashInCents);
        if (stats.totalDiscountsGrantedCents !== undefined)
          op.totalDiscountsGrantedCents = Number(stats.totalDiscountsGrantedCents);
        op.updatedAt = new Date();
        return op;
      })) ??
      (() => {
        throw new Error(`Operator not found: ${operatorId}`);
      })()
    );
  }

  async setEmergencyStop(
    operatorId: string,
    emergencyStop: boolean,
  ): Promise<OperatorWithProducts> {
    return (
      (await this.update(operatorId, (op) => {
        op.emergencyStop = emergencyStop;
        op.updatedAt = new Date();
        return op;
      })) ??
      (() => {
        throw new Error(`Operator not found: ${operatorId}`);
      })()
    );
  }

  async updatePrestige(operatorId: string, prestige: number): Promise<OperatorWithProducts> {
    return (
      (await this.update(operatorId, (op) => {
        op.prestige = prestige;
        op.updatedAt = new Date();
        return op;
      })) ??
      (() => {
        throw new Error(`Operator not found: ${operatorId}`);
      })()
    );
  }

  async updatePriceLevel(operatorId: string, priceLevel: number): Promise<OperatorWithProducts> {
    return (
      (await this.update(operatorId, (op) => {
        op.priceLevel = priceLevel;
        op.updatedAt = new Date();
        return op;
      })) ??
      (() => {
        throw new Error(`Operator not found: ${operatorId}`);
      })()
    );
  }

  async setActive(operatorId: string, isActive: boolean): Promise<OperatorWithProducts> {
    return (
      (await this.update(operatorId, (op) => {
        op.isActive = isActive;
        op.updatedAt = new Date();
        return op;
      })) ??
      (() => {
        throw new Error(`Operator not found: ${operatorId}`);
      })()
    );
  }

  async updateBalance(operatorId: string, amount: number): Promise<OperatorWithProducts> {
    return (
      (await this.update(operatorId, (op) => {
        op.balance = String(Number(op.balance) + amount);
        op.updatedAt = new Date();
        return op;
      })) ??
      (() => {
        throw new Error(`Operator not found: ${operatorId}`);
      })()
    );
  }

  async resetWeeklyStats(operatorId: string): Promise<OperatorWithProducts> {
    return (
      (await this.update(operatorId, (op) => {
        op.weeklyTurnoverCredits = 0;
        op.weeklyPayoutCredits = 0;
        op.weeklyNetGgrCredits = 0;
        op.weeklyGgrBonusCredits = 0;
        op.weeklyGgrRealCredits = 0;
        op.updatedAt = new Date();
        return op;
      })) ??
      (() => {
        throw new Error(`Operator not found: ${operatorId}`);
      })()
    );
  }

  async exists(operatorId: string): Promise<boolean> {
    const operator = await this.findById(operatorId);
    return operator !== null;
  }

  async isSlugAvailable(slug: string): Promise<boolean> {
    const operator = await this.findBySlug(slug);
    return operator === null;
  }
}

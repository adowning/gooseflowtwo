/**
 * @file repositories/operator/operator-persistence.ts
 * @description Operator persistence adapter for CacheClient write-back operations.
 */

import { eq } from "drizzle-orm";
import type { PersistenceAdapter, WriteQueueEntry } from "../../_archive/caching/types";
import { type Database, useDatabase } from "../../connection";
import { operators } from "../../schema";
import type { OperatorDraft, OperatorWithProducts } from "../../tables";

/**
 * Operator persistence adapter
 * Handles bulk DB flush operations from the CacheClient queue
 */
export class OperatorPersistenceAdapter implements PersistenceAdapter {
  private db: Database;

  constructor(db?: Database) {
    this.db = db || useDatabase();
  }

  /**
   * Flush queued entries into Postgres
   */
  async flush(entries: WriteQueueEntry[]): Promise<void> {
    for (const entry of entries) {
      if (entry.operation === "set") {
        await this.persistSet(entry.value as OperatorWithProducts);
      } else if (entry.operation === "delete") {
        await this.persistDelete(entry.key);
      }
    }
  }

  /**
   * Directly insert/update the operator
   */
  private async persistSet(operator: OperatorWithProducts): Promise<boolean> {
    try {
      // Convert date strings back to Date objects (Redis JSON serialization converts Dates to strings)
      const sanitizedOperator = {
        ...operator,
        createdAt: operator.createdAt ? new Date(operator.createdAt) : undefined,
        updatedAt: new Date(),
      };

      const existing = await this.db.query.operators.findFirst({
        where: { id: operator.id },
        with: {
          products: true,
        },
      });

      if (existing) {
        await this.db.update(operators).set(sanitizedOperator).where(eq(operators.id, operator.id));
      } else {
        const draft: OperatorDraft = {
          ...sanitizedOperator,
          createdAt: sanitizedOperator.createdAt || new Date(),
        };
        await this.db.insert(operators).values(draft);
      }
      return true;
    } catch (error) {
      console.error(`[OperatorPersistence] Failed to persist operator ${operator.id}:`, error);
      return false;
    }
  }

  /**
   * Delete an operator
   */
  private async persistDelete(id: string): Promise<void> {
    try {
      // Strip 'operator:' prefix if it was part of the generic cache key
      const pureId = id.replace(/^operator:/, "");
      await this.db.delete(operators).where(eq(operators.id, pureId));
    } catch (error) {
      console.error(`[OperatorPersistence] Delete failed for ${id}:`, error);
    }
  }
}

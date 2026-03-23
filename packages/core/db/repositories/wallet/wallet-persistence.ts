/**
 * @file repositories/wallet/wallet-persistence.ts
 * @description Wallet persistence adapter for DB operations backing the generic CacheClient.
 */

import { eq } from "drizzle-orm";
import type { PersistenceAdapter, WriteQueueEntry } from "../../_archive/caching/types";
import { type Database, useDatabase } from "../../connection";
import { wallets } from "../../schema";
import type { Wallet, WalletDraft } from "../../tables";

/**
 * Wallet persistence adapter
 * Handles bulk DB flush operations from the CacheClient queue
 */
export class WalletPersistenceAdapter implements PersistenceAdapter {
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
        await this.persistSet(entry.value as Wallet);
      } else if (entry.operation === "delete") {
        await this.persistDelete(entry.key);
      }
    }
  }

  /**
   * Directly insert/update the wallet
   */
  private async persistSet(wallet: Wallet): Promise<boolean> {
    try {
      // Convert date strings back to Date objects (Redis JSON serialization converts Dates to strings)
      const sanitizedWallet = {
        ...wallet,
        createdAt: wallet.createdAt ? new Date(wallet.createdAt) : undefined,
        updatedAt: new Date(),
      };

      const existing = await this.db.query.wallets.findFirst({
        where: { id: wallet.id },
      });

      if (existing) {
        await this.db.update(wallets).set(sanitizedWallet).where(eq(wallets.id, wallet.id));
      } else {
        const draft: WalletDraft = {
          ...sanitizedWallet,
          createdAt: sanitizedWallet.createdAt || new Date(),
        };
        console.warn("persistSet on wallet");
        await this.db.insert(wallets).values(draft);
      }
      return true;
    } catch (error) {
      console.error(`[WalletPersistence] Failed to persist wallet ${wallet.id}:`, error);
      return false;
    }
  }

  /**
   * Delete a wallet
   */
  private async persistDelete(id: string): Promise<void> {
    try {
      // Strip 'wallet:' prefix if it was part of the generic cache key
      const pureId = id.replace(/^wallet:/, "");
      await this.db.delete(wallets).where(eq(wallets.id, pureId));
    } catch (error) {
      console.error(`[WalletPersistence] Delete failed for ${id}:`, error);
    }
  }
}

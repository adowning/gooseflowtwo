/**
 * @file repositories/user/user-persistence.ts
 * @description User persistence adapter for CacheClient write-back operations.
 */

import { eq } from "drizzle-orm";
import type { PersistenceAdapter, WriteQueueEntry } from "../../_archive/caching/types";
import { type Database, useDatabase } from "../../connection";
import { users } from "../../schema";
import type { User, UserDraft } from "../../tables";

export class UserPersistenceAdapter implements PersistenceAdapter {
  private db: Database;

  constructor(db?: Database) {
    this.db = db || useDatabase();
  }

  async flush(entries: WriteQueueEntry[]): Promise<void> {
    for (const entry of entries) {
      if (entry.operation === "set") {
        await this.persistSet(entry.value as User);
      } else if (entry.operation === "delete") {
        await this.persistDelete(entry.key);
      }
    }
  }

  private async persistSet(user: User): Promise<void> {
    try {
      // Convert date strings back to Date objects (Redis JSON serialization converts Dates to strings)
      const draft: UserDraft = {
        id: user.id,
        createdAt: user.createdAt ? new Date(user.createdAt) : new Date(),
        updatedAt: new Date(),
        // Core User properties
        type: user.type,
        gender: user.gender,
        name: user.name,
        surname: user.surname,
        caption: user.caption,
        username: user.username,
        displayUsername: user.displayUsername,
        email: user.email,
        emailVerified: user.emailVerified,
        avatar: user.avatar,
        category: user.category,
        activeWalletId: user.activeWalletId,
        lastActivity: user.lastActivity ? new Date(user.lastActivity) : undefined,
        age: user.age,
        location: user.location,
        xp: user.xp,
        vipLevel: user.vipLevel,
        activeOperatorId: user.activeOperatorId,
        status: user.status,
        activeGameSessionId: user.activeGameSessionId,

        // Bot property
        isBot: user.isBot,

        // Profile options mapping
        roles: user.roles,
        phone: user.phone,
        focusedTaskId: user.focusedTaskId,
        prospectivePoints: user.prospectivePoints,
        permissions: user.permissions,
        notifications: user.notifications,
        referralCode: user.referralCode,
        cashtag: user.cashtag,
        cashtagName: user.cashtagName,
        phoneVerified: user.phoneVerified,
      };

      await this.db.insert(users).values(draft);
    } catch (error: any) {
      const isDuplicate =
        error?.code === "23505" ||
        error?.cause?.code === "23505" ||
        (error?.message || "").includes("duplicate key") ||
        (error?.cause?.message || "").includes("duplicate key") ||
        (error?.message || "").includes("unique constraint") ||
        (error?.cause?.message || "").includes("unique constraint");

      if (isDuplicate) {
        await this.update(user);
      } else {
        console.error(`[UserPersistence] Insert failed for ${user.id}:`, error);
      }
    }
  }

  private async update(user: User): Promise<void> {
    try {
      await this.db
        .update(users)
        .set({
          status: user.status,
          type: user.type,
          gender: user.gender,
          name: user.name,
          surname: user.surname,
          caption: user.caption,
          username: user.username,
          displayUsername: user.displayUsername,
          email: user.email,
          emailVerified: user.emailVerified,
          avatar: user.avatar,
          category: user.category,
          activeWalletId: user.activeWalletId,
          lastActivity: user.lastActivity ? new Date(user.lastActivity) : undefined,
          age: user.age,
          location: user.location,
          xp: user.xp,
          vipLevel: user.vipLevel,
          activeOperatorId: user.activeOperatorId,
          activeGameSessionId: user.activeGameSessionId,
          roles: user.roles,
          phone: user.phone,
          focusedTaskId: user.focusedTaskId,
          prospectivePoints: user.prospectivePoints,
          permissions: user.permissions,
          notifications: user.notifications,
          referralCode: user.referralCode,
          cashtag: user.cashtag,
          cashtagName: user.cashtagName,
          phoneVerified: user.phoneVerified,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id));
    } catch (error) {
      console.error(`[UserPersistence] Update failed for ${user.id}:`, error);
    }
  }

  private async persistDelete(id: string): Promise<void> {
    try {
      await this.db.delete(users).where(eq(users.id, id));
    } catch (error) {
      console.error(`[UserPersistence] Delete failed for ${id}:`, error);
    }
  }
}

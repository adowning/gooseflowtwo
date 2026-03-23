import {
  chatBans,
  chatBlocks,
  chatChannels,
  chatMessages,
  chatMotd,
  db,
  users,
} from "@cashflow/core";
import { eventBus } from "@cashflow/core/events";
import { and, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { checkRateLimit } from "./utils/rate-limiter";
import { sanitizeMessage } from "./utils/sanitize";

// Helper to compute DM key (sorted alphabetically)
function computeDmKey(userIdA: string, userIdB: string): string {
  const sorted = [userIdA, userIdB].sort();
  return `dm:${sorted.join(":")}`;
}

export const chatService = {
  async sendMessage(input: {
    channelId?: string;
    channelType: "channel" | "dm";
    dmKey?: string;
    content: string;
    senderId: string;
    senderUsername: string;
    senderAvatar?: string;
  }) {
    if (!input.channelId && !input.dmKey) {
      throw new Error("Either channelId or dmKey is required");
    }

    if (input.channelType === "channel" && !input.channelId) {
      throw new Error("channelId is required for channel messages");
    }
    if (input.channelType === "dm" && !input.dmKey) {
      throw new Error("dmKey is required for DM messages");
    }

    // 1. Rate limit check
    const rateCheck = await checkRateLimit(input.senderId, input.channelType);
    if (!rateCheck.allowed) {
      throw new Error("RATE_LIMIT_EXCEEDED");
    }

    // 2. Check if banned (simple query, check expires in JS)
    const bans = await db.select().from(chatBans).where(eq(chatBans.userId, input.senderId));
    const now = new Date();
    const hasActiveBan = bans.some((b) => {
      if (!b.isActive) return false;
      if (!b.expiresAt) return true;
      return b.expiresAt > now;
    });
    if (hasActiveBan) {
      throw new Error("USER_BANNED");
    }

    // 2.5. Validate DM key ownership (security)
    if (input.channelType === "dm" && input.dmKey) {
      const parts = input.dmKey.replace("dm:", "").split(":");
      if (!parts.includes(input.senderId)) {
        throw new Error("INVALID_DM_KEY");
      }

      const otherUserId = parts.find((id) => id !== input.senderId);
      if (otherUserId) {
        const blockCheck = await db
          .select()
          .from(chatBlocks)
          .where(
            or(
              and(eq(chatBlocks.blockerId, input.senderId), eq(chatBlocks.blockedId, otherUserId)),
              and(eq(chatBlocks.blockerId, otherUserId), eq(chatBlocks.blockedId, input.senderId)),
            ),
          )
          .limit(1);
        if (blockCheck.length > 0) {
          throw new Error("BLOCKED");
        }
      }
    }

    // 3. Sanitize content
    const sanitized = sanitizeMessage(input.content);

    // 4. Insert message
    const [message] = await db
      .insert(chatMessages)
      .values({
        channelId: input.channelId || null,
        channelType: input.channelType,
        dmKey: input.dmKey || null,
        senderId: input.senderId,
        content: sanitized,
      })
      .returning();

    if (!message) {
      throw new Error("Failed to create message");
    }

    // 5. Compute targetUserId for DMs
    let targetUserId: string | undefined;
    if (input.channelType === "dm" && input.dmKey) {
      const parts = input.dmKey.replace("dm:", "").split(":");
      targetUserId = parts.find((id) => id !== input.senderId);
    }

    // 6. Emit event
    eventBus.emit("chat.message", {
      messageId: message.id,
      channelId: message.channelId,
      channelType: message.channelType,
      dmKey: message.dmKey,
      senderId: input.senderId,
      senderUsername: input.senderUsername,
      senderAvatar: input.senderAvatar || null,
      content: sanitized,
      targetUserId,
      createdAt: message.createdAt.toISOString(),
    });

    return message;
  },

  async getHistory(input: {
    channelId?: string;
    dmKey?: string;
    cursor?: string;
    limit?: number;
    senderId?: string;
  }) {
    const limit = input.limit || 50;

    if (!input.channelId && !input.dmKey) {
      throw new Error("Either channelId or dmKey is required");
    }

    if (input.dmKey && input.senderId) {
      const parts = input.dmKey.replace("dm:", "").split(":");
      if (!parts.includes(input.senderId)) {
        throw new Error("INVALID_DM_KEY");
      }
    }

    let cursorCondition;

    if (input.cursor) {
      try {
        const { createdAt, id } = JSON.parse(Buffer.from(input.cursor, "base64").toString());
        cursorCondition = sql`(chat_messages.created_at, chat_messages.id) < (${new Date(createdAt)}, ${id})`;
      } catch {
        // Invalid cursor, ignore
      }
    }

    const baseCondition = input.dmKey
      ? and(eq(chatMessages.dmKey, input.dmKey), eq(chatMessages.isDeleted, false))
      : and(eq(chatMessages.channelId, input.channelId!), eq(chatMessages.isDeleted, false));

    if (!baseCondition) {
      throw new Error("Either channelId or dmKey is required");
    }

    const whereClause = cursorCondition ? and(baseCondition, cursorCondition) : baseCondition;

    const rawMessages = await db
      .select({
        id: chatMessages.id,
        channelId: chatMessages.channelId,
        channelType: chatMessages.channelType,
        dmKey: chatMessages.dmKey,
        senderId: chatMessages.senderId,
        content: chatMessages.content,
        createdAt: chatMessages.createdAt,
        isDeleted: chatMessages.isDeleted,
      })
      .from(chatMessages)
      .where(whereClause)
      .orderBy(desc(chatMessages.createdAt), desc(chatMessages.id))
      .limit(limit + 1);

    const senderIds = [...new Set(rawMessages.map((m) => m.senderId))];
    const senderMap = new Map<string, { id: string; username: string; avatar: string | null }>();
    if (senderIds.length > 0) {
      const senderUsers = await db
        .select({
          id: users.id,
          username: users.username,
          avatar: users.avatar,
        })
        .from(users)
        .where(inArray(users.id, senderIds));
      for (const user of senderUsers) {
        senderMap.set(user.id, user);
      }
    }

    const messages = rawMessages.map((m) => ({
      ...m,
      sender: senderMap.get(m.senderId) || null,
    }));

    const hasMore = messages.length > limit;
    const results = hasMore ? messages.slice(0, limit) : messages;

    let nextCursor: string | undefined;
    if (hasMore && results.length > 0) {
      const last = results[results.length - 1];
      if (!last) {
        throw new Error("Failed to get last message");
      }
      nextCursor = Buffer.from(
        JSON.stringify({
          createdAt: last.createdAt.toISOString(),
          id: last.id,
        }),
      ).toString("base64");
    }

    return { messages: results, nextCursor, hasMore };
  },

  async listChannels() {
    return db.select().from(chatChannels).where(eq(chatChannels.isActive, true));
  },

  // DM Methods
  async startDM(senderId: string, targetUserId: string) {
    if (senderId === targetUserId) {
      throw new Error("CANNOT_DM_SELF");
    }

    const dmKey = computeDmKey(senderId, targetUserId);

    const existingBlock = await db
      .select()
      .from(chatBlocks)
      .where(and(eq(chatBlocks.blockerId, targetUserId), eq(chatBlocks.blockedId, senderId)))
      .limit(1);

    if (existingBlock.length > 0) {
      throw new Error("BLOCKED_BY_USER");
    }

    return { dmKey };
  },

  async listDMs(userId: string) {
    const recentMessages = await db
      .select({
        dmKey: chatMessages.dmKey,
        senderId: chatMessages.senderId,
        content: chatMessages.content,
        createdAt: chatMessages.createdAt,
      })
      .from(chatMessages)
      .where(
        and(
          isNull(chatMessages.channelId),
          sql`(${chatMessages.dmKey} LIKE ${`dm:${userId}:%`}) OR (${chatMessages.dmKey} LIKE ${`dm:%:${userId}`})`,
        ),
      )
      .orderBy(desc(chatMessages.createdAt))
      .limit(500);

    const dmMap = new Map<string, { lastMessage: string; lastMessageAt: Date; senderId: string }>();
    for (const msg of recentMessages) {
      if (!msg.dmKey) continue;
      if (!dmMap.has(msg.dmKey)) {
        dmMap.set(msg.dmKey, {
          lastMessage: msg.content,
          lastMessageAt: msg.createdAt,
          senderId: msg.senderId,
        });
      }
    }

    const uniqueDMs = Array.from(dmMap.entries()).slice(0, 100);

    const targetUserIds = uniqueDMs
      .map(([dmKey]) => {
        const parts = dmKey.replace("dm:", "").split(":");
        return parts.find((p) => p !== userId) || "";
      })
      .filter(Boolean);

    const targetUserMap = new Map<
      string,
      { id: string; username: string; avatar: string | null }
    >();
    if (targetUserIds.length > 0) {
      const targetUsers = await db
        .select({
          id: users.id,
          username: users.username,
          avatar: users.avatar,
        })
        .from(users)
        .where(inArray(users.id, targetUserIds));
      for (const user of targetUsers) {
        targetUserMap.set(user.id, user);
      }
    }

    const results: Array<{
      dmKey: string;
      targetUserId: string;
      targetUser: {
        id: string;
        username: string;
        avatar: string | null;
      } | null;
      lastMessage: string;
      lastMessageAt: Date;
      unreadCount: number;
    }> = [];

    for (const [dmKey, data] of uniqueDMs) {
      const parts = dmKey.replace("dm:", "").split(":");
      const targetUserId = parts.find((p) => p !== userId) || "";

      results.push({
        dmKey,
        targetUserId,
        targetUser: targetUserMap.get(targetUserId) || null,
        lastMessage: data.lastMessage,
        lastMessageAt: data.lastMessageAt,
        unreadCount: 0,
      });
    }

    return results.sort((a, b) => b.lastMessageAt.getTime() - a.lastMessageAt.getTime());
  },

  async sendDM(input: {
    targetUserId: string;
    content: string;
    senderId: string;
    senderUsername: string;
    senderAvatar?: string;
  }) {
    const dmKey = computeDmKey(input.senderId, input.targetUserId);
    return this.sendMessage({
      channelType: "dm",
      dmKey,
      content: input.content,
      senderId: input.senderId,
      senderUsername: input.senderUsername,
      senderAvatar: input.senderAvatar,
    });
  },

  // Block Methods
  async blockUser(blockerId: string, blockedId: string) {
    if (blockerId === blockedId) {
      throw new Error("CANNOT_BLOCK_SELF");
    }

    const existing = await db
      .select()
      .from(chatBlocks)
      .where(and(eq(chatBlocks.blockerId, blockerId), eq(chatBlocks.blockedId, blockedId)))
      .limit(1);

    if (existing.length > 0) {
      return { success: true, message: "Already blocked" };
    }

    await db.insert(chatBlocks).values({
      blockerId,
      blockedId,
    });

    return { success: true };
  },

  async unblockUser(blockerId: string, blockedId: string) {
    await db
      .delete(chatBlocks)
      .where(and(eq(chatBlocks.blockerId, blockerId), eq(chatBlocks.blockedId, blockedId)));

    return { success: true };
  },

  async listBlocked(userId: string) {
    const blocks = await db.select().from(chatBlocks).where(eq(chatBlocks.blockerId, userId));

    const blockedIds = blocks.map((b) => b.blockedId);

    let blockedUsersList: Array<{
      id: string;
      username: string;
      avatar: string | null;
    }> = [];
    if (blockedIds.length > 0) {
      const blockedUsers = await db
        .select({
          id: users.id,
          username: users.username,
          avatar: users.avatar,
        })
        .from(users)
        .where(inArray(users.id, blockedIds));
      blockedUsersList = blockedUsers;
    }

    return blockedUsersList;
  },

  // Ban Methods (Admin only)
  async banUser(input: { userId: string; bannedBy: string; reason?: string; duration?: number }) {
    const existingBan = await db
      .select()
      .from(chatBans)
      .where(and(eq(chatBans.userId, input.userId), eq(chatBans.isActive, true)))
      .limit(1);

    if (existingBan.length > 0) {
      throw new Error("USER_ALREADY_BANNED");
    }

    const expiresAt = input.duration ? new Date(Date.now() + input.duration * 1000) : null;

    await db.insert(chatBans).values({
      userId: input.userId,
      bannedBy: input.bannedBy,
      reason: input.reason || null,
      expiresAt: expiresAt,
      isActive: true,
    });

    return { success: true };
  },

  async unbanUser(userId: string) {
    await db.update(chatBans).set({ isActive: false }).where(eq(chatBans.userId, userId));

    return { success: true };
  },

  async listBans() {
    const now = new Date();
    const bans = await db.select().from(chatBans).where(eq(chatBans.isActive, true));

    const activeBans = bans.filter((b) => {
      if (!b.expiresAt) return true;
      return b.expiresAt > now;
    });

    const userIds = [
      ...new Set([...activeBans.map((b) => b.userId), ...activeBans.map((b) => b.bannedBy)]),
    ];

    const userMap = new Map<string, { id: string; username: string; avatar: string | null }>();
    if (userIds.length > 0) {
      const userRecords = await db
        .select({
          id: users.id,
          username: users.username,
          avatar: users.avatar,
        })
        .from(users)
        .where(inArray(users.id, userIds));
      for (const user of userRecords) {
        userMap.set(user.id, user);
      }
    }

    const enrichedBans = activeBans.map((ban) => ({
      ...ban,
      user: userMap.get(ban.userId) || null,
      bannedByUser: userMap.get(ban.bannedBy) || null,
    }));

    return enrichedBans;
  },

  // MOTD Methods
  async getMOTD() {
    const [motd] = await db.select().from(chatMotd).limit(1);

    if (!motd) {
      return null;
    }

    if (motd.updatedBy) {
      const [updatedByUser] = await db
        .select({
          id: users.id,
          username: users.username,
        })
        .from(users)
        .where(eq(users.id, motd.updatedBy))
        .limit(1);

      return {
        content: motd.content,
        updatedAt: motd.updatedAt,
        updatedBy: updatedByUser,
      };
    }

    return {
      content: motd.content,
      updatedAt: motd.updatedAt,
      updatedBy: null,
    };
  },

  async setMOTD(content: string, updatedBy: string) {
    const existing = await db.select().from(chatMotd).limit(1);

    if (existing.length > 0) {
      const motd = existing[0];
      if (motd) {
        await db
          .update(chatMotd)
          .set({ content, updatedBy, updatedAt: new Date() })
          .where(eq(chatMotd.id, motd.id));
      }
    } else {
      await db.insert(chatMotd).values({
        id: "default",
        content,
        updatedBy,
      });
    }

    return { success: true };
  },
};

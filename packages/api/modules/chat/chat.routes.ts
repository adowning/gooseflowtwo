import { z } from "zod";
import { authed } from "../../libs/context";
import { chatService } from "./chat.service";

const sendSchema = z.object({
  channelId: z.string().optional(),
  channelType: z.enum(["channel", "dm"]).default("channel"),
  dmKey: z.string().optional(),
  content: z.string().max(500),
});

const historySchema = z.object({
  channelId: z.string().optional(),
  dmKey: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.number().min(1).max(100).default(50),
});

const dmStartSchema = z.object({
  targetUserId: z.string(),
});

const dmSendSchema = z.object({
  targetUserId: z.string(),
  content: z.string().max(500),
});

const blockSchema = z.object({
  targetUserId: z.string(),
});

const banSchema = z.object({
  userId: z.string(),
  reason: z.string().optional(),
  duration: z.number().optional(),
});

const unbanSchema = z.object({
  userId: z.string(),
});

const motdSchema = z.object({
  content: z.string().max(1000),
});

function isAdmin(context: { userContext: { user: { roles?: string[] } } }): boolean {
  const roles = context.userContext.user.roles || [];
  return roles.includes("admin") || roles.includes("super_admin");
}

export const chatRouter = {
  send: authed.input(sendSchema).handler(async ({ input, context }) => {
    return chatService.sendMessage({
      ...input,
      senderId: context.userContext.user.id,
      senderUsername: context.userContext.user.username,
      senderAvatar: context.userContext.user.avatar || undefined,
    });
  }),

  history: authed.input(historySchema).handler(async ({ input, context }) => {
    return chatService.getHistory({
      ...input,
      senderId: context.userContext.user.id,
    });
  }),

  channels: authed.handler(async () => {
    return chatService.listChannels();
  }),

  // DM Endpoints
  "dm.start": authed.input(dmStartSchema).handler(async ({ input, context }) => {
    return chatService.startDM(context.userContext.user.id, input.targetUserId);
  }),

  "dm.list": authed.handler(async ({ context }) => {
    return chatService.listDMs(context.userContext.user.id);
  }),

  "dm.history": authed.input(historySchema).handler(async ({ input, context }) => {
    return chatService.getHistory({
      ...input,
      senderId: context.userContext.user.id,
    });
  }),

  "dm.send": authed.input(dmSendSchema).handler(async ({ input, context }) => {
    return chatService.sendDM({
      targetUserId: input.targetUserId,
      content: input.content,
      senderId: context.userContext.user.id,
      senderUsername: context.userContext.user.username,
      senderAvatar: context.userContext.user.avatar || undefined,
    });
  }),

  // Block Endpoints
  block: authed.input(blockSchema).handler(async ({ input, context }) => {
    return chatService.blockUser(context.userContext.user.id, input.targetUserId);
  }),

  unblock: authed.input(blockSchema).handler(async ({ input, context }) => {
    return chatService.unblockUser(context.userContext.user.id, input.targetUserId);
  }),

  blocked: authed.handler(async ({ context }) => {
    return chatService.listBlocked(context.userContext.user.id);
  }),

  // Ban Endpoints (Admin only)
  ban: authed.input(banSchema).handler(async ({ input, context }) => {
    if (!isAdmin(context)) {
      throw new Error("ADMIN_ONLY");
    }
    return chatService.banUser({
      userId: input.userId,
      bannedBy: context.userContext.user.id,
      reason: input.reason,
      duration: input.duration,
    });
  }),

  unban: authed.input(unbanSchema).handler(async ({ input, context }) => {
    if (!isAdmin(context)) {
      throw new Error("ADMIN_ONLY");
    }
    return chatService.unbanUser(input.userId);
  }),

  bans: authed.handler(async ({ context }) => {
    if (!isAdmin(context)) {
      throw new Error("ADMIN_ONLY");
    }
    return chatService.listBans();
  }),

  // MOTD Endpoints
  "motd.get": authed.handler(async () => {
    return chatService.getMOTD();
  }),

  "motd.set": authed.input(motdSchema).handler(async ({ input, context }) => {
    if (!isAdmin(context)) {
      throw new Error("ADMIN_ONLY");
    }
    return chatService.setMOTD(input.content, context.userContext.user.id);
  }),
};

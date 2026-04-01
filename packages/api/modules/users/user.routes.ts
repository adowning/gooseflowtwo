import type { UserContext, UserWithRelations } from "@cashflow/core";
import z from "zod";
import { authed } from "../../libs/context";
import { logger } from "../../utils/logger";
import { affiliateService } from "../affiliates/affiliate.service";
import { presenceService } from "./presence.service";
import { usersService } from "./users.service";

const UserIdSchema = z.object({
  id: z.string().min(1, "User ID is required"),
});

const PaginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  perPage: z.coerce.number().min(1).max(100).default(20),
});

const UserIdWithPaginationSchema = UserIdSchema.merge(PaginationSchema);

/**
 * GET /rpc/users/getMe
 * Returns the current authenticated user details
 */
const getMe = authed.handler(async ({ context }): Promise<UserContext> => {
  return context.userContext;
});

const getOnline = authed.handler(async () => {
  return presenceService.getOnlineUsersSnapshot();
});

/**
 * GET /api/users/:id/deposit-logs
 * Gets paginated deposit logs for a user
 */
const getDepositLogs = authed.input(UserIdWithPaginationSchema).handler(async ({ input }) => {
  return usersService.getDepositLogs(input.id, {
    page: input.page,
    perPage: input.perPage,
  });
});

const getUserById = authed.input(z.object({ id: z.string() })).handler(async ({ input }) => {
  return usersService.getUserById(input.id);
});

const PatchUserSchema = z.object({
  username: z.string().optional(),
  location: z.string().optional(),
  gender: z.enum(["male", "female", "unknown"]).optional(),
  age: z.number().int().optional(),
  avatar: z.string().optional(),
  cashtag: z.string().optional(),
  cashtagName: z.string().optional(),
  id: z.string().optional(), // Ignored but included for frontend compatibility
});

const patch = authed.input(PatchUserSchema).handler(async ({ context, input }) => {
  const userId = context.userContext.user.id;
  return usersService.updateUserProfile(userId, input);
});

const get = authed.input(z.void()).handler(async () => {
  return { success: true, data: [] };
});

const streaming = authed.handler(async function* () {
  yield { message: { type: "heartbeat" } };
});

const getMyGameStats = authed.handler(async ({ context }) => {
  const user = context.userContext.user;
  return usersService.getMyGameStats(user.id);
});

const getRecentGames = authed
  .input(z.object({ id: z.string(), page: z.number(), limit: z.number() }))
  .handler(async ({ input }) => {
    logger.debug("getrecnet games called");
    return usersService.getRecentGames(input.id, input.page, input.limit);
  });

/**
 * POST /rpc/users/updateBot
 * Updates a user's bot properties (isBot, image, emailVerified)
 * Used by the bot system to configure newly registered bot accounts
 */
const updateBot = authed
  .input(
    z.object({
      isBot: z.boolean().optional(),
      image: z.string().optional(),
      emailVerified: z.boolean().optional(),
    }),
  )
  .handler(async ({ context, input }) => {
    const userId = context.userContext.user.id;
    return usersService.updateBotProperties(userId, input);
  });

/**
 * POST /rpc/users/phone/sendCode
 * Sends a phone verification code via SMS
 */
const sendPhoneCode = authed
  .input(
    z.object({
      phone: z.string().min(10).max(15),
    }),
  )
  .handler(async ({ context, input }) => {
    const userId = context.userContext.user.id;
    return usersService.sendPhoneVerificationCode(userId, {
      phone: input.phone,
    });
  });

/**
 * POST /rpc/users/phone/verify
 * Verifies a phone number with the provided code
 */
const verifyPhoneCode = authed
  .input(
    z.object({
      code: z.string().length(4),
    }),
  )
  .handler(async ({ context, input }) => {
    const userId = context.userContext.user.id;
    return usersService.verifyPhoneCode(userId, { code: input.code });
  });

/**
 * GET /rpc/users/listUsers
 * Lists all users with pagination and sorting
 */
const listUsers = authed
  .input(
    z.object({
      page: z.coerce.number().min(1).default(1),
      perPage: z.coerce.number().min(1).max(100).default(20),
      sortKey: z.string().optional(),
      sortDirection: z.enum(["asc", "desc"]).optional(),
      operatorId: z.string().optional(),
    }),
  )
  .handler(async ({ input }) => {
    const { page, perPage, sortKey, sortDirection, operatorId } = input;

    const result = await usersService.listUsers(
      operatorId,
      { page, perPage },
      sortKey && sortDirection ? { key: sortKey, direction: sortDirection } : undefined,
    );

    return {
      data: result.data as unknown as UserWithRelations[],
      pagination: result.pagination,
    };
  });

/**
 * GET /rpc/users/allUserNames
 * Returns a list of all user IDs and display names
 */
const allUserNames = authed.handler(async () => {
  return usersService.getAllUserNames();
});

/**
 * GET /rpc/users/search
 * Searches users by username for DM initiation
 * Returns minimal info: id, username, avatar
 */
const search = authed
  .input(z.object({ query: z.string().min(1).max(100) }))
  .handler(async ({ input, context }) => {
    const operatorId = context.userContext.user.activeOperatorId;
    const results = await usersService.searchUsers(input.query, operatorId);
    return results.map((u) => ({
      id: u.id,
      username: u.username,
      avatar: u.avatar || null,
    }));
  });

// ============================================================================
// Referrals Sub-Router
// ============================================================================

const ReferralsListSchema = PaginationSchema;

/**
 * GET /rpc/users/referrals/list
 * Returns list of users referred by this agent
 * Delegated to affiliateService.getReferralList
 */
const referralsList = authed.input(ReferralsListSchema).handler(async ({ context, input }) => {
  return affiliateService.getReferralList(context.userContext.user.id, input.page, input.perPage);
});

/**
 * GET /rpc/users/referrals/stats
 * Returns referral statistics for the current agent
 * Delegated to affiliateService.getReferralStats
 */
const referralsStats = authed.handler(async ({ context }) => {
  return affiliateService.getReferralStats(context.userContext.user.id);
});

export const usersRouter = {
  getMe,
  getDepositLogs,
  getUserById,
  patch,
  get,
  streaming,
  getMyGameStats,
  updateBot,
  listUsers,
  allUserNames,
  search,
  getRecentGames,
  getOnline,
  referrals: {
    list: referralsList,
    stats: referralsStats,
  },
  phone: {
    sendCode: sendPhoneCode,
    verify: verifyPhoneCode,
  },
};

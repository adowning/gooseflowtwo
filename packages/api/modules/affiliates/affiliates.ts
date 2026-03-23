import { affiliateWithdrawals, agentTree, db, users } from "@cashflow/core";
import { repositories } from "@cashflow/core/db";
import { ORPCError } from "@orpc/server";
import { and, desc, eq, sql } from "drizzle-orm";
import z from "zod";
import { authed, publicProcedure } from "../../orpc.router";
import { affiliateService } from "./affiliate.service";
import { createId } from "@paralleldrive/cuid2";

// Pagination schema
const PaginationSchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(50),
});

export const affiliatesRouter = {
  // Get dashboard stats (real-time payable balance calculation)
  dashboard: authed.input(z.object({})).handler(async ({ context }) => {
    return await affiliateService.getAgentDashboard(context.userContext.user.id);
  }),

  // Get withdrawal history with pagination
  withdrawals: authed
    .input(
      PaginationSchema.extend({
        status: z.enum(["pending", "processing", "completed", "rejected", "cancelled"]).optional(),
      }),
    )
    .handler(async ({ context, input }) => {
      const offset = (input.page - 1) * input.limit;

      const whereConditions = [eq(affiliateWithdrawals.agentId, context.userContext.user.id)];

      if (input.status) {
        whereConditions.push(eq(affiliateWithdrawals.status, input.status));
      }

      const withdrawals = await db
        .select()
        .from(affiliateWithdrawals)
        .where(and(...whereConditions))
        .orderBy(desc(affiliateWithdrawals.createdAt))
        .limit(input.limit)
        .offset(offset);

      const totalCount = await db
        .select({ count: sql<number>`COUNT(*)` })
        .from(affiliateWithdrawals)
        .where(and(...whereConditions));

      return {
        data: withdrawals,
        pagination: {
          page: input.page,
          limit: input.limit,
          total: totalCount[0]?.count || 0,
        },
      };
    }),

  // Request withdrawal with $20.00 minimum validation
  requestWithdrawal: authed
    .input(
      z.object({
        amountCents: z.number().min(2000), // $20.00 minimum
        method: z.enum(["bank_transfer", "crypto", "cashapp", "internal_balance"]),
        destination: z.string().min(1),
      }),
    )
    .handler(async ({ context, input }) => {
      const withdrawalId = await affiliateService.requestWithdrawal(
        context.userContext.user.id,
        input.amountCents,
        input.method,
        input.destination,
      );
      return { withdrawalId };
    }),

  // Cancel withdrawal (agent can cancel pending withdrawals)
  cancelWithdrawal: authed
    .input(
      z.object({
        withdrawalId: z.string(),
      }),
    )
    .handler(async ({ context, input }) => {
      await affiliateService.cancelWithdrawal(input.withdrawalId, context.userContext.user.id);
      return { success: true };
    }),

  // Admin: Approve withdrawal
  approveWithdrawal: authed
    .input(
      z.object({
        withdrawalId: z.string(),
      }),
    )
    .handler(async ({ context, input }) => {
      await affiliateService.approveWithdrawal(input.withdrawalId, context.userContext.user.id);
      return { success: true };
    }),

  // Admin: Reject withdrawal
  rejectWithdrawal: authed
    .input(
      z.object({
        withdrawalId: z.string(),
        note: z.string(),
      }),
    )
    .handler(async ({ context, input }) => {
      await affiliateService.rejectWithdrawal(
        input.withdrawalId,
        context.userContext.user.id,
        input.note,
      );
      return { success: true };
    }),

  // Get agent hierarchy (for dashboard display)
  agentTree: authed.input(z.object({})).handler(async ({ context }) => {
    const hierarchy = await affiliateService.getAgentHierarchy(context.userContext.user.id);
    return { hierarchy };
  }),

  // Get lifetime stats for GGR breakdown
  lifetimeStats: authed.input(z.object({})).handler(async ({ context }) => {
    const hierarchy = await affiliateService.getAgentHierarchy(context.userContext.user.id);
    const directStats = await affiliateService.getLifetimeBetsAndWins(hierarchy.directCustomers);
    const subStats = await affiliateService.getLifetimeBetsAndWins(hierarchy.subAgentCustomers);
    const subSubStats = await affiliateService.getLifetimeBetsAndWins(
      hierarchy.subSubAgentCustomers,
    );

    return {
      direct: {
        bets: directStats.bets,
        wins: directStats.wins,
        ggr: directStats.bets - directStats.wins,
      },
      subAgents: {
        bets: subStats.bets,
        wins: subStats.wins,
        ggr: subStats.bets - subStats.wins,
      },
      subSubAgents: {
        bets: subSubStats.bets,
        wins: subSubStats.wins,
        ggr: subSubStats.bets - subSubStats.wins,
      },
      total: {
        bets: directStats.bets + subStats.bets + subSubStats.bets,
        wins: directStats.wins + subStats.wins + subSubStats.wins,
        ggr:
          directStats.bets -
          directStats.wins +
          (subStats.bets - subStats.wins) +
          (subSubStats.bets - subSubStats.wins),
      },
    };
  }),

  // Get affiliate dashboard data and referred users
  getData: authed.input(z.object({})).handler(async ({ context }) => {
    const dashboard = await affiliateService.getAgentDashboard(context.userContext.user.id);

    // Get referred users (direct customers)
    const directCustomers = await db
      .select({
        id: users.id,
        username: users.username,
        avatar: users.avatar,
        createdAt: users.createdAt,
      })
      .from(agentTree)
      .innerJoin(users, eq(users.id, agentTree.descendantId))
      .where(and(eq(agentTree.ancestorId, context.userContext.user.id), eq(agentTree.depth, 1)));

    return {
      success: true,
      data: dashboard,
      referred: directCustomers || [],
    };
  }),

  // Update affiliate referral code
  updateCode: authed
    .input(
      z.object({
        code: z.string().min(1).max(50),
      }),
    )
    .handler(async ({ context, input }) => {
      // Check if code is already taken
      const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.referralCode, input.code))
        .limit(1);

      if (existing.length > 0) {
        throw new ORPCError("BAD_REQUEST", {
          message: "This referral code is already taken",
        });
      }

      // Update user's referral code
      await db
        .update(users)
        .set({ referralCode: input.code })
        .where(eq(users.id, context.userContext.user.id));

      // Return updated dashboard
      const dashboard = await affiliateService.getAgentDashboard(context.userContext.user.id);

      return {
        success: true,
        data: dashboard,
      };
    }),

  // Claim a referral code (link to parent agent)
  claimCode: authed
    .input(
      z.object({
        code: z.string().min(1).max(50),
      }),
    )
    .handler(async ({ context, input }) => {
      // Find agent by referral code
      const agentResult = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.referralCode, input.code))
        .limit(1);

      if (!agentResult.length) {
        throw new ORPCError("BAD_REQUEST", {
          message: "Invalid referral code",
        });
      }

      const agent = agentResult[0];
      if (!agent?.id) {
        throw new ORPCError("BAD_REQUEST", {
          message: "Invalid referral code",
        });
      }

      // Update user's parent agent in tree
      await affiliateService.attachToTree(context.userContext.user.id, agent.id);

      return {
        success: true,
      };
    }),

  // Claim affiliate earnings (request withdrawal)
  claimEarnings: authed
    .input(
      z.object({
        amountCents: z.number().min(2000), // $20.00 minimum
        method: z.enum(["bank_transfer", "crypto", "cashapp", "internal_balance"]),
        destination: z.string().min(1),
      }),
    )
    .handler(async ({ context, input }) => {
      const withdrawalId = await affiliateService.requestWithdrawal(
        context.userContext.user.id,
        input.amountCents,
        input.method,
        input.destination,
      );

      return {
        success: true,
        withdrawalId,
      };
    }),

  // Public: Record click on referral link (for future analytics)
  recordClick: publicProcedure
    .input(
      z.object({
        agentId: z.string(),
        ipAddress: z.string(),
        userAgent: z.string().optional(),
        campaign: z.string().optional(),
      }),
    )
    .handler(async () => {
      // For future: track clicks for attribution
      // Currently not needed since no affiliateClicks table
      return { success: true };
    }),

  // Link customer to agent (called during registration or manually)
  linkCustomer: authed
    .input(
      z.object({
        referralCode: z.string(),
      }),
    )
    .handler(async ({ context, input }) => {
      // Find agent by referralCode
      const rows = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.referralCode, input.referralCode))
        .limit(1);

      const agent = rows[0];

      if (!agent) {
        throw new ORPCError("BAD_REQUEST", {
          message: "Invalid referral code",
        });
      }

      // Link user to agent in tree
      await affiliateService.attachToTree(context.userContext.user.id, agent.id);

      // Also create agent profile if not exists (if the logic requires it)
      const agentProfileRepo = repositories.agentProfile;
      const profile = await agentProfileRepo.findByUserId(context.userContext.user.id);

      if (!profile) {
        await agentProfileRepo.create({
          id: createId(),
          userId: context.userContext.user.id,
          isSuperAgent: 0,
          parentAgentId: agent.id,
          totalCustomers: 0,
          netCustomers: 0,
          netDeposited: 0,
          totalCommission: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        // Generate referral code for new agent
        await affiliateService.generateReferralCode(context.userContext.user.id);
      }

      return { success: true };
    }),

  // AI Assistant for affiliates
  askAssistant: authed
    .input(
      z.object({
        message: z.string().min(1).max(500),
        context: z.string().optional(),
      }),
    )
    .handler(async () => {
      // TODO: Integrate with external LLM API (Gemini, OpenAI, etc.)
      // For now, return mock responses
      const mockResponses = [
        "Your current GGR is showing strong growth this month!",
        "Based on your sub-agent performance, consider reaching out to support them.",
        "Your payable balance allows for a withdrawal. Would you like to request one?",
        "The commission rates are tiered: 3% for GGR under $10k, 5% for $10k-50k, and 7% for $50k+.",
        "You have successfully referred multiple customers this period. Great work!",
      ];

      const reply = mockResponses[Math.floor(Math.random() * mockResponses.length)];

      return { reply };
    }),

  // ============================================================================
  // Referral endpoints (moved from users.ts for domain consolidation)
  // ============================================================================

  // Get list of referred users (direct customers)
  list: authed
    .input(
      z.object({
        page: z.number().min(1).default(1),
        perPage: z.number().min(1).max(100).default(20),
      }),
    )
    .handler(async ({ context, input }) => {
      return affiliateService.getReferralList(
        context.userContext.user.id,
        input.page,
        input.perPage,
      );
    }),

  // Get referral statistics for current agent
  stats: authed.handler(async ({ context }) => {
    return affiliateService.getReferralStats(context.userContext.user.id);
  }),
};

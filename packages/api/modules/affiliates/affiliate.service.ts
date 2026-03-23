/**
 * AffiliateService - Agent commission and referral management
 * Handles referral code generation, commission calculations, and withdrawals
 */

import crypto from "node:crypto";
import {
  affiliateWithdrawals,
  agentProfiles,
  agentTree,
  betLogs,
  db,
  depositLogs,
  users,
} from "@cashflow/core";
import { repositories } from "@cashflow/core/db";
import { ORPCError } from "@orpc/server";
import { and, eq, gt, inArray, lte, sql } from "drizzle-orm";
// import { affiliateWithdrawals, agentTree, betLogs, db, depositLogs, users } from "../../";
import type { AgentLevel, AgentWithTree } from "../../utils/affiliate.types";
import { type CommissionEvent, EVENT_COMMISSIONS, LEVELS } from "../../utils/levels.config";

// ==========================================
// TYPES
// ==========================================

export interface AgentPayableBalance {
  totalGGR: number;
  totalCommissionEarned: number;
  totalWithdrawn: number;
  payableBalance: number;
  canWithdraw: boolean;
  directCommission: number;
  subCommission: number;
  subSubCommission: number;
}

export interface AgentHierarchy {
  directCustomers: string[];
  subAgents: string[];
  subSubAgents: string[];
  subAgentCustomers: string[];
  subSubAgentCustomers: string[];
}

export interface AgentDashboard {
  totalGGR: number;
  totalCommissionEarned: number;
  totalWithdrawn: number;
  payableBalance: number;
  canWithdraw: boolean;
  pendingWithdrawals: number;
  pendingAmount: number;
  completedWithdrawals: number;
  completedAmount: number;
  directCustomerCount: number;
  subAgentCount: number;
}

// ==========================================
// AFFILIATE SERVICE
// ==========================================

class AffiliateService {
  /**
   * Generate unique referral code (AF-XXXXXXXX format)
   */
  async generateReferralCode(userId: string): Promise<string> {
    const [existingUser] = await db
      .select({
        referralCode: users.referralCode,
      })
      .from(users)
      .where(eq(users.id, userId));

    if (existingUser?.referralCode) {
      return existingUser.referralCode;
    }

    let code = "";
    let exists = true;

    // Generate unique code until we find one that doesn't exist
    while (exists) {
      code = `AF-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      const [existing] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.referralCode, code));
      exists = !!existing;
    }

    await db.update(users).set({ referralCode: code }).where(eq(users.id, userId));

    return code;
  }

  // ==========================================
  // LEVEL MANAGEMENT METHODS
  // ==========================================

  /**
   * Recalculate and update agent level based on net deposits
   */
  async recalcLevel(agentId: string): Promise<number> {
    const agentProfileRepo = repositories.agentProfile;
    const profile = await agentProfileRepo.findByUserId(agentId);

    if (!profile) return 0;

    const deposited = profile.netDeposited || 0;
    let newLevel = 0;

    // Find highest level achieved
    for (let i = LEVELS.thresholds.length - 1; i >= 0; i--) {
      const threshold = LEVELS.thresholds[i];
      if (threshold !== undefined && deposited >= threshold) {
        newLevel = i;
        break;
      }
    }

    // Level is computed dynamically based on netDeposited
    return newLevel;
  }

  /**
   * Get agent level details with boost and stats
   */
  async getAgentLevel(agentId: string): Promise<AgentLevel | null> {
    const agentProfileRepo = repositories.agentProfile;
    const profile = await agentProfileRepo.findByUserId(agentId);

    if (!profile) return null;

    // Compute level from netDeposited
    const deposited = profile.netDeposited || 0;
    let computedLevel = 0;
    for (let i = LEVELS.thresholds.length - 1; i >= 0; i--) {
      const threshold = LEVELS.thresholds[i];
      if (threshold !== undefined && deposited >= threshold) {
        computedLevel = i;
        break;
      }
    }

    return {
      level: computedLevel,
      name: LEVELS.names[computedLevel] || "Unknown",
      netDeposited: profile.netDeposited || 0,
      netCustomers: profile.netCustomers || 0,
      boost: LEVELS.boosts[computedLevel] || 0,
    };
  }

  /**
   * Update agent's net deposits and recalculate level
   */
  async updateNetDeposits(agentId: string, amount: number): Promise<void> {
    const agentProfileRepo = repositories.agentProfile;
    await agentProfileRepo.incrementStats(agentId, {
      netDeposited: amount,
    });

    await this.recalcLevel(agentId);
  }

  /**
   * Update agent's net customers count
   */
  async updateNetCustomers(agentId: string, increment = 1): Promise<void> {
    const agentProfileRepo = repositories.agentProfile;
    await agentProfileRepo.incrementStats(agentId, {
      netCustomers: increment,
    });
  }

  // ==========================================
  // AGENT TREE METHODS
  // ==========================================

  /**
   * Attach new agent to the agent tree (closure table)
   * Creates self-loop and copies all ancestor relationships from parent
   */
  async attachToTree(newAgentId: string, parentId?: string): Promise<void> {
    // Insert self-loop (depth 0)
    await db.insert(agentTree).values({
      ancestorId: newAgentId,
      descendantId: newAgentId,
      depth: 0,
    });

    // If has parent, copy all ancestors
    if (parentId) {
      const ancestorLinks = await db
        .select({
          ancestorId: agentTree.ancestorId,
          depth: agentTree.depth,
        })
        .from(agentTree)
        .where(eq(agentTree.descendantId, parentId));

      if (ancestorLinks.length > 0) {
        await db.insert(agentTree).values(
          ancestorLinks.map((link) => ({
            ancestorId: link.ancestorId,
            descendantId: newAgentId,
            depth: link.depth + 1,
          })),
        );
      }
    }
  }

  /**
   * Get agent tree up to specified depth
   */
  async getAgentTree(agentId: string, maxDepth = 10): Promise<AgentWithTree[]> {
    const results = await db
      .select({
        userId: users.id,
        firstName: users.name,
        level: users.vipLevel,
        levelName: sql<string>`'Agent'`,
        depth: agentTree.depth,
        netDeposited: agentProfiles.netDeposited,
        netCustomers: agentProfiles.netCustomers,
      })
      .from(agentTree)
      .innerJoin(users, eq(users.id, agentTree.descendantId))
      .innerJoin(agentProfiles, eq(agentProfiles.userId, users.id))
      .where(and(eq(agentTree.ancestorId, agentId), lte(agentTree.depth, maxDepth)))
      .orderBy(agentTree.depth, users.id);

    // Transform to match legacy type (snake_case properties)
    return results.map((r) => ({
      user_id: r.userId,
      first_name: r.firstName,
      level: r.level,
      level_name: r.levelName,
      depth: r.depth,
      net_deposited: r.netDeposited,
      net_customers: r.netCustomers,
    })) as unknown as AgentWithTree[];
  }

  /**
   * Get direct downline (depth=1)
   */
  async getDirectDownline(agentId: string): Promise<AgentWithTree[]> {
    return await this.getAgentTree(agentId, 1);
  }

  /**
   * Get aggregate stats for agent tree
   */
  async getTreeStats(agentId: string): Promise<{
    totalAgents: number;
    totalDeposits: number;
    totalCustomers: number;
    maxDepth: number;
  }> {
    const [stat] = await db
      .select({
        totalAgents: sql<number>`COUNT(DISTINCT ${agentTree.descendantId})`,
        totalDeposits: sql<number>`COALESCE(SUM(${agentProfiles.netDeposited}), 0)`,
        totalCustomers: sql<number>`COALESCE(SUM(${agentProfiles.netCustomers}), 0)`,
        maxDepth: sql<number>`COALESCE(MAX(${agentTree.depth}), 0)`,
      })
      .from(agentTree)
      .innerJoin(agentProfiles, eq(agentProfiles.userId, agentTree.descendantId))
      .where(and(eq(agentTree.ancestorId, agentId), gt(agentTree.depth, 0)))
      .limit(1);

    return {
      totalAgents: stat?.totalAgents || 0,
      totalDeposits: stat?.totalDeposits || 0,
      totalCustomers: stat?.totalCustomers || 0,
      maxDepth: stat?.maxDepth || 0,
    };
  }

  // ==========================================
  // COMMISSION PROCESSING METHODS
  // ==========================================

  /**
   * Process a commission event (new_user, deposit, first_deposit, withdrawal)
   */
  async processEvent(
    event: CommissionEvent,
    agentId: string,
    _customerId: string,
    amount: number,
  ): Promise<void> {
    const eventPlan = EVENT_COMMISSIONS[event];
    if (!eventPlan) return;

    // Get agent level for boost calculation
    const agentLevel = await this.getAgentLevel(agentId);
    const levelBoost = agentLevel?.boost || 0;

    // Calculate commission
    let _commissionAmount = eventPlan.fixed;
    if (eventPlan.percent > 0) {
      const totalPercent = eventPlan.percent + levelBoost;
      _commissionAmount += (amount * totalPercent) / 100;
    }

    // Use transaction for atomicity
    await db.transaction(async (tx) => {
      // 1. Update agent stats based on event
      if (event === "deposit" || event === "first_deposit") {
        await this.updateNetDeposits(agentId, amount);
      }

      if (event === "new_user") {
        await this.updateNetCustomers(agentId, 1);
      }

      // 2. Bubble commission to parent (super-agent)
      const [profile] = await tx
        .select({ parentAgentId: agentProfiles.parentAgentId })
        .from(agentProfiles)
        .where(eq(agentProfiles.userId, agentId));

      if (profile?.parentAgentId) {
        // Update parent's stats
        if (event === "deposit" || event === "first_deposit") {
          await this.updateNetDeposits(profile.parentAgentId, amount);
        }

        if (event === "new_user") {
          await this.updateNetCustomers(profile.parentAgentId, 1);
        }
      }
    });
  }

  /**
   * Record a deposit event and calculate commissions
   */
  async recordDeposit(agentId: string, customerId: string, amount: number): Promise<void> {
    // Check if this is first deposit for customer
    const [existingDeposit] = await db
      .select()
      .from(depositLogs)
      .where(eq(depositLogs.userId, customerId))
      .limit(1);

    const isFirstDeposit = !existingDeposit;
    const event: CommissionEvent = isFirstDeposit ? "first_deposit" : "deposit";

    await this.processEvent(event, agentId, customerId, amount);
  }

  /**
   * Record a new user event
   */
  async recordNewUser(agentId: string, customerId: string): Promise<void> {
    await this.processEvent("new_user", agentId, customerId, 0);
  }

  // ==========================================
  // CUSTOMER MANAGEMENT METHODS
  // ==========================================

  /**
   * Validate email format
   */
  static validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Validate phone format
   */
  static validatePhone(phone: string): boolean {
    const phoneRegex = /^[\d\s()\-+]+$/;
    const cleanPhone = phone.replace(/[\s()-]/g, "");
    return phoneRegex.test(phone) && cleanPhone.length >= 10 && cleanPhone.length <= 15;
  }

  /**
   * Normalize phone number format
   */
  static normalizePhone(phone: string): string {
    if (phone.startsWith("+")) {
      return `+${phone.substring(1).replace(/[^\d]/g, "")}`;
    }
    return phone.replace(/[^\d]/g, "");
  }

  /**
   * Check for duplicate customer under same agent
   */
  async checkDuplicate(
    agentId: string,
    email?: string,
    phone?: string,
  ): Promise<Record<string, unknown> | null> {
    const results = await db
      .select({
        id: users.id,
        name: users.name,
      })
      .from(agentTree)
      .innerJoin(users, eq(users.id, agentTree.descendantId))
      .where(
        and(
          eq(agentTree.ancestorId, agentId),
          eq(agentTree.depth, 1),
          email ? eq(users.email, email) : undefined,
          phone ? eq(users.phone, AffiliateService.normalizePhone(phone)) : undefined,
        ),
      )
      .limit(1);

    return (results[0] as Record<string, unknown>) || null;
  }

  /**
   * Create new customer and link to agent
   */
  async createCustomer(data: {
    agentId: string;
    name: string;
    email: string;
    phone: string;
    userId: string;
  }): Promise<void> {
    const normalizedPhone = AffiliateService.normalizePhone(data.phone);

    // Validate inputs
    if (!AffiliateService.validateEmail(data.email)) {
      throw new Error("Invalid email format");
    }

    if (!AffiliateService.validatePhone(data.phone)) {
      throw new Error("Invalid phone format");
    }

    // Check for duplicates
    const duplicate = await this.checkDuplicate(data.agentId, data.email, normalizedPhone);
    if (duplicate) {
      throw new Error(`Customer already exists: ${duplicate.name} (ID: ${duplicate.id})`);
    }

    // 1. Update user profile
    await db
      .update(users)
      .set({
        name: data.name,
        email: data.email,
        phone: normalizedPhone,
      })
      .where(eq(users.id, data.userId));

    // 2. Link user to agent in tree
    await this.attachToTree(data.userId, data.agentId);
  }

  /**
   * Calculate payable balance: (Lifetime Bets - Lifetime Wins × Rate) - Commissions Withdrawn
   */
  async calculateAgentPayableBalance(agentId: string): Promise<AgentPayableBalance> {
    // Get hierarchy
    const hierarchy = await this.getAgentHierarchy(agentId);

    // Get GGR from all levels
    const directGGR = await this.getLifetimeBetsAndWins(hierarchy.directCustomers);
    const subGGR = await this.getLifetimeBetsAndWins(hierarchy.subAgentCustomers);
    const subSubGGR = await this.getLifetimeBetsAndWins(hierarchy.subSubAgentCustomers);

    const totalDirectGGR = directGGR.bets - directGGR.wins;
    const totalSubGGR = subGGR.bets - subGGR.wins;
    const totalSubSubGGR = subSubGGR.bets - subSubGGR.wins;

    // Calculate commission based on tiered rates
    const directCommission = this.calculateCommission(totalDirectGGR, true);
    const subCommission = this.calculateCommission(totalSubGGR, false);
    const subSubCommission = this.calculateCommission(totalSubSubGGR, false);

    const totalCommissionEarned = directCommission + subCommission + subSubCommission;

    // Get completed withdrawals
    const withdrawals = await db
      .select({ amount: affiliateWithdrawals.amountCents })
      .from(affiliateWithdrawals)
      .where(
        and(
          eq(affiliateWithdrawals.agentId, agentId),
          eq(affiliateWithdrawals.status, "completed"),
        ),
      );

    const totalWithdrawn = withdrawals.reduce((sum, w) => sum + w.amount, 0);

    const payableBalance = totalCommissionEarned - totalWithdrawn;
    const canWithdraw = payableBalance >= 2000; // $20.00 minimum

    return {
      totalGGR: totalDirectGGR + totalSubGGR + totalSubSubGGR,
      totalCommissionEarned,
      totalWithdrawn,
      payableBalance,
      canWithdraw,
      directCommission,
      subCommission,
      subSubCommission,
    };
  }

  /**
   * Get 3-level agent hierarchy using closure table
   */
  async getAgentHierarchy(agentId: string): Promise<AgentHierarchy> {
    // We can get everything from agent_tree in one or two queries
    const treeRows = await db
      .select({
        descendantId: agentTree.descendantId,
        depth: agentTree.depth,
      })
      .from(agentTree)
      .where(and(eq(agentTree.ancestorId, agentId), lte(agentTree.depth, 3)));

    const directCustomers = treeRows.filter((r) => r.depth === 1).map((r) => r.descendantId);

    const subAgentRows = await db
      .select({ userId: agentProfiles.userId })
      .from(agentProfiles)
      .where(inArray(agentProfiles.userId, directCustomers));

    const subAgents = subAgentRows.map((r) => r.userId);

    const subAgentCustomers = treeRows.filter((r) => r.depth === 2).map((r) => r.descendantId);

    const subSubAgentRows = await db
      .select({ userId: agentProfiles.userId })
      .from(agentProfiles)
      .where(inArray(agentProfiles.userId, subAgentCustomers));

    const subSubAgents = subSubAgentRows.map((r) => r.userId);

    const subSubAgentCustomers = treeRows.filter((r) => r.depth === 3).map((r) => r.descendantId);

    return {
      directCustomers,
      subAgents,
      subSubAgents,
      subAgentCustomers,
      subSubAgentCustomers,
    };
  }

  /**
   * Get lifetime bets and wins from betLogs
   */
  async getLifetimeBetsAndWins(userIds: string[]): Promise<{
    bets: number;
    wins: number;
  }> {
    if (userIds.length === 0) {
      return { bets: 0, wins: 0 };
    }

    const [result] = await db
      .select({
        totalBets: sql<number>`COALESCE(SUM(${betLogs.creditsBet}), 0)`,
        totalWins: sql<number>`COALESCE(SUM(${betLogs.creditsWon}), 0)`,
      })
      .from(betLogs)
      .where(inArray(betLogs.userId, userIds));

    return {
      bets: result?.totalBets ?? 0,
      wins: result?.totalWins ?? 0,
    };
  }

  /**
   * Calculate commission based on GGR and tiered rates
   */
  calculateCommission(ggr: number, isDirect: boolean): number {
    if (isDirect) {
      // Direct customers: full tiered rate
      if (ggr <= 10000) return ggr * 0.03; // 3%
      if (ggr <= 50000) return ggr * 0.05; // 5%
      return ggr * 0.07; // 7%
    }
    // Sub-agent customers: ~1/3 of tiered rate
    if (ggr <= 10000) return ggr * 0.01; // ~1/3 of 3%
    if (ggr <= 50000) return ggr * 0.017; // ~1/3 of 5%
    return ggr * 0.025; // ~1/3 of 7%
  }

  /**
   * Request withdrawal with $20.00 minimum guard
   */
  async requestWithdrawal(
    agentId: string,
    amountCents: number,
    method: "bank_transfer" | "crypto" | "cashapp" | "internal_balance",
    destination: string,
  ): Promise<string> {
    const { payableBalance, canWithdraw } = await this.calculateAgentPayableBalance(agentId);

    if (!canWithdraw) {
      throw new ORPCError("BAD_REQUEST", {
        message: "Minimum withdrawal amount is $20.00",
      });
    }

    if (amountCents > payableBalance) {
      throw new ORPCError("BAD_REQUEST", {
        message: "Insufficient payable balance",
      });
    }

    const [withdrawal] = await db
      .insert(affiliateWithdrawals)
      .values({
        agentId,
        amountCents,
        method,
        destination,
        status: "pending",
      })
      .returning();

    return withdrawal?.id ?? "";
  }

  /**
   * Approve withdrawal
   */
  async approveWithdrawal(withdrawalId: string, adminId: string): Promise<void> {
    const [withdrawal] = await db
      .select()
      .from(affiliateWithdrawals)
      .where(eq(affiliateWithdrawals.id, withdrawalId));

    if (!withdrawal) {
      throw new ORPCError("NOT_FOUND", {
        message: "Withdrawal not found",
      });
    }

    await db
      .update(affiliateWithdrawals)
      .set({
        status: "completed",
        processedBy: adminId,
        processedAt: new Date(),
      })
      .where(eq(affiliateWithdrawals.id, withdrawalId));
  }

  /**
   * Reject withdrawal
   */
  async rejectWithdrawal(withdrawalId: string, adminId: string, note: string): Promise<void> {
    const [withdrawal] = await db
      .select()
      .from(affiliateWithdrawals)
      .where(eq(affiliateWithdrawals.id, withdrawalId));

    if (!withdrawal) {
      throw new ORPCError("NOT_FOUND", {
        message: "Withdrawal not found",
      });
    }

    await db
      .update(affiliateWithdrawals)
      .set({
        status: "rejected",
        processedBy: adminId,
        processedAt: new Date(),
        adminNote: note,
      })
      .where(eq(affiliateWithdrawals.id, withdrawalId));
  }

  /**
   * Cancel withdrawal (agent can cancel pending withdrawals)
   */
  async cancelWithdrawal(withdrawalId: string, agentId: string): Promise<void> {
    const [withdrawal] = await db
      .select()
      .from(affiliateWithdrawals)
      .where(
        and(eq(affiliateWithdrawals.id, withdrawalId), eq(affiliateWithdrawals.agentId, agentId)),
      );

    if (!withdrawal) {
      throw new ORPCError("NOT_FOUND", {
        message: "Withdrawal not found",
      });
    }

    if (withdrawal.status !== "pending") {
      throw new ORPCError("BAD_REQUEST", {
        message: "Only pending withdrawals can be cancelled",
      });
    }

    await db
      .update(affiliateWithdrawals)
      .set({ status: "cancelled" })
      .where(eq(affiliateWithdrawals.id, withdrawalId));
  }

  /**
   * Get agent dashboard stats
   */
  async getAgentDashboard(agentId: string): Promise<AgentDashboard> {
    const balance = await this.calculateAgentPayableBalance(agentId);
    const hierarchy = await this.getAgentHierarchy(agentId);

    const pendingWithdrawals = await db
      .select({ amount: affiliateWithdrawals.amountCents })
      .from(affiliateWithdrawals)
      .where(
        and(eq(affiliateWithdrawals.agentId, agentId), eq(affiliateWithdrawals.status, "pending")),
      );

    const completedWithdrawals = await db
      .select({ amount: affiliateWithdrawals.amountCents })
      .from(affiliateWithdrawals)
      .where(
        and(
          eq(affiliateWithdrawals.agentId, agentId),
          eq(affiliateWithdrawals.status, "completed"),
        ),
      );

    const pendingAmount = pendingWithdrawals.reduce((sum, w) => sum + w.amount, 0);
    const completedAmount = completedWithdrawals.reduce((sum, w) => sum + w.amount, 0);

    return {
      totalGGR: balance.totalGGR,
      totalCommissionEarned: balance.totalCommissionEarned,
      totalWithdrawn: balance.totalWithdrawn,
      payableBalance: balance.payableBalance,
      canWithdraw: balance.canWithdraw,
      pendingWithdrawals: pendingWithdrawals.length,
      pendingAmount,
      completedWithdrawals: completedWithdrawals.length,
      completedAmount,
      directCustomerCount: hierarchy.directCustomers.length,
      subAgentCount: hierarchy.subAgents.length,
    };
  }

  // ==========================================
  // REFERRAL QUERIES (Extracted from users.ts)
  // ==========================================

  /**
   * Get list of users referred by this agent
   * Extracted from: users.ts referralsList
   */
  async getReferralList(
    agentId: string,
    page: number,
    perPage: number,
  ): Promise<{
    data: (typeof users.$inferSelect)[];
    pagination: {
      page: number;
      perPage: number;
      total: number;
      totalPages: number;
    };
  }> {
    const offset = (page - 1) * perPage;

    // Join with agentTree to find direct descendants (referrals)
    const referredUsers = await db
      .select({
        users: users,
      })
      .from(agentTree)
      .innerJoin(users, eq(users.id, agentTree.descendantId))
      .where(and(eq(agentTree.ancestorId, agentId), eq(agentTree.depth, 1)))
      .limit(perPage)
      .offset(offset)
      .orderBy(sql`${users.createdAt} DESC`);

    const totalResult = await db
      .select({ count: sql`count(*)` })
      .from(agentTree)
      .where(and(eq(agentTree.ancestorId, agentId), eq(agentTree.depth, 1)));
    const totalCount = Number(totalResult[0]?.count ?? 0);

    return {
      data: referredUsers.map((r) => r.users),
      pagination: {
        page,
        perPage,
        total: totalCount,
        totalPages: Math.ceil(totalCount / perPage),
      },
    };
  }

  /**
   * Get referral statistics for an agent
   * Extracted from: users.ts referralsStats
   */
  async getReferralStats(agentId: string): Promise<{
    totalCustomers: number;
    netCustomers: number;
    directReferrals: number;
    netDeposited: number;
    totalCommission: number;
    referralCode: string | null;
  }> {
    const agentProfileRepo = repositories.agentProfile;
    const profile = await agentProfileRepo.findByUserId(agentId);

    if (!profile) {
      throw new ORPCError("NOT_FOUND", {
        message: "Agent not found",
      });
    }

    const [user] = await db
      .select({ referralCode: users.referralCode })
      .from(users)
      .where(eq(users.id, agentId))
      .limit(1);

    const [countResult] = await db
      .select({ count: sql`count(*)` })
      .from(agentTree)
      .where(and(eq(agentTree.ancestorId, agentId), eq(agentTree.depth, 1)));

    const directReferralsCount = Number(countResult?.count ?? 0);

    return {
      totalCustomers: profile.totalCustomers ?? 0,
      netCustomers: profile.netCustomers ?? 0,
      directReferrals: directReferralsCount,
      netDeposited: profile.netDeposited ?? 0,
      totalCommission: Number(profile.totalCommission ?? 0),
      referralCode: user?.referralCode ?? null,
    };
  }
}

// Singleton export
export const affiliateService = new AffiliateService();

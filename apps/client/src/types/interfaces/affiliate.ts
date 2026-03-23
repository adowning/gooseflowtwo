/**
 * Affiliate system type definitions
 * Based on @cashflow/core db schema and API services
 */

// User affiliate data (from users table)
export interface AffiliateUserData {
  isAgent: boolean;
  isSuperAgent: boolean;
  parentAgentId: string | null;
  referralCode: string | null;
  totalCustomers: number;
  netCustomers: number;
  netDeposited: number;
  totalCommission: number;
}

// Affiliate dashboard stats
export interface AffiliateDashboard {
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
  commissionAvailable?: number;
  referralAvailable?: number;
  commissionReward?: number;
  referralReward?: number;
  totalCommissionAmount?: number;
  totalReferralAmount?: number;
  referralCode?: string;
  code?: string;
  friendCount?: number;
  friends?: number;
  referralCount?: number;
}

// Referred user (customer) - matches API response from DB
export interface ReferredUser {
  id: string;
  username: string;
  avatar: string | null;
  createdAt: Date;
}

// Agent hierarchy data
export interface AgentHierarchy {
  directCustomers: string[];
  subAgents: string[];
  subSubAgents: string[];
  subAgentCustomers: string[];
  subSubAgentCustomers: string[];
}

// Agent tree node (for downline display)
export interface AgentTreeNode {
  user_id: string;
  first_name: string;
  level: number;
  level_name: string;
  depth: number;
  net_deposited: number;
  net_customers: number;
}

// Affiliate withdrawal record - matches DB schema
export interface AffiliateWithdrawal {
  id: string;
  agentId: string;
  amountCents: number;
  method: "bank_transfer" | "crypto" | "cashapp" | "internal_balance";
  destination: string;
  status: "pending" | "completed" | "cancelled" | "processing" | "rejected";
  adminNote: string | null;
  processedBy: string | null;
  processedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

// Withdrawal pagination response
export interface AffiliateWithdrawalsResponse {
  data: AffiliateWithdrawal[];
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}

// Lifetime stats for GGR breakdown
export interface AffiliateLifetimeStats {
  direct: {
    bets: number;
    wins: number;
    ggr: number;
  };
  subAgents: {
    bets: number;
    wins: number;
    ggr: number;
  };
  subSubAgents: {
    bets: number;
    wins: number;
    ggr: number;
  };
  total: {
    bets: number;
    wins: number;
    ggr: number;
  };
}

// Socket response types
export interface AffiliateSocketResponse {
  success: boolean;
  error?: string;
  data?: AffiliateDashboard | AffiliateUserData;
  referred?: ReferredUser[];
  user?: AffiliateUserData;
}

// Claim code response
export interface ClaimCodeResponse {
  success: boolean;
  user?: {
    affiliates?: AffiliateUserData;
  };
}

// Agent level info
export interface AgentLevel {
  level: number;
  name: string;
  netDeposited: number;
  netCustomers: number;
  boost: number;
}

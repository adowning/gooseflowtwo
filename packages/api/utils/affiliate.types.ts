/**
 * Level System Types
 */

export interface AgentLevel {
  level: number;
  name: string;
  netDeposited: number;
  netCustomers: number;
  boost: number;
}

export interface Deposit {
  deposit_id: number;
  customer_id: number;
  amount: number;
  currency: string;
  created_at: number;
  agent_id: number;
}

export interface AgentTreeNode {
  ancestor_id: number;
  descendant_id: number;
  depth: number;
}

export interface AgentWithTree {
  user_id: number;
  first_name: string;
  level: number;
  level_name: string;
  depth: number;
  net_deposited: number;
  net_customers: number;
}

/**
 * Commission type definitions
 */

export interface Commission {
  commission_id: number;
  agent_id: number;
  customer_id: number;
  amount: number;
  percentage: number;
  created_at: number;
  status: "pending" | "paid" | "cancelled";
}

export interface CommissionSplit {
  agent: number;
  super: number;
}

export interface RecordCommissionInput {
  agent_id: number;
  customer_id: number;
  amount: number;
}

export interface CommissionStats {
  total_pending: number;
  total_paid: number;
  count_pending: number;
  count_paid: number;
}

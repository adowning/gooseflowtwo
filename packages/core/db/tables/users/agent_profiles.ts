import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createId } from "@paralleldrive/cuid2";
import { users } from "./users";

/**
 * Agent Profile Table
 *
 * Separates agent/affiliate specific logic and metrics from the core identity table.
 * Each entry maps 1:1 to a user who has agent capabilities.
 */
export const agentProfiles = pgTable("agent_profiles", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),

  // Agent Identity
  isSuperAgent: integer("is_super_agent").default(0), // 0: No, 1: Yes (or level)
  parentAgentId: text("parent_agent_id").references(() => users.id, {
    onDelete: "set null",
  }),

  // Metrics (Cache-backed hot-path data)
  totalCustomers: integer("total_customers").default(0).notNull(),
  netCustomers: integer("net_customers").default(0).notNull(),
  netDeposited: integer("net_deposited").default(0).notNull(),
  totalCommission: integer("total_commission").default(0).notNull(),

  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type AgentProfile = typeof agentProfiles.$inferSelect;
export type AgentProfileInsert = typeof agentProfiles.$inferInsert;

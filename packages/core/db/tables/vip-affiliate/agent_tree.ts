import { index, integer, pgTable, primaryKey, text } from "drizzle-orm/pg-core";
import { users } from "../users/users";

/**
 * Closure table for agent hierarchy (parent-child relationships).
 * Enables efficient hierarchical queries without recursive CTEs.
 *
 * Each row represents a path from ancestor to descendant with depth:
 * - depth=0: self-referencing row (ancestorId === descendantId)
 * - depth=1: direct parent-child relationship
 * - depth=N: N levels of indirection
 */
export const agentTree = pgTable(
  "agent_tree",
  {
    ancestorId: text("ancestor_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    descendantId: text("descendant_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    depth: integer("depth").notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.ancestorId, table.descendantId] }),
    depthIdx: index("agent_tree_depth_idx").on(table.depth),
    descendantIdx: index("agent_tree_descendant_id_idx").on(table.descendantId),
  }),
);

// Type exports for agent_tree table
export type AgentTree = typeof agentTree.$inferSelect;
export type AgentTreeInsert = typeof agentTree.$inferInsert;

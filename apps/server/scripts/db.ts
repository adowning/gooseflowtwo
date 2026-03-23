// Re-export everything from @cashflow/core for backward compatibility
// This allows existing imports from "./db" to continue working

export * from "@cashflow/core";

// Create the db instance using lazy initialization from @cashflow/core
export { db } from "@cashflow/core";

// For backward compatibility with `import { db } from "./db"`
// This getter will auto-connect using DATABASE_URL on first access
// export const db = useDatabase();

export { createConnection, isDatabaseConnected, useDatabase, type Database } from "./connection";
export { schema } from "./schema";
export * from "./tables";
export {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  inArray,
  isNull,
  lte,
  ne,
  or,
  sql,
  sum,
  type SQL,
} from "drizzle-orm";
export declare const HOUSE_ID: string;
export declare const db: import("@/db").Database;

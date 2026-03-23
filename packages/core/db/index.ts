import { env } from "../config/server.env";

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
  type SQL,
  sql,
  sum,
} from "drizzle-orm";
export { createConnection, type Database } from "./connection";
export * from "./repositories";
export * from "./tables";

// HOUSE_ID is set in server environment, default for client-side
export const HOUSE_ID = env.HOUSE_ID;

import { useDatabase as _useDatabase } from "./connection";
let _db: Awaited<ReturnType<typeof _useDatabase>> | undefined;
export const db: ReturnType<typeof _useDatabase> = new Proxy(
  {} as ReturnType<typeof _useDatabase>,
  {
    get(_target, prop, receiver) {
      if (!_db) _db = _useDatabase();
      return Reflect.get(_db, prop, receiver);
    },
  },
);

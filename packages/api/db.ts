// import { useDatabase } from "@cashflow/core";

// /**
//  * Lazy DB proxy to break circular dependencies.
//  * Only initializes the database connection upon first access.
//  *
//  * Using 'var' to avoid Temporal Dead Zone (TDZ) issues during circular imports.
//  */
// // @ts-expect-error
// export var db = new Proxy({} as any, {
//   get(_target, prop) {
//     const database = useDatabase();
//     const value = (database as any)[prop];

//     if (typeof value === "function") {
//       return value.bind(database);
//     }

//     return value;
//   }
// });

// export type { User, Game, Operator, Product } from "@cashflow/core";
export {
  and,
  asc,
  count,
  db,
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
} from "@cashflow/core/db";

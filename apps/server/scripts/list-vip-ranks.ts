import { db, vipRanks } from "@cashflow/core/db";
import { logger } from "@cashflow/api";

async function main() {
  const ranks = await db.select().from(vipRanks);
  logger.info(JSON.stringify(ranks, null, 2));
  process.exit(0);
}
main();

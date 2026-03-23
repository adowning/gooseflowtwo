import { db, vipRanks } from "@cashflow/core/db";

async function main() {
  const ranks = await db.select().from(vipRanks);
  console.log(JSON.stringify(ranks, null, 2));
  process.exit(0);
}
main();

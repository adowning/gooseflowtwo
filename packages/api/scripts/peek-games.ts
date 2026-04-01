import { db, eq, games } from "@cashflow/core";
import { logger } from "../utils/logger";

async function main() {
  logger.info("Peeking at Hacksaw games...");
  const result = await db
    .select({
      id: games.id,
      name: games.name,
      version: games.version,
      developer: games.developer,
      hacksawData: games.hacksawData,
    })
    .from(games)
    .where(eq(games.developer, "hacksaw"));

  logger.info(JSON.stringify(result, null, 2));
  process.exit(0);
}

main().catch((err) => {
  logger.error("Error: " + err);
  process.exit(1);
});

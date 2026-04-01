import { db, eq, games, or } from "@cashflow/core";
import { logger } from "../utils/logger";

async function main() {
  logger.info("Setting orientation = 'landscape' for CandyHeroesNG and LuckyFishingNG...");

  const result = await db
    .update(games)
    .set({ orientation: "landscape" })
    .where(or(eq(games.name, "CandyHeroesNG"), eq(games.name, "LuckyFishingNG")))
    .returning({
      id: games.id,
      name: games.name,
      orientation: games.orientation,
    });

  logger.info("Updated games: " + JSON.stringify(result, null, 2));
  process.exit(0);
}

main().catch((err) => {
  logger.error("Error: " + err);
  process.exit(1);
});

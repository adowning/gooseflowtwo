import { db, games, sql } from "@cashflow/core";
import gameNumbers from "./game-numbers.json";
import { logger } from "../utils/logger";

async function main() {
  const hacksawGames = gameNumbers.hacksaw;

  logger.info("🚀 Starting Hacksaw game versions update...");
  let totalUpdated = 0;

  for (const [key, data] of Object.entries(hacksawGames)) {
    const { id, version } = data;
    const newVersion = `${id}:${version}`;

    // We match by name or by the ID stored in hacksawData
    // hacksawData in DB seems to be the string ID stored as jsonb
    const result = await db
      .update(games)
      .set({ version: newVersion })
      .where(sql`
        ${games.developer} = 'hacksaw' AND (
          ${games.hacksawData}::text = ${JSON.stringify(id)} OR 
          ${games.name} = ${key}
        )
      `)
      .returning({ id: games.id, name: games.name });

    if (result.length > 0) {
      const firstResult = result[0];
      if (firstResult) {
        logger.info(`✅ Updated ${key} (${firstResult.id}) -> ${newVersion}`);
      }
      totalUpdated += result.length;
    } else {
      logger.warn(`⚠️  Could not find game: ${key} (ID: ${id})`);
    }
  }

  logger.info(`\n✨ Update complete! Total rows updated: ${totalUpdated}`);
  process.exit(0);
}

main().catch((err) => {
  logger.error("❌ Update failed: " + err);
  process.exit(1);
});

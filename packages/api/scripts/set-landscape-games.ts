import { db, eq, games, or } from "@cashflow/core";

async function main() {
  console.log("Setting orientation = 'landscape' for CandyHeroesNG and LuckyFishingNG...");

  const result = await db
    .update(games)
    .set({ orientation: "landscape" })
    .where(or(eq(games.name, "CandyHeroesNG"), eq(games.name, "LuckyFishingNG")))
    .returning({
      id: games.id,
      name: games.name,
      orientation: games.orientation,
    });

  console.log("Updated games:", JSON.stringify(result, null, 2));
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

import { db, eq, games } from "@cashflow/core";

async function main() {
  console.log("Peeking at Hacksaw games...");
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

  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

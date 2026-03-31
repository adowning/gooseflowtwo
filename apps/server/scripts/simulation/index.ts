import { logger } from "@cashflow/api";
import { type GameInfo, GameTestRunner } from "./GameTestRunner";

async function main() {
  const args = process.argv.slice(2);
  const spinsPerGame = parseInt(
    args.find((a) => a.startsWith("--spins="))?.split("=")[1] || "3",
    10,
  );
  const specificGame = args.find((a) => a.startsWith("--game="))?.split("=")[1];
  const allDevs = args.includes("--alldevs");

  logger.info("=".repeat(60));
  logger.info("🎰 CASHEFLOW E2E GAME TEST SUITE");
  logger.info("=".repeat(60));
  logger.info(`📊 Spins per game: ${spinsPerGame}`);
  if (specificGame) {
    logger.info(`🎮 Testing specific game: ${specificGame}`);
  } else if (allDevs) {
    logger.info(`🎮 Testing one game from each developer`);
  }
  logger.info("=".repeat(60));

  const _runner = new GameTestRunner();

  let _gamesToTest: GameInfo[] | undefined;
  let _mode: "alldevs" | undefined;

  if (specificGame) {
    const developer = (() => {
      if (specificGame.includes("HS")) return "hacksaw";
      if (specificGame.includes("NLC")) return "nolimit";
      if (specificGame.includes("RG")) return "relaxg";
      if (specificGame.includes("RTG")) return "redtiger";
      if (specificGame.includes("KA")) return "kickass";
      return "hacksaw";
    })();
    _gamesToTest = [{ name: specificGame, title: specificGame, developer }];
  } else if (allDevs) {
    _mode = "alldevs";
  }

  try {
    // const results = await runner.runAll(gamesToTest, spinsPerGame, mode);
    // const exitCode = results.every(r => r.success) ? 0 : 1;
    // process.exit(exitCode);
  } catch (error) {
    logger.error(`💥 Fatal error: ${error}`);
    process.exit(1);
  }
}

main();

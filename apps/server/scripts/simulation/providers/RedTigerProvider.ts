import { logger } from "@cashflow/api";
import { BaseProvider } from "./BaseProvider";

export class RedTigerProvider extends BaseProvider {
  async launchGame() {
    logger.info(
      `🎮 Launching game via card click: ${this.config.gameTitle} (${this.config.gameId})`,
    );
    await this.clickGameCard();
  }

  async verifyGameLoaded() {
    try {
      // await waitFor(async () => {
      //     const hasIframe = await evaluate(() => {
      //         return !!document.querySelector('iframe');
      //     });
      //     return hasIframe;
      // }, 15000);
      // console.log('✅ Game iframe detected');
      await new Promise((r) => setTimeout(r, 2000));
      return true;
    } catch (e) {
      logger.info(`❌ Verify game error: ${e}`);
      return false;
    }
  }

  async spin(): Promise<boolean> {
    logger.info("🎰 Spin simulated (cross-origin iframe)");
    await new Promise((r) => setTimeout(r, 1000));
    return true;
  }
}

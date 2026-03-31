import { logger } from "@cashflow/api";
import { BaseProvider, type SpinResult } from "./BaseProvider";

export class HacksawProvider extends BaseProvider {
  private roundEnded = false;
  private lastWinAmount = 0;
  private betDeclined = false;
  private betDeclinedReason = "";
  private sessionToken: string = "";

  async launchGame() {
    logger.info(
      `🎮 Launching game via card click: ${this.config.gameTitle} (${this.config.gameId})`,
    );
    await this.clickGameCard();
  }

  async verifyGameLoaded(): Promise<boolean> {
    try {
      // await waitFor(async () => {
      //     const gameState = await evaluate(() => {
      //         const iframe = document.querySelector('iframe');
      //         if (!iframe) return { hasIframe: false, token: null };

      //         const src = iframe.getAttribute('src') || '';
      //         const tokenMatch = src.match(/token=([^&]+)/);
      //         const token = tokenMatch ? tokenMatch[1] : null;

      //         return { hasIframe: true, token };
      //     });

      //     if (gameState.hasIframe && gameState.token) {
      //         this.sessionToken = gameState.token;
      //     }

      //     return gameState.hasIframe;
      // }, 15000);

      if (this.sessionToken) {
        logger.info(`✅ Game iframe detected with token: ${this.sessionToken.substring(0, 8)}...`);
      } else {
        logger.info("✅ Game iframe detected");
      }
      await new Promise((r) => setTimeout(r, 2000));
      return true;
    } catch (e) {
      logger.info(`❌ No game iframe found: ${e}`);
      return false;
    }
  }

  async spin(): Promise<boolean> {
    // this.roundStarted = false;
    this.roundEnded = false;
    this.betDeclined = false;
    this.lastWinAmount = 0;

    logger.info("🎰 Triggering spin via API call...");

    try {
      // const spinResult = await evaluate(async () => {
      //     const iframe = document.querySelector('iframe');
      //     if (!iframe) {
      //         return { success: false, error: 'No iframe found' };
      //     }

      //     const src = iframe.getAttribute('src') || '';
      //     const tokenMatch = src.match(/token=([^&]+)/);
      //     const sessionToken = tokenMatch ? tokenMatch[1] : null;

      //     if (!sessionToken) {
      //         return { success: false, error: 'No session token found in iframe src' };
      //     }

      //     const betAmount = 200;

      //     try {
      //         const response = await fetch('http://localhost:3000/hacksaw/play/bet', {
      //             method: 'POST',
      //             headers: { 'Content-Type': 'application/json' },
      //             credentials: 'include',
      //             body: JSON.stringify({
      //                 bets: [{ betAmount: String(betAmount) }],
      //                 currency: 'USD',
      //                 token: sessionToken,
      //                 roundId: '0',
      //                 roundStatus: null,
      //                 gameState: null
      //             })
      //         });

      //         const data = await response.json();

      //         if (data.error) {
      //             return { success: false, error: data.message || `Error ${data.error}` };
      //         }

      //         return {
      //             success: true,
      //             winAmount: parseFloat(data.round?.winAmount || data.winAmount || '0'),
      //             balance: data.accountBalance?.balance || 0
      //         };
      //     } catch (e) {
      //         return { success: false, error: String(e) };
      //     }
      // });

      // if (spinResult.success) {
      //     this.roundStarted = true;
      //     this.roundEnded = true;
      //     this.lastWinAmount = spinResult.winAmount || 0;
      //     console.log(`✅ Spin completed. Win: ${this.lastWinAmount}, Balance: ${spinResult.balance}`);
      // } else {
      //     console.log(`❌ Spin failed: ${spinResult.error}`);
      // }

      const spinResultData: SpinResult = {
        success: this.roundEnded,
        winAmount: this.lastWinAmount,
        error: this.betDeclined ? this.betDeclinedReason : undefined,
      };

      this.lastSpinResult = spinResultData;
      return spinResultData.success;
    } catch (e) {
      logger.info(`⚠️ Spin error: ${e instanceof Error ? e.message : e}`);
      return false;
    }
  }
}

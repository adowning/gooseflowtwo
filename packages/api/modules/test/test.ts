import { eventBus } from "@cashflow/core";
import { z } from "zod";
import { authed } from "../../libs/context";
import { logger } from "../../utils/logger";

/**
 * Test Router
 *
 * TEMPORARY: Used to visually verify the SSE event system.
 */
export const testRouter = {
  fireWin: authed
    .input(z.object({ amount: z.number().default(1000) }))
    .handler(async ({ context, input }) => {
      const userId = context.userContext.user.id;

      logger.info(`[Test] Firing test win for user ${userId}: ${input.amount}`);

      eventBus.emit("wallet.balance_updated", {
        userId,
        oldBalance: 5000, // Mock
        newBalance: 5000 + input.amount,
        delta: input.amount,
        reason: "test_win",
      });

      return { success: true };
    }),

  fireXp: authed
    .input(z.object({ amount: z.number().default(500) }))
    .handler(async ({ context, input }) => {
      const userId = context.userContext.user.id;

      logger.info(`[Test] Firing test XP for user ${userId}: ${input.amount}`);

      eventBus.emit("vip.xp_increase", {
        userId,
        oldXp: 1000,
        newXp: 1000 + input.amount,
        xpEarned: input.amount,
        levelUp: input.amount > 1000, // Simulate level up if amount is high
        newLevel: 2,
        oldLevel: 1,
        rankUp: false,
        percentToNextLevel: 45,
      });

      return { success: true };
    }),
};

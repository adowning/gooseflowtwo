import { auth } from "@cashflow/core";
import { z } from "zod";
import {
  accounts,
  betLogs,
  db,
  depositLogs,
  eq,
  gameSessions,
  inArray,
  operators,
  users,
  wallets,
} from "../..";
import { o, publicProcedure } from "../../index";
import { logger } from "../../utils/logger";

// Initialize auth instance

const createBotOperator = publicProcedure.handler(async () => {
  const operatorSlug = `bot-operator-${Date.now()}`;
  const operatorName = "Bot Operator";

  const [newOperator] = await db
    .insert(operators)
    .values({
      name: operatorName,
      slug: operatorSlug,
      ggrSharePercent: "15",
      loyaltyContributionPercent: "5",
      isActive: true,
    })
    .returning();

  if (!newOperator) {
    throw new Error("Failed to create bot operator");
  }

  return { operator: newOperator };
});

const deleteBotOperator = publicProcedure
  .input(z.object({ operatorId: z.string() }))
  .handler(async ({ input }) => {
    await db.delete(operators).where(eq(operators.id, input.operatorId));
    return { success: true, deletedOperatorId: input.operatorId };
  });

export const botsRouter = o.router({
  createBotOperator,
  deleteBotOperator,

  list: publicProcedure.handler(async () => {
    const botUsers = await db.select().from(users).where(eq(users.isBot, true));
    return botUsers;
  }),

  create: publicProcedure
    .input(
      z.object({
        count: z.number().min(1).max(50),
        operatorId: z.string().optional(),
      }),
    )
    .handler(async ({ input }) => {
      const { count, operatorId } = input;
      const createdBots = [];

      for (let i = 0; i < count; i++) {
        const username = `bot_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
        const email = `${username}@bot.local`;
        const password = "password123";
        if (!operatorId) throw new Error("no operator id");
        try {
          const result = await auth.api.signUpEmail({
            body: {
              email,
              password,
              activeOperatorId: operatorId,
              name: username,
            },
          });

          if (result?.user) {
            await db

              .update(users)
              .set({
                isBot: true,
                emailVerified: true,
                avatar: `/images/avatars/avatar-${Math.floor(Math.random() * 20) + 1}.webp`,
                ...(operatorId && { activeOperatorId: operatorId }),
              })
              .where(eq(users.id, result.user.id));

            createdBots.push(result.user);
          }
        } catch (e) {
          logger.error(`[Bots Router] Failed to create bot ${i}: ` + (e instanceof Error ? e.message : e));
        }
      }
      return { success: true, count: createdBots.length, bots: createdBots };
    }),

  reset: publicProcedure.handler(async () => {
    const botUsers = await db.select().from(users).where(eq(users.isBot, true));
    const botIds = botUsers.map((u) => u.id);

    if (botIds.length > 0) {
      await db.delete(betLogs).where(inArray(betLogs.userId, botIds));
      await db.delete(gameSessions).where(inArray(gameSessions.userId, botIds));
      await db.delete(depositLogs).where(inArray(depositLogs.userId, botIds));
      await db.delete(wallets).where(inArray(wallets.userId, botIds));

      await db.delete(accounts).where(inArray(accounts.userId, botIds));

      await db.delete(users).where(eq(users.isBot, true));
    }
    return { success: true, deleted: botIds.length };
  }),
});

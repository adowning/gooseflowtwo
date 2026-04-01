import { ORPCError, type RouterClient } from "@orpc/server";
import { authed, o, publicProcedure } from "./libs/context";
import { logger } from "./utils/logger";

export { authed, o, publicProcedure };

import type { Context } from "hono";
import { dashboardRouter } from "./modules/admin/dashboard.routes";
import { dashboardActionsRouter } from "./modules/admin/dashboard-actions.routes";
import { dashboardStreamRouter } from "./modules/admin/dashboard-stream.routes";
import { affiliatesRouter } from "./modules/affiliates/affiliates";
import { favoritesRouter } from "./modules/favorites/favorites.routes";
import { chatRouter } from "./modules/chat/chat.routes";
import { eventsRouter } from "./modules/events/events.router";
import { gameRouter } from "./modules/games/games";
import { tournamentsRouter } from "./modules/games/tournaments";
import { cashierRouter } from "./modules/operators/cashier.routes";
import { operatorsRouter } from "./modules/operators/operators.routes";
import { providerRouter } from "./modules/providers/providers.router";
import { testRouter } from "./modules/test/test";
import { updaterRouter } from "./modules/updater/updater.router";
import { botsRouter } from "./modules/users/bots.routes";
import { usersRouter } from "./modules/users/user.routes";
import { bonusRouter } from "./modules/vip/bonus.routes";
import { vipRouter } from "./modules/vip/vip.routes";
import { walletRouter } from "./modules/wallet/wallet.routes";

export type { Game } from "@cashflow/core";

export const honoErrorHandler = (err: Error, c: Context) => {
  logger.error(`❌ [Hono Error] at ${c.req.path}: ${err.message}`);
  if (err instanceof ORPCError) {
    return c.json({ error: err.code, message: err.message }, (err.status ?? 500) as Parameters<typeof c.json>[1]);
  }
  return c.json({ error: "INTERNAL_ERROR", message: err.message }, 500);
};

// Procedures migrated to context.ts

const healthCheck = publicProcedure.handler(() => {
  return "OK" as const;
});

const privateData = authed.handler(({ context }) => {
  return {
    message: "This is private",
    user: context.userContext.user,
  };
});

// export const appRouter = o.router({
export const appRouter = o.router({
  healthCheck,
  privateData,
  providers: providerRouter,
  users: usersRouter,
  vip: vipRouter,
  games: gameRouter,
  wallet: walletRouter,
  events: eventsRouter,
  test: testRouter,
  tournaments: tournamentsRouter,
  dashboard: dashboardRouter,
  dashboardStream: dashboardStreamRouter,
  dashboardActions: dashboardActionsRouter,
  bots: botsRouter,
  affiliates: affiliatesRouter,
  operators: operatorsRouter,
  cashier: cashierRouter,
  bonus: bonusRouter,
  updater: updaterRouter,
  chat: chatRouter,
  favorites: favoritesRouter,
});

export type AppRouter = typeof appRouter;
export type AppRouterClient = RouterClient<AppRouter>;

// export const minifiedRouter = minifyContractRouter(appRouter)

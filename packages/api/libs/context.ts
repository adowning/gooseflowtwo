import type { UserContext } from "@cashflow/core";
import { ORPCError, os } from "@orpc/server";
import type {
  RequestHeadersPluginContext,
  ResponseHeadersPluginContext,
} from "@orpc/server/plugins";
import type { AbstractPlayer } from "../modules/arcade/services/players/AbstractPlayer";
import { logger } from "../utils/logger";

interface ORPCContext extends RequestHeadersPluginContext, ResponseHeadersPluginContext {}

export interface AppData extends ORPCContext {
  request?: Request;
  connectedAt: number;
  userContext: UserContext;
  sessionId: string;
  userId: string;
  topics: string[];
  token: string;
  messageQueue: unknown[];
  player?: AbstractPlayer;
  userAgent?: string;
  nolimitSessionKey?: string;
  backendSocket?: WebSocket;
  pendingBet?: number;
  lastSeen: number;
}

export type Context = AppData;

export type WsAppData = AppData;

export const o = os.$context<AppData>();

const errorLogger = o.middleware(async ({ path, next }) => {
  try {
    return await next();
  } catch (err) {
    logger.error(`❌ [ORPC Error] at ${path.join("/")}: ${err}`);
    throw err;
  }
});

export const publicProcedure = o.use(errorLogger);

const requireAuth = o.middleware(async ({ context, next }) => {
  if (!context?.userContext?.user) {
    throw new ORPCError("UNAUTHORIZED", {
      message: "User not authenticated",
    });
  }

  return next({
    context: context,
  });
});

export const authed = publicProcedure.use(requireAuth);

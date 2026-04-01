/**
 * Base Provider Router Factory
 *
 * Creates standardized oRPC routers for game providers (Hacksaw, Relax, Nolimit, etc.)
 * to eliminate duplicated code patterns across ~800 lines of provider routers.
 */

import { authed, o } from '@cashflow/api/libs/context';
import { logger } from '@cashflow/api/utils/logger';
import { emitValidated } from '@cashflow/core/events';
import { ORPCError } from '@orpc/server';
import type { ZodSchema } from 'zod';
import { z } from 'zod';
import { gameSessionService } from '@cashflow/api/modules/gameSession/gameSession.service';
import type { ActiveSession } from '@cashflow/api/modules/gameSession/session-types';

// ============================================================
// Types
// ============================================================

/** Input for the enter handler */
export interface ProviderEnterInput {
  gameName: string;
  version?: string;
  [key: string]: unknown;
}

/** Result from the enter handler */
export interface ProviderEnterResult {
  gameUrl: string;
  session: ActiveSession;
  token: string;
  version?: string;
  isPortrait?: boolean;
}

/** Configuration for building game URLs */
export type GameUrlBuilder = (
  session: ActiveSession,
  input: ProviderEnterInput
) => string | { gameUrl: string; isPortrait?: boolean };

/**
 * Configuration for optional authenticate handler
 */
export interface AuthenticateConfig {
  schema: ZodSchema;
  endpoint: string;
  path?: string;
  mapRequest?: (input: unknown) => Record<string, unknown>;
  processResponse?: (
    response: unknown,
    session: ActiveSession
  ) => unknown | Promise<unknown>;
}

/**
 * Configuration for creating a provider router
 */
export interface ProviderConfig {
  name: string;
  enterSchema: ZodSchema;
  enterPath?: string;
  BASE_URL: string;
  buildGameUrl: GameUrlBuilder;
  authenticate?: AuthenticateConfig;
  additionalRoutes?: Record<string, unknown>;
}

// ============================================================
// Schema
// ============================================================

export const DefaultEnterSchema = z.object({
  gameName: z.string(),
  version: z.string().optional(),
});

// ============================================================
// Factory Function
// ============================================================

export function createProviderRouter(config: ProviderConfig) {
  const {
    name,
    enterSchema,
    enterPath,
    buildGameUrl,
    authenticate,
    additionalRoutes,
  } = config;

  return o.router({
    enter: authed
      .route({
        method: 'POST',
        path: (enterPath ?? `/${name}/enter`) as `/${string}`,
      })
      .input(enterSchema)
      .handler(async ({ input, context }): Promise<ProviderEnterResult> => {
        logger.info(`[${name}] Enter request`);
        const typedInput = input as ProviderEnterInput;

        try {
          const gameSession = await gameSessionService.createGameSession({
            userId: context.userContext.user.id,
            gameName: typedInput.gameName,
            walletId: context.userContext.activeWallet?.id ?? '',
            authSessionId: context.sessionId,
            operatorId: context.userContext.user.activeOperatorId,
            token: context.token,
          });

          const token = gameSession.token;
          const urlResult = buildGameUrl(gameSession, typedInput);
          const gameUrl =
            typeof urlResult === 'string' ? urlResult : urlResult.gameUrl;
          const isPortrait =
            typeof urlResult === 'string' ? undefined : urlResult.isPortrait;

          emitValidated('session.update', {
            userId: gameSession.userId,
            operatorId: gameSession.operatorId,
            gameId: gameSession.gameId,
            gameName: gameSession.gameName,
            avatar: gameSession.user?.avatar ?? '',
            username: gameSession.user?.username ?? '',
            activeGameSessionId: gameSession.gameSessionId,
          });

          logger.info(
            `[${name}] Session created for user ${context.userContext.user.id}`
          );

          return {
            gameUrl,
            session: gameSession,
            token,
            version: gameSession.gameVersion,
            isPortrait,
          };
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : String(error);
          logger.error(`[${name}] Enter failed: ${errorMessage}`);
          throw errorToORPCError(error);
        }
      }),

    ...(authenticate
      ? {
        authenticate: authed
          .route({
            method: 'POST',
            path: (authenticate.path ??
              `/${name}/authenticate`) as `/${string}`,
          })
          .input(authenticate.schema)
          .handler(async ({ input, context }) => {
            logger.info(`[${name}] Authenticate request`);

            try {
              const userId = context.userContext.user.id;
              const activeSession =
                await gameSessionService.getActiveSessionByUserId(userId);
              if (!activeSession) {
                throw new ORPCError('BAD_REQUEST', {
                  message: 'No active game session',
                });
              }

              const mappedInput = authenticate.mapRequest
                ? authenticate.mapRequest(input)
                : (input as Record<string, unknown>);

              const response = await gameSessionService.initialize(
                mappedInput,
                userId,
                authenticate.endpoint,
                name
              );

              const result = authenticate.processResponse
                ? await authenticate.processResponse(response, activeSession)
                : response;

              return result;
            } catch (error) {
              const errorMessage =
                error instanceof Error ? error.message : String(error);
              logger.error(`[${name}] Authenticate failed: ${errorMessage}`);
              throw errorToORPCError(error);
            }
          }),
      }
      : {}),

    ...additionalRoutes,
  });
}

// ============================================================
// Helper Functions
// ============================================================

function errorToORPCError(error: unknown): never {
  if (error instanceof ORPCError) {
    throw error;
  }

  const message = error instanceof Error ? error.message : 'Unknown error';

  if (message.includes('User not found')) {
    throw new ORPCError('NOT_FOUND', { message });
  }
  if (message.includes('Wallet not found')) {
    throw new ORPCError('BAD_REQUEST', { message });
  }
  if (message.includes('Game not found')) {
    throw new ORPCError('NOT_FOUND', { message });
  }

  throw new ORPCError('INTERNAL_SERVER_ERROR', { message });
}

// ============================================================
// Pre-built Game URL Builders
// ============================================================

export function buildNolimitGameUrl(
  baseUrl: string
): (session: ActiveSession, input: ProviderEnterInput) => string {
  return (session, input) => {
    const gameSlug = input.gameName.replace('NLC', '');
    const version = input.version || session.gameVersion;
    return `${baseUrl}/public/nolimit/index.html?game=${gameSlug}&version=${version}&token=${session.token}&gameSessionId=${session.gameSessionId}&apiUrl=wss://${baseUrl.replace(/^https?:\/\//, '')}/ws/nolimit:${session.gameName}`;
  };
}

export function buildRelaxGameUrl(
  baseUrl: string
): (session: ActiveSession, input: ProviderEnterInput) => string {
  return (session, input) => {
    const gameSlug = input.gameName.replace('RG', '').toLowerCase();
    return `${baseUrl}/casino/index.html?token=${session.token}&jurisdiction=MT&channel=web&moneymode=fun&partnerid=1&fullscreen=false&gameSessionId=${session.gameSessionId}&gameid=${gameSlug}`;
  };
}

export function buildHacksawGameUrl(
  baseUrl: string
): (session: ActiveSession, input: ProviderEnterInput) => string {
  return (session, input) => {
    const [gameId, version] = (input.version || '').split(':');
    const finalGameId =
      gameId || (input as { gameId?: string }).gameId || input.gameName;
    const finalVersion = version || input.version || '1.0.0';
    return `${baseUrl}/public/hacksaw/index.html?language=en&channel=mobile&gameid=${finalGameId}&mode=2&lobbyurl=&env=${baseUrl}/&alwaysredirect=true&token=${session.token}&gameName=${input.gameName}&version=${finalVersion}`;
  };
}

export function buildCQ9GameUrl(): (
  session: ActiveSession,
  input: ProviderEnterInput
) => string {
  return (session, input) => {
    return `https://r2-workernew.cashflowcasino.com/${input.gameName}.html?token=${session.token}`;
  };
}

export function buildSkywindGameUrl(): (
  session: ActiveSession,
  input: ProviderEnterInput
) => string {
  return (session, input) => {
    return `/skywind/${input.gameName}/index.html?token=${session.token}`;
  };
}

export function buildPragmaticGameUrl(
  baseUrl: string
): (session: ActiveSession, input: ProviderEnterInput) => string {
  return (session, input) => {
    const gameName = input.gameName.replace('PP', '');
    const gameSymbolMap: Record<string, string> = {
      GatesOfOlympus: 'vs20olympgate',
      SweetBonanza: 'vs20fruitsw',
    };
    const symbol = gameSymbolMap[gameName] || 'vs20olympgate';
    return `${baseUrl}/public/pragmatic/${gameName}/gs2c/html5Game.html?extGame=1&symbol=${symbol}&gname=${encodeURIComponent(gameName)}&jurisdictionID=99&mgckey=stylename@generic~SESSION@${session.token}&token=${session.token}`;
  };
}

export function buildKickassGameUrl(): (
  session: ActiveSession,
  input: ProviderEnterInput
) => string {
  const KICKASS_BASE_URL = 'https://r2kickass.cashflowcasino.com';
  return (session, input) => {
    const gameName = input.gameName.replace('KA', '');
    return `${KICKASS_BASE_URL}/kickass/${input.gameName}/index.html?token=${session.token}&g=${gameName}&p=x&u=237558600&t=${session.token}&ak=accessKey&cr=USD&loc=en&rlv=0&api_exit=/home&gameSessionId=${session.gameSessionId}`;
  };
}

export function buildNetgameGameUrl(
  baseUrl: string
): (
  session: ActiveSession,
  input: ProviderEnterInput
) => { gameUrl: string; isPortrait?: boolean } {
  return (session, input) => {
    let gameUrl = '';
    let isPortrait = true;
    if (
      input.gameName === 'CandyHeroesNG' ||
      input.gameName === 'LuckyFishingNG' ||
      input.gameName === 'FishingKingdomNG'
    ) {
      let gameId = 572;
      isPortrait = false;
      if (input.gameName === 'LuckyFishingNG') gameId = 652;
      if (input.gameName === 'FishingKingdomNG') gameId = 633;
      gameUrl = `https://arcadefiles.cashflowcasino.com/${input.gameName}/index.html?gameName=${input.gameName}&token=${session.token}&gameSessionId=${session.gameSessionId}from=https%3A%2F%2Fnetgamenv.com%2F&game=${gameId}&userId=18075132040&wshost=wss://${baseUrl.replace(/^https?:\/\//, '')}/ws/netgame:${input.gameName}?token=${session.token}&quality=hd&lang=en&noframe=yes`;
    } else {
      gameUrl = `${baseUrl}/netgameV2.html?gameName=${input.gameName}&token=${session.token}&gameSessionId=${session.gameSessionId}`;
    }
    return { gameUrl, isPortrait };
  };
}

export function buildRedTigerGameUrl(): (
  session: ActiveSession,
  input: ProviderEnterInput
) => string {
  return (session) => {
    const gameSlug = session.gameName.replace('RTG', '');
    return `https://r2-workernew.cashflowcasino.com/rtg/${gameSlug}.html?token=${session.token}`;
  };
}

// ============================================================
// Re-exports
// ============================================================

export { gameSessionService } from '@cashflow/api/modules/gameSession/gameSession.service';
export type {
  ActiveSession,
  CreateSessionOptions,
} from '../gameSession/session-types';

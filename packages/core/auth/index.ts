import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { createId } from "@paralleldrive/cuid2";
import { betterAuth } from "better-auth";
import { bearer, customSession, openAPI, username } from "better-auth/plugins";
import type { InferSelectModel } from "drizzle-orm";
import { env } from "../config/server.env";
import {
  accounts,
  agentTree,
  authSessions,
  db,
  eq,
  type OperatorWithProducts,
  apiKeys as schemaApiKey,
  type UserWithWallet,
  users,
  type VipInfo,
  verifications,
  type Wallet,
  wallets,
  operators,
} from "../db";
import { executeSessionHooks } from "./hooks";
import { logger } from "../utils/logger";

export { executeSessionHooks };

import { createAuthMiddleware } from "better-auth/api";
import { repositories } from "../db/cache";
import { emitValidated } from "../events";

export type { Session } from "better-auth";

const trustedOrigins = ["*"];

export const auth = betterAuth({
  baseURL: env.server.url,
  basePath: "/auth",
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      users,
      sessions: authSessions,
      accounts: accounts,
      verifications: verifications,
      apikey: schemaApiKey,
    },
  }),
  trustedOrigins,
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const walletId = createId();
          const _houseId = await db.select({ id: operators.id }).from(operators).where(eq(operators.name, "BOT_OP")).limit(1)
          if (!_houseId || !_houseId[0])
            throw new Error('no default operator')
          console.log(_houseId[0].id)
          if (!user.activeOperatorId) user.activeOperatorId = _houseId[0].id;

          const wallet = await db
            .insert(wallets)
            .values({
              id: walletId,
              userId: user.id, // May be null in before hook, updated in after
              operatorId: user.activeOperatorId as string,
              creditBalance: 0,
            })
            .returning();
          logger.debug("Creating user with walletId:", wallet);
          return {
            data: {
              ...user,
              activeWalletId: walletId,
            },
          };
        },
        after: async (newUser) => {
          try {
            let avatarUrl = "";
            if (newUser.image) {
              avatarUrl = `${env.AUTH_AVATAR_BASE_URL}/${newUser.image}`;
            } else {
              avatarUrl = `${env.AUTH_AVATAR_BASE_URL}/avatar-${Math.floor(Math.random() * 30) + 10}.webp`;
            }
            // Update wallet with userId (not available in before hook)
            await db
              .update(wallets)
              .set({ userId: newUser.id })
              .where(eq(wallets.id, newUser.activeWalletId as string));

            // Populate the wallet cache to prevent duplicate wallet creation
            // This ensures findByUserId will find the wallet in cache
            const wallet = await db.query.wallets.findFirst({
              where: { id: newUser.activeWalletId as string },
            });
            if (wallet) {
              try {
                const walletRepo = repositories.wallet;
                await walletRepo.save(wallet as Wallet);
              } catch (cacheError) {
                // Log but don't fail - cache population is not critical
                logger.warn(
                  "[Auth Hook] Failed to populate wallet cache:",
                  cacheError,
                );
              }
            }

            // 3. Handle Referral / Agent Tree
            if (newUser.referralCode) {
              // Cast to access additional field not in base type
              const referralCode = (newUser as Record<string, unknown>)["referralCode"] as string;
              const [referringAgent] = await db
                .select({ id: users.id })
                .from(users)
                .where(eq(users.referralCode, referralCode))
                .limit(1);

              if (referringAgent) {
                // Attach to tree
                // Self link
                await db.insert(agentTree).values({
                  ancestorId: newUser.id,
                  descendantId: newUser.id,
                  depth: 0,
                });

                // Ancestor links
                const ancestors = await db
                  .select({
                    ancestorId: agentTree.ancestorId,
                    depth: agentTree.depth,
                  })
                  .from(agentTree)
                  .where(eq(agentTree.descendantId, referringAgent.id));

                if (ancestors.length > 0) {
                  await db.insert(agentTree).values(
                    ancestors.map((a) => ({
                      ancestorId: a.ancestorId,
                      descendantId: newUser.id,
                      depth: a.depth + 1,
                    })),
                  );
                }

                // Increment referral count on agent profile
                const agentProfileRepo = repositories.agentProfile;
                await agentProfileRepo.incrementStats(referringAgent.id, {
                  totalCustomers: 1,
                });
              }
            }

            await db
              .update(users)
              .set({
                activeOperatorId: newUser.activeOperatorId as string,
                status: "ONLINE",
                name: newUser.name,
                emailVerified: true,
                avatar: avatarUrl,
              })
              .where(eq(users.id, newUser.id));
          } catch (err) {
            logger.error("[Auth Hook] Error in after hook:", err);
            throw err;
          }
        },
      },
    },
    session: {
      create: {
        after: async (session) => {
          // Get user's operatorId
          const [user] = await db
            .select()
            .from(users)
            .where(eq(users.id, session.userId))
            .limit(1);

          await db
            .update(users)
            .set({
              status: "ONLINE",
            })
            .where(eq(users.id, session.userId));

          // Emit user.online event
          emitValidated("user.online", {
            userId: session.userId,
            operatorId: user?.activeOperatorId || "",
            avatar: user?.avatar || "",
            username: user?.username || "",
            activeGameSessionId: user?.activeGameSessionId || "",
          });
        },
      },
      delete: {
        after: async (session) => {
          // Get user's operatorId
          const [user] = await db
            .select({ activeOperatorId: users.activeOperatorId })
            .from(users)
            .where(eq(users.id, session.userId))
            .limit(1);

          emitValidated("session.invalidated", {
            sessionId: session.id,
            userId: session.userId,
            operatorId: user?.activeOperatorId || "",
            reason: "deleted",
          });
          // Emit user.offline event for operator dashboard
          emitValidated("user.offline", {
            userId: session.userId,
            operatorId: user?.activeOperatorId || "",
          });
          await db
            .update(users)
            .set({
              status: "OFFLINE",
            })
            .where(eq(users.id, session.userId));
        },
      },
    },
  },

  account: {
    modelName: "accounts",
  },
  verification: {
    modelName: "verifications",
  },
  hooks: {
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path.startsWith("/sign-in")) {
        const newSession = ctx.context.newSession;
        if (newSession) {
          const userRepository = repositories.user;

          await userRepository.invalidateCache(newSession.user.id);
        }
      }
    }),
  },
  user: {
    modelName: "users",
    fields: {
      name: "username",
      image: "avatar",
      displayUsername: "username",
      activeOperatorId: "activeOperatorId",
      activeWalletId: "activeWalletId",
      roles: "roles",
    },
    additionalFields: {
      // displayUsername: {
      //   type: "string",
      //   required: true,
      //   input: false,
      //   fieldName: "displayUsername",
      // },
      isBot: {
        type: "boolean",
        defaultValue: false,
        input: true,
      },
      xp: {
        type: "number",
        defaultValue: 0,
        input: false,
      },
      vipLevel: {
        type: "number",
        defaultValue: 0,
        input: false,
        fieldName: "vipLevel",
      },
      activeOperatorId: {
        type: "string",
        required: false,
        fieldName: "activeOperatorId",
      },
      activeWalletId: {
        type: "string",
        input: false,
        fieldName: "activeWalletId",
      },
      status: {
        type: "string",
        defaultValue: "OFFLINE",
        input: false,
      },
      activeGameSessionId: {
        type: "string",
        required: false,
        input: false,
        fieldName: "activeGameSessionId",
      },
      roles: {
        type: "string",
        required: false,
        input: false,
        fieldName: "roles",
      },
      referralCode: {
        type: "string",
        required: false,
        input: true,
        fieldName: "referralCode",
      },
    },
  },

  emailAndPassword: {
    enabled: true,
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7 * 4,
    modelName: "sessions",
    storeSessionInDatabase: true,
    preserveSessionInDatabase: true,
  },
  advanced: {
    defaultCookieAttributes: {
      sameSite: env.NODE_ENV === "production" ? "none" : "lax",
      secure: env.NODE_ENV === "production",
      httpOnly: true,
    },
    crossSubDomainCookies: {
      enabled: env.NODE_ENV === "production",
      domain: env.AUTH_COOKIE_DOMAIN,
    },
  },
  plugins: [
    username(),
    bearer(),
    openAPI(),
    // apiKey({
    //   enableMetadata: true,
    //   enableSessionForAPIKeys: true,
    // }),
    customSession(async ({ user, session }): Promise<CustomSessionData> => {
      logger.debug("getting custom auth session");
      const userRepository = repositories.user;
      const operatorRepository = repositories.operator;

      const userWithWallet = await userRepository.findWithWallet(user.id);
      if (!userWithWallet) {
        throw new Error("User not found");
      }
      const operator = await operatorRepository.findById(
        userWithWallet.activeOperatorId,
      );
      if (!operator) {
        throw new Error("Operator not found");
      }

      const hookResults = await executeSessionHooks(
        user.id,
        userWithWallet.activeOperatorId,
        session.id,
      );
      await userRepository.update(user.id, () => ({
        // ...entity,
        ...userWithWallet,
        status: "ONLINE",
        isOnline: true,
      }));
      return {
        roles: userWithWallet.roles || ["player"],
        user: userWithWallet,
        operator,
        vipInfo: hookResults.vipInfo ?? null,
        session,
      };
    }),
  ],
});
export type Auth = typeof auth;

export type CustomSessionData = {
  roles: string[];
  user: UserWithWallet;
  operator: Partial<OperatorWithProducts>;
  vipInfo: VipInfo | null;
  session: Partial<InferSelectModel<typeof authSessions>>;
};

export * from "./hooks";

/**
 * Cashier Routes (oRPC v2)
 *
 * Payment processing: player selection, bundles, deposits, operator info.
 * Player listing/search logic delegated to players.service.ts.
 */

import { ORPCError } from "@orpc/server";
import z from "zod";
import { authed } from "../../index";
import { logger } from "../../utils/logger";
import { usersService } from "../users/users.service";
import { luckyReelsService } from "../vip/lucky-reels.service";
import { walletService } from "../wallet/wallet.service";
import { operatorService } from "./operator.service";

// --- Zod Schemas ---

const ProcessDepositSchema = z.object({
  userId: z.string(),
  productId: z.string(),
  method: z.enum(["deposit_instore_cash", "deposit_instore_card"]),
  paidAmount: z.number().optional(),
});

// --- Helpers ---

const CASHIER_ROLES = ["cashier", "operator", "admin", "super_admin"];
const ADMIN_ROLES = ["admin", "super_admin"];

function assertCashierAccess(roles: string[]) {
  if (!roles.some((role) => CASHIER_ROLES.includes(role))) {
    throw new ORPCError("FORBIDDEN", {
      message: "Insufficient permissions. Required role: cashier, operator, or admin",
    });
  }
}

function isAdmin(roles: string[]): boolean {
  return roles.some((role) => ADMIN_ROLES.includes(role));
}

// --- Router Implementation ---

/**
 * GET /rpc/cashier/getPlayers
 * Returns all players with their wallet stats for cashier selection
 */
const getPlayers = authed.handler(async ({ context }) => {
  const currentUser = context.userContext.user;
  const userRoles = currentUser.roles || [];
  assertCashierAccess(userRoles);

  const operatorId = isAdmin(userRoles) ? undefined : currentUser.activeOperatorId;
  const data = await usersService.listPlayers(operatorId);

  return { data };
});

/**
 * GET /rpc/cashier/getBundles
 * Returns available credit bundles/products
 */
const getBundles = authed.handler(async ({ context }) => {
  const currentUser = context.userContext.user;
  const productList = await walletService.getActiveProducts(currentUser.activeOperatorId);

  const bundles = productList.map((product) => ({
    id: product.id,
    name: product.title,
    desc: `${product.amountToReceiveInCredits / 100} Credits`,
    price: product.priceInCents / 100,
    bonus: product.bonusTotalInCredits / 100,
    image: product.url,
    bestValue: product.bestValue,
  }));

  return { data: bundles };
});

/**
 * POST /rpc/cashier/processDeposit
 * Process an in-store deposit (cash or card)
 */
const processDeposit = authed.input(ProcessDepositSchema).handler(async ({ context, input }) => {
  const operatorId = context.userContext.user.activeOperatorId;

  if (!operatorId) {
    throw new ORPCError("BAD_REQUEST", {
      message: "Operator not assigned to user",
    });
  }

  const depositCheck = await luckyReelsService.canMakeDeposit(input.userId);
  if (!depositCheck.allowed) {
    throw new ORPCError("BAD_REQUEST", {
      message: depositCheck.reason || "Cannot make deposit at this time",
    });
  }

  try {
    const depositResult = await walletService.initiateDeposit(
      input.userId,
      operatorId,
      input.productId,
      input.method,
      "",
      input.paidAmount ? input.paidAmount * 100 : undefined,
    );

    const success = await walletService.processDepositAndGrantBonus(depositResult.id);

    if (!success) {
      throw new ORPCError("BAD_REQUEST", {
        message: "Failed to process deposit - operator may have insufficient balance",
      });
    }

    const balance = await walletService.getBalance(input.userId);

    return {
      success: true,
      depositId: depositResult.id,
      totalCreditsReceived: depositResult.totalAmountReceivedInCents / 100,
      bonusReceived: depositResult.bonusAmountReceivedInCents / 100,
      newBalance: (balance ?? 0) / 100,
    };
  } catch (error) {
    logger.error("[Cashier] Process deposit error: " + (error instanceof Error ? error.message : error));
    throw new ORPCError("INTERNAL_SERVER_ERROR", {
      message: error instanceof Error ? error.message : "Failed to process deposit",
    });
  }
});

/**
 * GET /rpc/cashier/getOperatorInfo
 * Returns current operator info including bank balance
 */
const getOperatorInfo = authed.handler(async ({ context }) => {
  const operatorId = context.userContext.user.activeOperatorId;

  if (!operatorId) {
    throw new ORPCError("BAD_REQUEST", {
      message: "No operator assigned",
    });
  }

  const info = await operatorService.getOperatorInfo(operatorId);

  if (!info) {
    throw new ORPCError("NOT_FOUND", {
      message: "Operator not found",
    });
  }

  return info;
});

/**
 * GET /rpc/cashier/searchPlayers
 * Search players by name or ID
 */
const searchPlayers = authed
  .input(
    z.object({
      query: z.string(),
    }),
  )
  .handler(async ({ context, input }) => {
    const currentUser = context.userContext.user;
    const userRoles = currentUser.roles || [];
    assertCashierAccess(userRoles);

    const operatorId = isAdmin(userRoles) ? undefined : currentUser.activeOperatorId;
    const data = await usersService.searchPlayers(input.query, operatorId);

    return { data };
  });

export const cashierRouter = {
  getPlayers,
  getBundles,
  processDeposit,
  getOperatorInfo,
  searchPlayers,
};

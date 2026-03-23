import { ORPCError } from "@orpc/server";
import { z } from "zod";
import { authed } from "../..";
import { db, eq, operators } from "../../";

export const dashboardActionsRouter = {
  toggleEmergencyStop: authed
    .input(
      z.object({
        newState: z.boolean(),
        targetOperatorId: z.string().optional(),
      }),
    )
    .handler(async ({ context, input }) => {
      const { userContext } = context;
      const user = userContext.user;
      let operatorIdToUpdate: string | null | undefined = user.activeOperatorId;
      const isSuperAdmin = user.roles?.includes("super_admin");

      if (input.targetOperatorId) {
        if (!isSuperAdmin)
          throw new ORPCError("UNAUTHORIZED", {
            message: "Only Super Admins can target specific operators.",
          });
        operatorIdToUpdate = input.targetOperatorId;
      }
      if (!operatorIdToUpdate)
        throw new ORPCError("BAD_REQUEST", {
          message: "No operator ID associated with request.",
        });

      await db

        .update(operators)
        .set({
          emergencyStop: input.newState,
          updatedAt: new Date(),
        })
        .where(eq(operators.id, operatorIdToUpdate));
      return {
        success: true,
        emergencyStop: input.newState,
        operatorId: operatorIdToUpdate,
      };
    }),
};

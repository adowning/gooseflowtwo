import z from "zod";

export const UniversalSpinRequestSchema = z.object({
  // Normalized Identity
  providerId: z.enum(["relax", "hacksaw", "universal"]),
  sessionId: z.string(),
  gameId: z.string(),
  roundId: z.string(), // We will generate one if the provider doesn't send one

  // Normalized Financials (Integers/Cents)
  wagerAmount: z.number().int().min(0).default(0),
  winAmount: z.number().int().min(0).default(0),

  // Normalized Action Context
  actionType: z.enum(["BET", "WIN", "CONTINUE", "REFUND", "BONUS"]),

  // Metadata for Audit Trail (Store original IDs here)
  metadata: z.object({
    originalRoundId: z.string().optional(),
    promotionId: z.string().optional(),
    isAutoplay: z.boolean().default(false),
    rawAction: z.string().optional(), // 'ga' or 'continueInstructions'
  }),
});
export type UniversalGameRequest = z.infer<typeof UniversalSpinRequestSchema>;

// ============================================================
// Red Tiger Types
// ============================================================

// ============================================================
// Universal Provider Types
// ============================================================

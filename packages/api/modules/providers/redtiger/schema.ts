import z from "zod";

export const RedTigerRequestSchema = z
  .object({
    token: z.string().nullable(),
    sessionId: z.string(),
    playMode: z.string(),
    gameId: z.string(),
    userData: z.object({
      userId: z.string().or(z.number()),
      hash: z.string(),
      affiliate: z.string(),
      lang: z.string(),
      channel: z.string(),
      userType: z.string(),
      fingerprint: z.string().uuid().or(z.string()),
    }),
    custom: z.object({
      siteId: z.string(),
      extras: z.string().optional(),
      context: z.unknown().optional(),
    }),
    temporary: z
      .object({
        _rtgFullUrl: z.string().optional(),
      })
      .optional()
      .default({}),
  })
  .passthrough();

export type RedTigerRequest = z.infer<typeof RedTigerRequestSchema>;

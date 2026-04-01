import z from "zod";

export const RedTigerSettingsRequestSchema = z.object({
  data: z.object({
    token: z.string().nullable(),
    sessionId: z.string(),
    playMode: z.string(),
    gameId: z.string(),
    stake: z.number(),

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
  }),
});
// .passthrough();

export type RedTigerSettingsRequest = z.infer<
  typeof RedTigerSettingsRequestSchema
>;

export const RedTigerSpinInputSchema = z.object({
  data: z.object({
    token: z.string(),
    sessionId: z.string(),
    playMode: z.string(),
    gameId: z.string(),
    userData: z.object({
      userId: z.number(),
      hash: z.string(),
      affiliate: z.string(),
      lang: z.string(),
      channel: z.string(),
      userType: z.string(),
      fingerprint: z.string().uuid(),
    }),
    custom: z.object({
      siteId: z.string(),
      extras: z.string(),
    }),
    stake: z.number(),
    bonusId: z.string().nullable(),
    extras: z.unknown().nullable(),
    gameMode: z.number(),
  }),
});

export type RedTigerSpinInput = z.infer<typeof RedTigerSpinInputSchema>;

export const RedTigerSpinRequestSchema = z.object({
  token: z.string(),
  sessionId: z.string(),
  playMode: z.string(),
  gameId: z.string(),
  userData: z.object({
    userId: z.number(),
    hash: z.string(),
    affiliate: z.string(),
    lang: z.string(),
    channel: z.string(),
    userType: z.string(),
    fingerprint: z.string().uuid(),
  }),
  custom: z.object({
    siteId: z.string(),
    extras: z.string(),
  }),
  stake: z.number(),
  bonusId: z.string().nullable(),
  extras: z.unknown().nullable(),
  gameMode: z.number(),
});

export type RedTigerSpinRequest = z.infer<typeof RedTigerSpinRequestSchema>;

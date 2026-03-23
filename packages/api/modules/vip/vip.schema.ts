import z from "zod";

export const RewardBadgeSchema = z.object({
  text: z.string(),
  bgClass: z.string(),
});

export type RewardBadge = z.infer<typeof RewardBadgeSchema>;

export const RewardItemSchema = z.object({
  id: z.string(),
  icon: z.string(),
  badge: RewardBadgeSchema.optional(),
  title: z.string(),
  subtitleHtml: z.string().optional(),
  actionText: z.string(),
  actionId: z.string().optional(),
});

export type RewardItem = z.infer<typeof RewardItemSchema>;

export const DailyRewardDaySchema = z.object({
  id: z.string().optional(),
  day: z.number(),
  status: z.enum(["today", "locked", "special"]),
  amount: z.string(),
  title: z.string().optional(),
  subtitle: z.string().optional(),
});

export type DailyRewardDay = z.infer<typeof DailyRewardDaySchema>;

export const LeaderboardEntrySchema = z.object({
  rank: z.number(),
  name: z.string(),
  location: z.string(),
  points: z.number(),
  prize: z.string(),
});

export type LeaderboardEntry = z.infer<typeof LeaderboardEntrySchema>;

export const DailyPlaybackStepSchema = z.object({
  icon: z.string(),
  title: z.string(),
  description: z.string(),
});

export const DailyPlaybackConfigSchema = z.object({
  steps: z.array(DailyPlaybackStepSchema),
  rewardAmount: z.string(),
  buttonText: z.string(),
});

export type DailyPlaybackConfig = z.infer<typeof DailyPlaybackConfigSchema>;

export const DailyRewardsConfigSchema = z.object({
  headerTitle: z.string(),
  headerSubtitle: z.string(),
  gameImageUrl: z.string(),
});

export type DailyRewardsConfig = z.infer<typeof DailyRewardsConfigSchema>;

export const InviteFriendsStepSchema = z.object({
  icon: z.string(),
  title: z.string(),
  description: z.string(),
});

export const InviteFriendsConfigSchema = z.object({
  promoCode: z.string(),
  inviteBaseUrl: z.string(),
  shareRewardAmount: z.string(),
  friendRewardAmount: z.string(),
  stepDescriptions: z.array(InviteFriendsStepSchema),
  subtitleLine: z.string(),
});

export type InviteFriendsConfig = z.infer<typeof InviteFriendsConfigSchema>;

export const LuckyReelsInfoStepSchema = z.object({
  icon: z.string(),
  title: z.string(),
  description: z.string(),
});

export const LuckyReelsConfigSchema = z.object({
  progressDone: z.number(),
  progressTotal: z.number(),
  progressStatusLabel: z.string(),
  lockedLabel: z.string(),
  purchaseAmount: z.string(),
  reelPercentages: z.array(z.number()),
  timerText: z.string(),
  infoSteps: z.array(LuckyReelsInfoStepSchema),
  exampleText: z.string(),
});

export type LuckyReelsConfig = z.infer<typeof LuckyReelsConfigSchema>;

export const TeamRaceConfigSchema = z.object({
  raceName: z.string(),
  prizePool: z.string(),
});

export type TeamRaceConfig = z.infer<typeof TeamRaceConfigSchema>;

export const VerifyPhoneConfigSchema = z.object({
  rewardAmount: z.string(),
  otpLength: z.number(),
  countryCode: z.string(),
  countryFlag: z.string(),
  resendTimer: z.number(),
});

export type VerifyPhoneConfig = z.infer<typeof VerifyPhoneConfigSchema>;

export const InviteStatsSchema = z.object({
  invited: z.number(),
  qualified: z.number(),
  earned: z.number(),
});

export type InviteStats = z.infer<typeof InviteStatsSchema>;

export const RewardsDataSchema = z.object({
  rewardsList: z.array(RewardItemSchema),
  dailyRewards: z.array(DailyRewardDaySchema),
  timeUntilReset: z.number().optional(),
  canClaimToday: z.boolean().optional(),
  leaderboard: z.array(LeaderboardEntrySchema),
  inviteStats: InviteStatsSchema,
  dailyPlayback: DailyPlaybackConfigSchema,
  dailyRewardsConfig: DailyRewardsConfigSchema,
  inviteFriends: InviteFriendsConfigSchema,
  luckyReels: LuckyReelsConfigSchema,
  teamRace: TeamRaceConfigSchema,
  verifyPhone: VerifyPhoneConfigSchema,
});

export type RewardsData = z.infer<typeof RewardsDataSchema>;

export const GetRewardsDataInputSchema = z.object({
  userId: z.string().optional(),
});

export type GetRewardsDataInput = z.infer<typeof GetRewardsDataInputSchema>;

export const ClaimDailyRewardInputSchema = z.object({
  day: z.number().min(1),
});

export type ClaimDailyRewardInput = z.infer<typeof ClaimDailyRewardInputSchema>;

export const ClaimInviteRewardInputSchema = z.object({
  friendId: z.string(),
});

export type ClaimInviteRewardInput = z.infer<typeof ClaimInviteRewardInputSchema>;

export const VerifyPhoneInputSchema = z.object({
  phoneNumber: z.string(),
  otpCode: z.string(),
});

export type VerifyPhoneInput = z.infer<typeof VerifyPhoneInputSchema>;

export const SpinLuckyReelsInputSchema = z.object({
  purchaseAmount: z.string(),
});

export type SpinLuckyReelsInput = z.infer<typeof SpinLuckyReelsInputSchema>;

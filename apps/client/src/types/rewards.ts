export interface RewardBadge {
  text: string;
  bgClass: string;
}

export interface RewardItem {
  id: string;
  icon: string;
  badge?: RewardBadge;
  title: string;
  subtitleHtml?: string;
  actionText: string;
  actionId?: string;
}

export interface DailyRewardDay {
  id?: string;
  day: number;
  status: "today" | "locked" | "special";
  amount: string;
  title?: string;
  subtitle?: string;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  location: string;
  points: number;
  prize: string;
}

export interface DailyPlaybackConfig {
  steps: { icon: string; title: string; description: string }[];
  rewardAmount: string;
  buttonText: string;
}

export interface DailyRewardsConfig {
  headerTitle: string;
  headerSubtitle: string;
  gameImageUrl: string;
}

export interface InviteFriendsConfig {
  promoCode: string;
  inviteBaseUrl: string;
  shareRewardAmount: string;
  friendRewardAmount: string;
  stepDescriptions: { icon: string; title: string; description: string }[];
  subtitleLine: string;
}

export interface LuckyReelsConfig {
  progressDone: number;
  progressTotal: number;
  progressStatusLabel: string;
  lockedLabel: string;
  purchaseAmount: string;
  reelPercentages: number[];
  timerText: string;
  infoSteps: { icon: string; title: string; description: string }[];
  exampleText: string;
}

export interface TeamRaceConfig {
  raceName: string;
  prizePool: string;
}

export interface VerifyPhoneConfig {
  rewardAmount: string;
  otpLength: number;
  countryCode: string;
  countryFlag: string;
  resendTimer: number;
}

export interface RewardsData {
  rewardsList: RewardItem[];
  dailyRewards: DailyRewardDay[];
  timeUntilReset?: number;
  canClaimToday?: boolean;
  leaderboard: LeaderboardEntry[];
  inviteStats: { invited: number; qualified: number; earned: number };
  dailyPlayback: DailyPlaybackConfig;
  dailyRewardsConfig: DailyRewardsConfig;
  inviteFriends: InviteFriendsConfig;
  luckyReels: LuckyReelsConfig;
  teamRace: TeamRaceConfig;
  verifyPhone: VerifyPhoneConfig;
}

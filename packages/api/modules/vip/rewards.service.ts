import { dailyLoginBonusService } from "./daily-login.service";
import { inviteService } from "./invite.service";
import { leaderboardService } from "./leaderboard.service";
import { luckyReelsService } from "./lucky-reels.service";
import { teamRaceService } from "./team-race.service";
import type { RewardsData } from "./vip.schema";

class RewardsService {
  private static instance: RewardsService;

  private constructor() {}

  static getInstance(): RewardsService {
    if (!RewardsService.instance) {
      RewardsService.instance = new RewardsService();
    }
    return RewardsService.instance;
  }

  async getRewardsDashboard(userId: string, operatorId: string): Promise<RewardsData> {
    const [leaderboard, inviteStats, inviteConfig, luckyReelsConfig, teamRaceConfig, streakStatus] =
      await Promise.all([
        leaderboardService.getLeaderboard(operatorId),
        inviteService.getInviteStats(userId),
        inviteService.getInviteConfig(operatorId),
        luckyReelsService.getLuckyReelsConfig(),
        teamRaceService.getTeamRaceConfig(),
        dailyLoginBonusService.getStreakStatus(userId, operatorId),
      ]);

    const rewardsList = [
      {
        id: "1",
        icon: "📅",
        title: "Log in daily",
        subtitleHtml: "Get guaranteed free rewards",
        actionText: "CLAIM",
        actionId: "claimDailyBtn",
      },
      {
        id: "2",
        icon: "🏆",
        title: "Complete tasks and earn<br>rewards!",
        subtitleHtml: '<span class="text-lg leading-none">🪙</span> 50,000',
        actionText: "START",
        actionId: "bonus",
      },
      {
        id: "3",
        icon: "🎰",
        badge: { text: "Game of the week", bgClass: "bg-[#00c950]" },
        title: "Burning Wins 20: Classic<br>$$erieS",
        actionText: "PLAY",
      },
      {
        id: "4",
        icon: "/images/races/imgi_20_0.73071100 1752849297-imageSmall-687a5b91b265b-races img 2.webp",
        badge: { text: "Team Race", bgClass: "bg-[#6b21a8]" },
        title: "Race: Rise of Rivals",
        subtitleHtml:
          'Split the Grand Prize <span class="text-[#20d866] font-bold flex items-center gap-1"><span class="text-sm">💵</span> 1,000.00</span>',
        actionText: "JOIN",
        actionId: "joinTeamRaceBtn",
      },
      {
        id: "5",
        icon: "/images/wheel/wheel_board.webp",
        title: "Funrize Wheel",
        subtitleHtml:
          'Max win <div class="flex items-center gap-2 mt-0.5"><span class="text-cyan-400 font-bold flex items-center gap-1 text-[14px]"><img src="/images/wheel/wheel_board.webp" class="w-5 h-5 object-contain" /> 50 Spins</span> <span class="text-[#20d866] font-bold flex items-center gap-1 text-[14px]"><span class="text-sm">💵</span> 4.00</span></div>',
        actionText: "SPIN",
        actionId: "wheel",
      },
      {
        id: "6",
        icon: "💰",
        badge: { text: "Best Deal", bgClass: "bg-[#00a8cc]" },
        title: "",
        subtitleHtml:
          '<div class="flex items-center gap-2"><span class="text-cyan-400 font-bold flex items-center gap-1 text-[15px]"><img src="/images/wheel/wheel_board.webp" class="w-5 h-5 object-contain" /> 20 Spins</span> <span class="text-white font-bold text-[15px]">+</span> <span class="text-[#20d866] font-bold flex items-center gap-1 text-[15px]"><span class="text-lg">💵</span> 100.00</span></div>',
        actionText: "$ 49.99",
        actionId: "shop",
      },
      {
        id: "7",
        icon: "🛍️",
        badge: { text: "Most Popular", bgClass: "bg-[#f97316]" },
        title: "",
        subtitleHtml:
          '<div class="flex items-center gap-2"><span class="text-cyan-400 font-bold flex items-center gap-1 text-[15px]"><img src="/images/wheel/wheel_board.webp" class="w-5 h-5 object-contain" /> 10 Spins</span> <span class="text-white font-bold text-[15px]">+</span> <span class="text-[#20d866] font-bold flex items-center gap-1 text-[15px]"><span class="text-lg">💵</span> 50.00</span></div>',
        actionText: "$ 24.99",
        actionId: "shop",
      },
      {
        id: "8",
        icon: "🔥",
        badge: { text: "Hot", bgClass: "bg-[#84cc16]" },
        title: "",
        subtitleHtml:
          '<div class="flex items-center gap-2"><span class="text-cyan-400 font-bold flex items-center gap-1 text-[15px]"><img src="/images/wheel/wheel_board.webp" class="w-5 h-5 object-contain" /> 5 Spins</span> <span class="text-white font-bold text-[15px]">+</span> <span class="text-[#20d866] font-bold flex items-center gap-1 text-[15px]"><span class="text-lg">💵</span> 12.50</span></div>',
        actionText: "$ 4.99",
        actionId: "shop",
      },
      {
        id: "9",
        icon: "🚩",
        title: "Invite friends!",
        subtitleHtml:
          'You earn <span class="text-[#f5c64f] font-bold flex items-center gap-0.5"></span> <span class="text-[#20d866] font-bold flex items-center gap-0.5"><span class="text-sm">💵</span> 25.00</span>',
        actionText: "COPY LINK",
        actionId: "mainCopyLinkBtn",
      },
      {
        id: "10",
        icon: "🍀",
        title: "Magic Clover",
        subtitleHtml:
          'Ends in: <span class="text-white">00 H 28 M 56 S</span><br>Prizes still available: <span class="text-white">249</span>',
        actionText: "OPEN",
        actionId: "bonus",
      },
      {
        id: "11",
        icon: "👝",
        title: "Daily PlayBack 5%",
        subtitleHtml:
          'Get up to <div class="flex items-center gap-2 mt-0.5"> <span class="text-[#20d866] font-bold flex items-center gap-1 text-[14px]"><span class="text-sm">💵</span> 20.00</span></div>',
        actionText: "MORE INFO",
        actionId: "playbackInfoBtn",
      },
    ];

    const dailyPlayback = {
      steps: [
        {
          icon: "🎯",
          title: "Play and Spend",
          description:
            "Play Tournament Coins or free Promotional Entries daily to qualify for reward.",
        },
        {
          icon: "📊",
          title: "Lose More Than You Win",
          description:
            'If you lose more coins than you win in a day, we\'ll give you a <span class="text-[#f5c64f] font-black">portion back</span>.',
        },
        {
          icon: "🪙",
          title: "Claim Your Coins Back",
          description:
            'Claim your coins back within <span class="text-white font-black">24 hours</span> after award is calculated.',
        },
      ],
      rewardAmount: "20.00",
      buttonText: "Got It",
    };

    const verifyPhone = {
      rewardAmount: "25,000",
      otpLength: 4,
      countryCode: "+1",
      countryFlag: "🇺🇸",
      resendTimer: 59,
    };

    const dailyRewards = [1, 2, 3, 4, 5, 6, 7].map((day) => {
      let status: "today" | "locked" | "special" = "locked";
      if (day === streakStatus.currentDay) {
        status = "today";
      } else if (day === 7) {
        status = "special";
      }

      return {
        id: `daily-${day}`,
        day,
        status,
        amount: day === 7 ? "10 FREE PLAYS" : "0.20",
        title: day === 7 ? "27 Very Cherry..." : undefined,
        subtitle: day === 7 ? "in 27 Very Cherry: Classic $$..." : undefined,
      };
    });

    const dailyRewardsConfig = {
      headerTitle: "Daily<br />Rewards",
      headerSubtitle: "Log in daily \u2014 get guaranteed<br />free rewards",
      gameImageUrl: "https://images.cashflowcasino.com/FishingKingdomNG.webp",
    };

    return {
      rewardsList,
      dailyRewards,
      timeUntilReset: streakStatus.timeUntilReset ?? undefined,
      canClaimToday: streakStatus.canSpin,
      leaderboard,
      inviteStats,
      dailyPlayback,
      dailyRewardsConfig,
      inviteFriends: inviteConfig,
      luckyReels: luckyReelsConfig,
      teamRace: teamRaceConfig,
      verifyPhone,
    };
  }
}

export const rewardsService = RewardsService.getInstance();

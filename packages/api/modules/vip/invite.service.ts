import type { InviteFriendsConfig, InviteStats } from "./vip.schema";

class InviteService {
  private static instance: InviteService;

  private constructor() {}

  static getInstance(): InviteService {
    if (!InviteService.instance) {
      InviteService.instance = new InviteService();
    }
    return InviteService.instance;
  }

  getInviteStats(_userId: string): InviteStats {
    return {
      invited: 0,
      qualified: 0,
      earned: 0,
    };
  }

  getInviteConfig(_operatorId: string): InviteFriendsConfig {
    return {
      promoCode: "FEZV60",
      inviteBaseUrl: "api.cashflowcasino.com/invite/",
      shareRewardAmount: "500,000",
      friendRewardAmount: "400,000",
      stepDescriptions: [
        {
          icon: "🎯",
          title: "You send an invitation",
          description: "Invite your friend using referral link, QR-code, or promo code.",
        },
        {
          icon: "📊",
          title: "Friend joins & qualifies",
          description: "Friend should join via your link and purchase packages worth $29.99 total.",
        },
        {
          icon: "🎁",
          title: "You both get rewarded!",
          description: "You receive 500,000 Coins. Friend gets 400,000 Coins.",
        },
      ],
      subtitleLine: "The bigger your network, the more rewards you get!",
    };
  }
}

export const inviteService = InviteService.getInstance();

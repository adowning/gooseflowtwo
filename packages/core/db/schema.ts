// import * as tables from "./schema.tables"

// export const schema = { ...tables }

// export * from "./schema.tables"
// This file is a "pure" table list for drizzle-kit.
// It avoids barrel files and indirect logic imports that crash Node/Drizzle evaluation.

export {
  dailyLoginRewards,
  dailyLoginStreaks,
  operatorDailyBonusConfigs,
} from "./tables/bonus/daily_login";
export { chatBans } from "./tables/chat/chat_bans";
export { chatBlocks } from "./tables/chat/chat_blocks";
export { chatChannels } from "./tables/chat/chat_channels";
export { chatMessages } from "./tables/chat/chat_messages";
export { chatMotd } from "./tables/chat/chat_motd";
export { betLogs } from "./tables/financial/bet_logs";
export { depositLogs } from "./tables/financial/deposit_logs";
export { wallets } from "./tables/financial/wallets";
export { withdrawalLogs } from "./tables/financial/withdrawal_logs";
export {
  arcadeJackpots,
  arcadePlayers,
  arcadeSessions,
  arcadeTournaments,
} from "./tables/gameplay/arcade";
export { blackjackBets } from "./tables/gameplay/blackjack_bets";
export { blackjackGames } from "./tables/gameplay/blackjack_games";
export { blackjackMessage } from "./_archive/tables/gameplay/blackjack_message";
export { gameSessions } from "./tables/gameplay/game_sessions";
export { games } from "./tables/gameplay/games";
export { leaderboards } from "./_archive/tables/gameplay/leaderboards";
export { providerResponses } from "./tables/gameplay/provider_responses";
export { providerSessions } from "./_archive/tables/gameplay/provider_sessions";
export { spinLogs } from "./tables/gameplay/spin_logs";
export { operatorDailyStats } from "./tables/operators/operator_daily_stats";
export { operators } from "./tables/operators/operators";
export { products } from "./tables/operators/products";
export { agentProfiles } from "./tables/users/agent_profiles";
export { accounts, apiKeys, authSessions, verifications } from "./tables/users/auth";
export { users } from "./tables/users/users";
export { affiliateWithdrawals } from "./tables/vip-affiliate/affiliate_withdrawals";
export { agentTree } from "./tables/vip-affiliate/agent_tree";
export { luckyReelsClaims } from "./tables/vip-affiliate/lucky_reels";
export { vipRanks } from "./tables/vip-affiliate/vip_ranks";
export { vipRewardLogs } from "./tables/vip-affiliate/vip_reward_logs";

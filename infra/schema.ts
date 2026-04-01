import * as betLogs from "./tables/financial/bet_logs";
import * as depositLogs from "./tables/financial/deposit_logs";
import * as wallets from "./tables/financial/wallets";
import * as withdrawalLogs from "./tables/financial/withdrawal_logs";
import * as arcade from "./tables/gameplay/arcade";
import * as blackjackGames from "./tables/gameplay/blackjack_games";
import * as blackjackMessage from "./tables/gameplay/blackjack_message";
import * as gameSessions from "./tables/gameplay/game_sessions";
import * as games from "./tables/gameplay/games";
import * as redtigerSettings from "./tables/gameplay/redtiger_settings";
import * as providerResponses from "./tables/gameplay/provider_responses";
import * as operatorDailyStats from "./tables/operators/operator_daily_stats";
import * as operators from "./tables/operators/operators";
import * as products from "./tables/operators/products";
// Relations must be included for db.query.* to work with 'with' clauses
import * as coreRelations from "./tables/relations/core";
import * as financeRelations from "./tables/relations/finance";
import * as gameplayRelations from "./tables/relations/gameplay";
import * as marketingRelations from "./tables/relations/marketing";
import * as auth from "./tables/users/auth";
import * as users from "./tables/users/users";
import * as affiliateWithdrawals from "./tables/vip-affiliate/affiliate_withdrawals";
import * as agentTree from "./tables/vip-affiliate/agent_tree";
import * as vipRanks from "./tables/vip-affiliate/vip_ranks";
import * as vipRewardLogs from "./tables/vip-affiliate/vip_reward_logs";

// Combined schema object for Drizzle (tables + relations)
export const schema = {
  ...arcade,
  ...auth,
  ...operators,
  ...users,
  ...operatorDailyStats,
  ...wallets,
  ...betLogs,
  ...withdrawalLogs,
  ...depositLogs,
  ...products,
  ...providerResponses,
  ...blackjackGames,
  ...blackjackMessage,
  ...games,
  ...gameSessions,
  ...redtigerSettings,
  ...vipRewardLogs,
  ...vipRanks,
  ...affiliateWithdrawals,
  ...agentTree,
  ...coreRelations,
  ...financeRelations,
  ...gameplayRelations,
  ...marketingRelations,
};
export * from "./tables/financial/bet_logs";
export * from "./tables/financial/deposit_logs";
export * from "./tables/financial/wallets";
export * from "./tables/financial/withdrawal_logs";
export * from "./tables/gameplay/arcade";
export * from "./tables/gameplay/blackjack_games";
export * from "./tables/gameplay/blackjack_message";
export * from "./tables/gameplay/game_sessions";
export * from "./tables/gameplay/games";
export * from "./tables/gameplay/redtiger_settings";
export * from "./tables/gameplay/provider_responses";
export * from "./tables/operators/operator_daily_stats";
export * from "./tables/operators/operators";
export * from "./tables/operators/products";
export * from "./tables/relations/core";
export * from "./tables/relations/finance";
export * from "./tables/relations/gameplay";
export * from "./tables/relations/marketing";
export * from "./tables/users/auth";
export * from "./tables/users/users";
export * from "./tables/vip-affiliate/affiliate_withdrawals";
export * from "./tables/vip-affiliate/agent_tree";
export * from "./tables/vip-affiliate/vip_ranks";
export * from "./tables/vip-affiliate/vip_reward_logs";

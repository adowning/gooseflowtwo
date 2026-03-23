import * as tables from "./schema.tables";

export const schema = Object.values(tables).reduce((acc, tableModule) => {
  return { ...acc, ...tableModule };
}, {});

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
export * from "./tables/gameplay/spin_logs";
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

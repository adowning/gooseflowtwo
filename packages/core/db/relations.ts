import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

/**
 * Consolidated relations for Drizzle ORM v2 (RQBv2)
 *
 * This replaces the old per-table relations() calls with a single defineRelations()
 * that provides better type inference and a cleaner API.
 *
 * Key changes from v1:
 * - Single consolidated object instead of per-table exports
 * - `fields` → `from`, `references` → `to`
 * - `relationName` → `alias`
 * - Access tables via `r.tableName` instead of importing
 */
export const relations = defineRelations(schema, (r) => ({
  // ============================================================================
  // USERS
  // ============================================================================
  users: {
    // Financial relations
    betLogs: r.many.betLogs(),
    depositLogs: r.many.depositLogs(),
    withdrawals: r.many.withdrawalLogs(),
    providerResponses: r.many.providerResponses(),

    // Wallet & operator (active references)
    activeWallet: r.one.wallets({
      from: r.users.activeWalletId,
      to: r.wallets.id,
      alias: "activeWallet",
    }),
    activeOperator: r.one.operators({
      from: r.users.activeOperatorId,
      to: r.operators.id,
      alias: "activeOperator",
    }),

    // Game session
    activeGameSession: r.one.gameSessions({
      from: r.users.activeGameSessionId,
      to: r.gameSessions.id,
      alias: "activeGameSession",
    }),

    // VIP & Affiliate
    vipRewards: r.many.vipRewardLogs(),
    affiliateWithdrawals: r.many.affiliateWithdrawals(),
    agentProfile: r.one.agentProfiles({
      from: r.users.id,
      to: r.agentProfiles.userId,
      alias: "agentProfile",
    }),
    agentTreeEntries: r.many.agentTree(),

    // Daily login bonus
    dailyLoginStreaks: r.many.dailyLoginStreaks(),
    dailyLoginRewards: r.many.dailyLoginRewards(),
    agentProfiles: r.many.agentProfiles(),
  },

  // ============================================================================
  // OPERATORS
  // ============================================================================
  operators: {
    users: r.many.users({
      from: r.operators.id,
      to: r.users.activeOperatorId,
    }),
    wallets: r.many.wallets({
      from: r.operators.id,
      to: r.wallets.operatorId,
    }),
    betLogs: r.many.betLogs(),
    depositLogs: r.many.depositLogs(),
    providerResponses: r.many.providerResponses(),
    operatorDailyStats: r.many.operatorDailyStats(),
    products: r.many.products(),
    vipRanks: r.many.vipRanks(),

    dailyBonusConfigs: r.many.operatorDailyBonusConfigs(),
  },

  // ============================================================================
  // OPERATOR DAILY STATS
  // ============================================================================
  operatorDailyStats: {
    operator: r.one.operators({
      from: r.operatorDailyStats.operatorId,
      to: r.operators.id,
    }),
  },

  // ============================================================================
  // PRODUCTS
  // ============================================================================
  products: {
    operator: r.one.operators({
      from: r.products.operatorId,
      to: r.operators.id,
    }),
  },

  // ============================================================================
  // WALLETS
  // ============================================================================
  wallets: {
    deposits: r.many.depositLogs(),
    withdrawals: r.many.withdrawalLogs(),
    betLogs: r.many.betLogs(),
    gameSessions: r.many.gameSessions(),

    user: r.one.users({
      from: r.wallets.userId,
      to: r.users.id,
    }),
    operator: r.one.operators({
      from: r.wallets.operatorId,
      to: r.operators.id,
    }),
  },

  // ============================================================================
  // BET LOGS
  // ============================================================================
  betLogs: {
    user: r.one.users({
      from: r.betLogs.userId,
      to: r.users.id,
    }),
    operator: r.one.operators({
      from: r.betLogs.operatorId,
      to: r.operators.id,
    }),
    wallet: r.one.wallets({
      from: r.betLogs.walletId,
      to: r.wallets.id,
    }),
  },

  // ============================================================================
  // DEPOSIT LOGS
  // ============================================================================
  depositLogs: {
    user: r.one.users({
      from: r.depositLogs.userId,
      to: r.users.id,
    }),
    operator: r.one.operators({
      from: r.depositLogs.operatorId,
      to: r.operators.id,
    }),
    wallet: r.one.wallets({
      from: r.depositLogs.walletId,
      to: r.wallets.id,
    }),
  },

  // ============================================================================
  // WITHDRAWAL LOGS
  // ============================================================================
  withdrawalLogs: {
    user: r.one.users({
      from: r.withdrawalLogs.userId,
      to: r.users.id,
    }),
    operator: r.one.operators({
      from: r.withdrawalLogs.operatorId,
      to: r.operators.id,
    }),
    wallet: r.one.wallets({
      from: r.withdrawalLogs.walletId,
      to: r.wallets.id,
    }),
  },

  // ============================================================================
  // GAMES
  // ============================================================================
  games: {
    gameSessions: r.many.gameSessions(),
    providerResponses: r.many.providerResponses(),
    arcadeTournaments: r.many.arcadeTournaments(),
    arcadePlayers: r.many.arcadePlayers(),
    arcadeJackpots: r.many.arcadeJackpots(),
    arcadeSessions: r.many.arcadeSessions(),
  },

  // ============================================================================
  // GAME SESSIONS
  // ============================================================================
  gameSessions: {
    user: r.one.users({
      from: r.gameSessions.userId,
      to: r.users.id,
    }),
    game: r.one.games({
      from: r.gameSessions.gameId,
      to: r.games.id,
    }),
    wallet: r.one.wallets({
      from: r.gameSessions.walletId,
      to: r.wallets.id,
    }),
    operator: r.one.operators({
      from: r.gameSessions.operatorId,
      to: r.operators.id,
    }),
  },

  // ============================================================================
  // PROVIDER RESPONSES
  // ============================================================================
  providerResponses: {
    game: r.one.games({
      from: r.providerResponses.gameId,
      to: r.games.id,
    }),
    user: r.one.users({
      from: r.providerResponses.userId,
      to: r.users.id,
    }),
    operator: r.one.operators({
      from: r.providerResponses.operatorId,
      to: r.operators.id,
    }),
  },

  // ============================================================================
  // VIP RANKS
  // ============================================================================
  vipRanks: {
    operator: r.one.operators({
      from: r.vipRanks.operatorId,
      to: r.operators.id,
    }),
  },

  // ============================================================================
  // BLACKJACK GAMES
  // ============================================================================
  blackjackGames: {
    bets: r.many.blackjackBets(),
  },

  // ============================================================================
  // BLACKJACK BETS
  // ============================================================================
  blackjackBets: {
    game: r.one.blackjackGames({
      from: r.blackjackBets.gameId,
      to: r.blackjackGames.id,
    }),
    user: r.one.users({
      from: r.blackjackBets.userId,
      to: r.users.id,
    }),
  },

  // ============================================================================
  // VIP REWARD LOGS
  // ============================================================================
  vipRewardLogs: {
    user: r.one.users({
      from: r.vipRewardLogs.userId,
      to: r.users.id,
    }),
  },

  // ============================================================================
  // AFFILIATE WITHDRAWALS
  // ============================================================================
  affiliateWithdrawals: {
    user: r.one.users({
      from: r.affiliateWithdrawals.agentId,
      to: r.users.id,
    }),
    agent: r.one.users({
      from: r.affiliateWithdrawals.agentId,
      to: r.users.id,
      alias: "agent",
    }),
    processedByUser: r.one.users({
      from: r.affiliateWithdrawals.processedBy,
      to: r.users.id,
      alias: "processedByUser",
    }),
  },

  // ============================================================================
  // AGENT TREE
  // ============================================================================
  agentTree: {
    user: r.one.users({
      from: r.agentTree.descendantId,
      to: r.users.id,
    }),
    ancestor: r.one.users({
      from: r.agentTree.ancestorId,
      to: r.users.id,
      alias: "ancestor",
    }),
    descendant: r.one.users({
      from: r.agentTree.descendantId,
      to: r.users.id,
      alias: "descendant",
    }),
  },

  // ============================================================================
  // AGENT PROFILES
  // ============================================================================
  agentProfiles: {
    user: r.one.users({
      from: r.agentProfiles.userId,
      to: r.users.id,
    }),
    parentAgent: r.one.users({
      from: r.agentProfiles.parentAgentId,
      to: r.users.id,
      alias: "parentAgent",
    }),
  },

  // ============================================================================
  // DAILY LOGIN BONUS
  // ============================================================================
  operatorDailyBonusConfigs: {
    operator: r.one.operators({
      from: r.operatorDailyBonusConfigs.operatorId,
      to: r.operators.id,
    }),
  },

  dailyLoginStreaks: {
    user: r.one.users({
      from: r.dailyLoginStreaks.userId,
      to: r.users.id,
    }),
    rewards: r.many.dailyLoginRewards(),
  },

  dailyLoginRewards: {
    user: r.one.users({
      from: r.dailyLoginRewards.userId,
      to: r.users.id,
    }),
    streak: r.one.dailyLoginStreaks({
      from: r.dailyLoginRewards.streakId,
      to: r.dailyLoginStreaks.id,
    }),
  },

  // ============================================================================
  // ARCADE
  // ============================================================================
  arcadeTournaments: {
    game: r.one.games({
      from: r.arcadeTournaments.gameId,
      to: r.games.id,
    }),
    sessions: r.many.arcadeSessions(),
  },

  arcadePlayers: {
    game: r.one.games({
      from: r.arcadePlayers.gameId,
      to: r.games.id,
    }),
  },

  arcadeJackpots: {
    game: r.one.games({
      from: r.arcadeJackpots.gameId,
      to: r.games.id,
    }),
  },

  arcadeSessions: {
    game: r.one.games({
      from: r.arcadeSessions.gameId,
      to: r.games.id,
    }),
    tournament: r.one.arcadeTournaments({
      from: r.arcadeSessions.tournamentId,
      to: r.arcadeTournaments.id,
    }),
  },
}));

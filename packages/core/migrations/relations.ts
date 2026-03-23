import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  accounts: {
    user: r.one.users({
      from: r.accounts.userId,
      to: r.users.id,
    }),
  },
  users: {
    accounts: r.many.accounts(),
    apiKeys: r.many.apiKeys(),
    blackjackGames: r.many.blackjackGames(),
    chatChannels: r.many.chatChannels(),
    chatMotds: r.many.chatMotd(),
    dailyLoginStreaksViaDailyLoginRewards: r.many.dailyLoginStreaks({
      alias: "dailyLoginStreaks_id_users_id_via_dailyLoginRewards",
    }),
    dailyLoginStreaksUserId: r.many.dailyLoginStreaks({
      alias: "dailyLoginStreaks_userId_users_id",
    }),
    gameSessions: r.many.gameSessions(),
    sessions: r.many.sessions(),
    vipRewardLogs: r.many.vipRewardLogs(),
    withdrawalLogsProcessedBy: r.many.withdrawalLogs({
      alias: "withdrawalLogs_processedBy_users_id",
    }),
    withdrawalLogsUserId: r.many.withdrawalLogs({
      alias: "withdrawalLogs_userId_users_id",
    }),
  },
  apiKeys: {
    user: r.one.users({
      from: r.apiKeys.userId,
      to: r.users.id,
    }),
  },
  arcadeJackpots: {
    game: r.one.games({
      from: r.arcadeJackpots.gameId,
      to: r.games.id,
    }),
  },
  games: {
    arcadeJackpots: r.many.arcadeJackpots(),
    arcadePlayers: r.many.arcadePlayers(),
    arcadeTournamentsViaArcadeSessions: r.many.arcadeTournaments({
      from: r.games.id.through(r.arcadeSessions.gameId),
      to: r.arcadeTournaments.id.through(r.arcadeSessions.tournamentId),
      alias: "games_id_arcadeTournaments_id_via_arcadeSessions",
    }),
    arcadeTournamentsGameId: r.many.arcadeTournaments({
      alias: "arcadeTournaments_gameId_games_id",
    }),
    gameSessions: r.many.gameSessions(),
  },
  arcadePlayers: {
    game: r.one.games({
      from: r.arcadePlayers.gameId,
      to: r.games.id,
    }),
  },
  arcadeTournaments: {
    games: r.many.games({
      alias: "games_id_arcadeTournaments_id_via_arcadeSessions",
    }),
    game: r.one.games({
      from: r.arcadeTournaments.gameId,
      to: r.games.id,
      alias: "arcadeTournaments_gameId_games_id",
    }),
  },
  blackjackGames: {
    users: r.many.users({
      from: r.blackjackGames.id.through(r.blackjackBets.gameId),
      to: r.users.id.through(r.blackjackBets.userId),
    }),
  },
  chatChannels: {
    users: r.many.users({
      from: r.chatChannels.id.through(r.chatMessages.channelId),
      to: r.users.id.through(r.chatMessages.senderId),
    }),
  },
  chatMotd: {
    user: r.one.users({
      from: r.chatMotd.updatedBy,
      to: r.users.id,
    }),
  },
  dailyLoginStreaks: {
    users: r.many.users({
      from: r.dailyLoginStreaks.id.through(r.dailyLoginRewards.streakId),
      to: r.users.id.through(r.dailyLoginRewards.userId),
      alias: "dailyLoginStreaks_id_users_id_via_dailyLoginRewards",
    }),
    user: r.one.users({
      from: r.dailyLoginStreaks.userId,
      to: r.users.id,
      alias: "dailyLoginStreaks_userId_users_id",
    }),
  },
  gameSessions: {
    game: r.one.games({
      from: r.gameSessions.gameId,
      to: r.games.id,
    }),
    operator: r.one.operators({
      from: r.gameSessions.operatorId,
      to: r.operators.id,
    }),
    user: r.one.users({
      from: r.gameSessions.userId,
      to: r.users.id,
    }),
    wallet: r.one.wallets({
      from: r.gameSessions.walletId,
      to: r.wallets.id,
    }),
  },
  operators: {
    gameSessions: r.many.gameSessions(),
    operatorDailyBonusConfigs: r.many.operatorDailyBonusConfigs(),
    operatorDailyStats: r.many.operatorDailyStats(),
    products: r.many.products(),
    wallets: r.many.wallets({
      from: r.operators.id.through(r.users.activeOperatorId),
      to: r.wallets.id.through(r.users.activeWalletId),
    }),
    withdrawalLogs: r.many.withdrawalLogs(),
  },
  wallets: {
    gameSessions: r.many.gameSessions(),
    operators: r.many.operators(),
    withdrawalLogs: r.many.withdrawalLogs(),
  },
  operatorDailyBonusConfigs: {
    operator: r.one.operators({
      from: r.operatorDailyBonusConfigs.operatorId,
      to: r.operators.id,
    }),
  },
  operatorDailyStats: {
    operator: r.one.operators({
      from: r.operatorDailyStats.operatorId,
      to: r.operators.id,
    }),
  },
  products: {
    operator: r.one.operators({
      from: r.products.operatorId,
      to: r.operators.id,
    }),
  },
  sessions: {
    user: r.one.users({
      from: r.sessions.userId,
      to: r.users.id,
    }),
  },
  vipRewardLogs: {
    user: r.one.users({
      from: r.vipRewardLogs.userId,
      to: r.users.id,
    }),
  },
  withdrawalLogs: {
    operator: r.one.operators({
      from: r.withdrawalLogs.operatorId,
      to: r.operators.id,
    }),
    userProcessedBy: r.one.users({
      from: r.withdrawalLogs.processedBy,
      to: r.users.id,
      alias: "withdrawalLogs_processedBy_users_id",
    }),
    userUserId: r.one.users({
      from: r.withdrawalLogs.userId,
      to: r.users.id,
      alias: "withdrawalLogs_userId_users_id",
    }),
    wallet: r.one.wallets({
      from: r.withdrawalLogs.walletId,
      to: r.wallets.id,
    }),
  },
}));

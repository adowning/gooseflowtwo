import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const accounts = pgTable("accounts", {
  id: text().primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text(),
  password: text(),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
  operatorId: text("operator_id"),
});

export const affiliateWithdrawals = pgTable("affiliate_withdrawals", {
  id: text().primaryKey(),
  agentId: text("agent_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  amountCents: integer("amount_cents").notNull(),
  method: text().notNull(),
  destination: text().notNull(),
  status: text().default("pending").notNull(),
  adminNote: text("admin_note"),
  processedBy: text("processed_by").references(() => users.id),
  processedAt: timestamp("processed_at"),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
});

export const agentProfiles = pgTable(
  "agent_profiles",
  {
    id: text().primaryKey(),
    userId: text("user_id").notNull(),
    isSuperAgent: integer("is_super_agent").default(0),
    parentAgentId: text("parent_agent_id"),
    totalCustomers: integer("total_customers").default(0).notNull(),
    netCustomers: integer("net_customers").default(0).notNull(),
    netDeposited: integer("net_deposited").default(0).notNull(),
    totalCommission: integer("total_commission").default(0).notNull(),
    createdAt: timestamp("created_at")
      .default(sql`now()`)
      .notNull(),
    updatedAt: timestamp("updated_at")
      .default(sql`now()`)
      .notNull(),
  },
  (table) => [unique("agent_profiles_user_id_key").on(table.userId)],
);

export const agentTree = pgTable(
  "agent_tree",
  {
    ancestorId: text("ancestor_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    descendantId: text("descendant_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    depth: integer().notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.ancestorId, table.descendantId],
      name: "agent_tree_ancestor_id_descendant_id_pk",
    }),
    index("agent_tree_depth_idx").using("btree", table.depth.asc().nullsLast()),
    index("agent_tree_descendant_id_idx").using("btree", table.descendantId.asc().nullsLast()),
  ],
);

export const apiKeys = pgTable("api_keys", {
  id: text().primaryKey(),
  name: text().notNull(),
  key: text().notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
  metadata: jsonb(),
  enabled: boolean().default(true).notNull(),
  permissions: text(),
  refillInterval: integer("refill_interval"),
  refillAmount: integer("refill_amount"),
  lastRefillAt: timestamp("last_refill_at"),
  rateLimitEnabled: boolean("rate_limit_enabled").default(true).notNull(),
  rateLimitTimeWindow: integer("rate_limit_time_window"),
  rateLimitMax: integer("rate_limit_max"),
  requestCount: integer("request_count").default(0).notNull(),
  remaining: integer(),
  lastRequest: timestamp("last_request"),
  start: text(),
  prefix: text(),
});

export const arcadeJackpots = pgTable("arcade_jackpots", {
  id: text().primaryKey(),
  gameId: text("game_id").references(() => games.id),
  name: text().notNull(),
  currentValue: numeric("current_value", {
    mode: "number",
    precision: 12,
    scale: 2,
  }).default(0),
  seedValue: numeric("seed_value", {
    mode: "number",
    precision: 12,
    scale: 2,
  }).default(0),
  contributionRate: numeric("contribution_rate", {
    mode: "number",
    precision: 5,
    scale: 4,
  }).default(0.01),
  lastTriggeredAt: timestamp("last_triggered_at"),
  triggerType: text("trigger_type").default("progressive"),
  psumThreshold: numeric("psum_threshold", {
    mode: "number",
    precision: 12,
    scale: 2,
  }).default(10000),
  bssumThreshold: numeric("bssum_threshold", {
    mode: "number",
    precision: 12,
    scale: 2,
  }).default(5000),
  isActive: boolean("is_active").default(true),
  metadata: jsonb().default({ psum: 0, bssum: 0 }),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
});

export const arcadePlayers = pgTable("arcade_players", {
  id: text().primaryKey(),
  userId: text("user_id").notNull(),
  gameId: text("game_id").references(() => games.id),
  score: integer().default(0),
  level: integer().default(1),
  lastPlayedAt: timestamp("last_played_at").default(sql`now()`),
  highScore: integer("high_score").default(0),
  sessionData: jsonb("session_data").default({}),
  achievements: jsonb().default([]),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
});

export const arcadeSessions = pgTable("arcade_sessions", {
  id: text().primaryKey(),
  userId: text("user_id").notNull(),
  gameId: text("game_id").references(() => games.id),
  sessionData: jsonb("session_data").default({}),
  finalScore: integer("final_score").default(0),
  isTournament: boolean("is_tournament").default(false),
  tournamentId: text("tournament_id").references(() => arcadeTournaments.id),
  jackpotTriggered: boolean("jackpot_triggered").default(false),
  jackpotWon: numeric("jackpot_won", {
    mode: "number",
    precision: 12,
    scale: 2,
  }).default(0),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
});

export const arcadeTournaments = pgTable("arcade_tournaments", {
  id: text().primaryKey(),
  name: text().notNull(),
  gameId: text("game_id").references(() => games.id),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  entryFee: numeric("entry_fee", {
    mode: "number",
    precision: 10,
    scale: 2,
  }).default(0),
  prizePool: numeric("prize_pool", {
    mode: "number",
    precision: 10,
    scale: 2,
  }).default(0),
  status: text().default("pending"),
  rules: jsonb().default({}),
  metadata: jsonb().default({}),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
});

export const betLogs = pgTable("bet_logs", {
  id: text().primaryKey(),
  userId: text("user_id").notNull(),
  gameSessionId: text("game_session_id").notNull(),
  gameId: text("game_id").notNull(),
  affiliateId: text("affiliate_id"),
  gameName: text("game_name").notNull(),
  betLogType: text("bet_log_type"),
  status: text(),
  creditsBet: integer("credits_bet").notNull(),
  creditsWon: integer("credits_won").notNull(),
  netCreditDelta: integer("net_credit_delta").notNull(),
  jackpotContribution: integer("jackpot_contribution").default(0).notNull(),
  vipPointsAdded: integer("vip_points_added").default(0).notNull(),
  processingTimeMs: integer("processing_time_ms"),
  spinTime: timestamp("spin_time", { withTimezone: true }),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  gameData: jsonb("game_data"),
  walletId: text("wallet_id").notNull(),
  operatorId: text("operator_id").notNull(),
});

export const blackjackBets = pgTable("blackjack_bets", {
  id: text().primaryKey(),
  amount: jsonb().notNull(),
  payout: numeric({ mode: "number", precision: 16, scale: 2 }).default(0).notNull(),
  multiplier: numeric({ mode: "number", precision: 16, scale: 2 }).default(1).notNull(),
  cards: jsonb(),
  cardsLeft: jsonb("cards_left"),
  cardsRight: jsonb("cards_right"),
  actions: jsonb(),
  seat: integer(),
  gameId: text("game_id").references(() => blackjackGames.id),
  userId: text("user_id").references(() => users.id),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
});

export const blackjackGames = pgTable("blackjack_games", {
  id: text().primaryKey(),
  table: integer().notNull(),
  type: text().notNull(),
  state: text().notNull(),
  deck: jsonb(),
  dealerCards: jsonb("dealer_cards"),
  fair: jsonb(),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
});

export const blackjackMessage = pgTable("blackjack_message", {
  id: text().primaryKey(),
  event: text(),
  requestId: text("request_id"),
  payload: jsonb(),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
});

export const chatBans = pgTable(
  "chat_bans",
  {
    id: text().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    bannedBy: text("banned_by")
      .notNull()
      .references(() => users.id),
    reason: text(),
    expiresAt: timestamp("expires_at"),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at")
      .default(sql`now()`)
      .notNull(),
  },
  (table) => [
    index("chat_bans_banned_by_idx").using("btree", table.bannedBy.asc().nullsLast()),
    index("chat_bans_expires_at_idx").using("btree", table.expiresAt.asc().nullsLast()),
    index("chat_bans_user_id_idx").using("btree", table.userId.asc().nullsLast()),
  ],
);

export const chatBlocks = pgTable(
  "chat_blocks",
  {
    id: text().primaryKey(),
    blockerId: text("blocker_id")
      .notNull()
      .references(() => users.id),
    blockedId: text("blocked_id")
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at")
      .default(sql`now()`)
      .notNull(),
  },
  (table) => [
    index("chat_blocks_blocked_id_idx").using("btree", table.blockedId.asc().nullsLast()),
    index("chat_blocks_blocker_id_idx").using("btree", table.blockerId.asc().nullsLast()),
  ],
);

export const chatChannels = pgTable("chat_channels", {
  id: text().primaryKey(),
  name: text().notNull(),
  description: text(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
});

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: text().primaryKey(),
    channelId: text("channel_id").references(() => chatChannels.id),
    channelType: text("channel_type").notNull(),
    dmKey: text("dm_key"),
    senderId: text("sender_id")
      .notNull()
      .references(() => users.id),
    content: text().notNull(),
    isDeleted: boolean("is_deleted").default(false).notNull(),
    createdAt: timestamp("created_at")
      .default(sql`now()`)
      .notNull(),
  },
  (table) => [
    index("chat_messages_channel_id_idx").using("btree", table.channelId.asc().nullsLast()),
    index("chat_messages_created_at_idx").using("btree", table.createdAt.asc().nullsLast()),
    index("chat_messages_dm_key_idx").using("btree", table.dmKey.asc().nullsLast()),
    index("chat_messages_sender_id_idx").using("btree", table.senderId.asc().nullsLast()),
  ],
);

export const chatMotd = pgTable("chat_motd", {
  id: text().primaryKey(),
  content: text().notNull(),
  updatedBy: text("updated_by").references(() => users.id),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
});

export const dailyLoginRewards = pgTable("daily_login_rewards", {
  id: text().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  streakId: text("streak_id").references(() => dailyLoginStreaks.id, {
    onDelete: "cascade",
  }),
  dayNumber: integer("day_number").notNull(),
  rewardType: text("reward_type").notNull(),
  rewardAmount: integer("reward_amount").notNull(),
  claimed: boolean().default(false).notNull(),
  claimedAt: timestamp("claimed_at"),
  expiresAt: timestamp("expires_at"),
  metadata: jsonb(),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
});

export const dailyLoginStreaks = pgTable("daily_login_streaks", {
  id: text().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  operatorId: text("operator_id").notNull(),
  currentDay: integer("current_day").default(1).notNull(),
  lastLoginAt: timestamp("last_login_at")
    .default(sql`now()`)
    .notNull(),
  streakStartAt: timestamp("streak_start_at")
    .default(sql`now()`)
    .notNull(),
  canClaimToday: boolean("can_claim_today").default(true).notNull(),
  totalClaims: integer("total_claims").default(0).notNull(),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
});

export const depositLogs = pgTable(
  "deposit_logs",
  {
    id: text().primaryKey(),
    userId: text("user_id").notNull(),
    operatorId: text("operator_id").notNull(),
    amountPaidInCents: integer("amount_paid_in_cents").notNull(),
    totalAmountReceivedInCents: integer("total_amount_received_in_cents").default(0).notNull(),
    bonusAmountReceivedInCents: integer("bonus_amount_received_in_cents").default(0).notNull(),
    realAmountReceivedInCents: integer("real_amount_received_in_cents").default(0).notNull(),
    method: text().notNull(),
    status: text().default("pending").notNull(),
    totalAmountBefore: integer("total_amount_before").notNull(),
    totalAmountAfter: integer("total_amount_after").notNull(),
    depositWageringRequiredBefore: integer("deposit_wagering_required_before"),
    depositWageringRequiredAfter: integer("deposit_wagering_required_after"),
    createdAt: timestamp("created_at")
      .default(sql`now()`)
      .notNull(),
    updatedAt: timestamp("updated_at")
      .default(sql`now()`)
      .notNull(),
    completedAt: timestamp("completed_at")
      .default(sql`now()`)
      .notNull(),
    cashtag: text(),
    product: jsonb(),
    walletId: text("wallet_id").notNull(),
    luckyReelsClaimId: text("lucky_reels_claim_id"),
    luckyReelsCountedAt: timestamp("lucky_reels_counted_at"),
  },
  (table) => [
    index("deposit_logs_user_status_claim_idx").using(
      "btree",
      table.userId.asc().nullsLast(),
      table.status.asc().nullsLast(),
      table.luckyReelsClaimId.asc().nullsLast(),
    ),
  ],
);

export const gameSessions = pgTable("game_sessions", {
  id: text().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  gameId: text("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "restrict" }),
  developer: text().notNull(),
  walletId: text("wallet_id")
    .notNull()
    .references(() => wallets.id, { onDelete: "restrict" }),
  operatorId: text("operator_id")
    .notNull()
    .references(() => operators.id, { onDelete: "restrict" }),
  gameName: text("game_name").notNull(),
  isBot: boolean("is_bot").default(false).notNull(),
  status: text().default("active").notNull(),
  totalWagered: integer("total_wagered").default(0).notNull(),
  totalWon: integer("total_won").default(0).notNull(),
  totalBets: integer("total_bets").default(0).notNull(),
  gameSessionRtp: integer("game_session_rtp").default(0).notNull(),
  playerStartingBalance: integer("player_starting_balance"),
  playerEndingBalance: integer("player_ending_balance"),
  duration: integer().default(0).notNull(),
  sessionData: jsonb("session_data"),
  metadata: jsonb().default({ gameData: {}, jackpots: {} }),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
  authSessionId: text("auth_session_id"),
});

export const games = pgTable("games", {
  id: text().primaryKey(),
  version: text(),
  isActive: boolean("is_active").default(true).notNull(),
  name: text().notNull(),
  title: text().notNull(),
  category: text().default("slots").notNull(),
  url: text(),
  volatility: integer().default(1).notNull(),
  developer: text().notNull(),
  totalBetAmount: integer("total_bet_amount").default(0).notNull(),
  totalWonAmount: integer("total_won_amount").default(0).notNull(),
  totalBets: integer("total_bets").default(0).notNull(),
  totalWins: integer("total_wins").default(0).notNull(),
  hitPercentage: integer("hit_percentage").default(0).notNull(),
  totalSecondsPlayed: integer("total_seconds_played").default(0).notNull(),
  reelStrips: jsonb("reel_strips").default({ base: {} }),
  distinctPlayers: text("distinct_players").array().default([]),
  startedAt: timestamp("started_at").default(sql`now()`),
  minBet: integer("min_bet").default(100),
  maxBet: integer("max_bet").default(100000),
  isFeatured: boolean("is_featured").default(false),
  goldsvetData: jsonb("goldsvet_data"),
  relaxData: jsonb("relax_data"),
  hacksawData: jsonb("hacksaw_data"),
  paytable: jsonb(),
  linesPercentConfig: jsonb("lines_percent_config"),
  createdAt: timestamp("created_at").default(sql`now()`),
  updatedAt: timestamp("updated_at").default(sql`now()`),
  jackpotGroupType: text("jackpot_group_type").default("none").notNull(),
  isPortrait: boolean("is_portrait").default(true).notNull(),
  orientation: text(),
  thumbnailUrl: text("thumbnail_url"),
  currentRtp: integer("current_rtp"),
  targetRtp: integer("target_rtp"),
  gameStatus: text("game_status"),
});

export const luckyReelsClaims = pgTable(
  "lucky_reels_claims",
  {
    id: text().primaryKey(),
    userId: text("user_id").notNull(),
    walletId: text("wallet_id").notNull(),
    eligibleDepositIds: text("eligible_deposit_ids").array().notNull(),
    selectedDepositId: text("selected_deposit_id"),
    percentageApplied: integer("percentage_applied"),
    amountWonInCents: integer("amount_won_in_cents"),
    status: text().default("eligible").notNull(),
    createdAt: timestamp("created_at")
      .default(sql`now()`)
      .notNull(),
    completedAt: timestamp("completed_at"),
  },
  (table) => [
    index("lr_claims_selected_deposit_idx").using(
      "btree",
      table.selectedDepositId.asc().nullsLast(),
    ),
    index("lr_claims_user_status_idx").using(
      "btree",
      table.userId.asc().nullsLast(),
      table.status.asc().nullsLast(),
    ),
  ],
);

export const operatorDailyBonusConfigs = pgTable("operator_daily_bonus_configs", {
  id: text().primaryKey(),
  operatorId: text("operator_id")
    .notNull()
    .references(() => operators.id, { onDelete: "cascade" }),
  isEnabled: boolean("is_enabled").default(true).notNull(),
  day1Config: jsonb("day1_config").notNull(),
  day2Config: jsonb("day2_config").notNull(),
  day3Config: jsonb("day3_config").notNull(),
  day4Config: jsonb("day4_config").notNull(),
  day5Config: jsonb("day5_config").notNull(),
  lastValidatedAt: timestamp("last_validated_at"),
  validationErrors: jsonb("validation_errors"),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
});

export const operatorDailyStats = pgTable(
  "operator_daily_stats",
  {
    operatorId: text("operator_id")
      .notNull()
      .references(() => operators.id, { onDelete: "restrict" }),
    date: timestamp()
      .default(sql`now()`)
      .notNull(),
    totalTurnoverCredits: integer("total_turnover_credits").default(0).notNull(),
    totalPayoutCredits: integer("total_payout_credits").default(0).notNull(),
    ggrGrossCredits: integer("ggr_gross_credits").default(0).notNull(),
    ggrRealCredits: integer("ggr_real_credits").default(0).notNull(),
    ggrBonusCredits: integer("ggr_bonus_credits").default(0).notNull(),
    beginningBankBalance: integer("beginning_bank_balance").default(0).notNull(),
    endingBankBalance: integer("ending_bank_balance").default(0).notNull(),
    totalFiatCashInCents: integer("total_fiat_cash_in_cents").default(0).notNull(),
    totalBets: integer("total_bets").default(0).notNull(),
    createdAt: timestamp("created_at")
      .default(sql`now()`)
      .notNull(),
    updatedAt: timestamp("updated_at")
      .default(sql`now()`)
      .notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.operatorId, table.date],
      name: "operator_daily_stats_operator_id_date_pk",
    }),
  ],
);

export const operators = pgTable("operators", {
  id: text().primaryKey(),
  name: text().notNull(),
  slug: text().notNull(),
  ggrSharePercent: numeric("ggr_share_percent", {
    mode: "number",
    precision: 5,
    scale: 2,
  })
    .default(15)
    .notNull(),
  loyaltyContributionPercent: numeric("loyalty_contribution_percent", {
    mode: "number",
    precision: 5,
    scale: 2,
  })
    .default(5)
    .notNull(),
  weeklyTurnoverCredits: integer("weekly_turnover_credits").default(0).notNull(),
  weeklyPayoutCredits: integer("weekly_payout_credits").default(0).notNull(),
  weeklyNetGgrCredits: integer("weekly_net_ggr_credits").default(0).notNull(),
  weeklyGgrBonusCredits: integer("weekly_ggr_bonus_credits").default(0).notNull(),
  weeklyGgrRealCredits: integer("weekly_ggr_real_credits").default(0).notNull(),
  totalLoyaltyContributionCents: integer("total_loyalty_contribution_cents").default(0).notNull(),
  currentBankCreditBalance: integer("current_bank_credit_balance").default(0).notNull(),
  totalCreditsIssuedFromBank: integer("total_credits_issued_from_bank").default(0).notNull(),
  lifetimeGrossCashInCents: integer("lifetime_gross_cash_in_cents").default(0).notNull(),
  totalDiscountsGrantedCents: integer("total_discounts_granted_cents").default(0).notNull(),
  currentPlayerLiabilityCredits: integer("current_player_liability_credits").default(0).notNull(),
  emergencyStop: boolean("emergency_stop").default(false).notNull(),
  priceLevel: integer("price_level").default(0).notNull(),
  prestige: integer().default(0).notNull(),
  balance: numeric({ mode: "number" }).default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  city: text(),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
  wagerMultiplier: integer("wager_multiplier").default(10).notNull(),
});

export const products = pgTable("products", {
  id: text().primaryKey(),
  title: text().notNull(),
  priceInCents: integer("price_in_cents").notNull(),
  amountToReceiveInCredits: integer("amount_to_receive_in_credits").notNull(),
  bonusTotalInCredits: integer("bonus_total_in_credits").default(0).notNull(),
  totalDiscountInCents: integer("total_discount_in_cents").default(0).notNull(),
  bonusSpins: integer("bonus_spins").default(0).notNull(),
  bestValue: boolean("best_value").default(false).notNull(),
  url: text(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
  operatorId: text("operator_id")
    .notNull()
    .references(() => operators.id),
  isFeatured: boolean("is_featured").default(false).notNull(),
  image: text(),
  targeting: text().default("all").notNull(),
  minDeposits: integer("min_deposits").default(0).notNull(),
  availability: text().default("both").notNull(),
  themeColor: text("theme_color").default("purple").notNull(),
});

export const providerResponses = pgTable("provider_responses", {
  id: uuid().defaultRandom().primaryKey(),
  provider: varchar({ length: 50 }).notNull(),
  gameId: varchar("game_id", { length: 100 }).notNull(),
  gameName: varchar("game_name", { length: 100 }).notNull(),
  action: varchar({ length: 50 }).notNull(),
  betAmount: numeric("bet_amount", { precision: 20, scale: 4 }).notNull(),
  winAmount: numeric("win_amount", { precision: 20, scale: 4 }).notNull(),
  multiplier: numeric({ precision: 10, scale: 4 }).notNull(),
  responseData: jsonb("response_data").notNull(),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  requestData: jsonb("request_data"),
  userId: text("user_id"),
  operatorId: text("operator_id"),
});

export const providerSessions = pgTable("provider_sessions", {
  id: text().primaryKey(),
  userId: text("user_id").notNull(),
  gameId: text("game_id").notNull(),
  gameSessionId: text("game_session_id").notNull(),
  provider: text().notNull(),
  data: jsonb().notNull(),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
});

export const sessions = pgTable("sessions", {
  id: text().primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text().notNull(),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  operatorId: text("operator_id"),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
});

export const users = pgTable(
  "users",
  {
    id: text().primaryKey(),
    createdAt: timestamp("created_at")
      .default(sql`now()`)
      .notNull(),
    updatedAt: timestamp("updated_at")
      .default(sql`now()`)
      .notNull(),
    type: text().default("player").notNull(),
    gender: text().default("unknown").notNull(),
    name: text(),
    surname: text().default("").notNull(),
    caption: text().default("").notNull(),
    username: text().notNull(),
    displayUsername: text("display_username").notNull(),
    phoneVerified: boolean("phone_verified").default(false).notNull(),
    avatar: text(),
    category: text(),
    activeWalletId: text("active_wallet_id")
      .notNull()
      .references(() => wallets.id),
    lastActivity: timestamp("last_activity"),
    age: integer().default(18).notNull(),
    location: text().default("Earth, MiddleNowhere").notNull(),
    xp: integer().default(0).notNull(),
    vipLevel: integer("vip_level").default(0).notNull(),
    activeOperatorId: text("active_operator_id")
      .notNull()
      .references(() => operators.id),
    status: text().default("OFFLINE").notNull(),
    activeGameSessionId: text("active_game_session_id"),
    isBot: boolean("is_bot").default(false),
    isAgent: boolean("is_agent").default(false),
    isSuperAgent: boolean("is_super_agent").default(false),
    parentAgentId: text("parent_agent_id"),
    totalCustomers: integer("total_customers").default(0),
    netCustomers: integer("net_customers").default(0),
    netDeposited: integer("net_deposited").default(0),
    totalCommission: integer("total_commission").default(0),
    roles: text().array().default(["player"]).notNull(),
    phone: text(),
    avatarUrl: text("avatar_url"),
    focusedTaskId: text("focused_task_id"),
    prospectivePoints: integer("prospective_points").default(0).notNull(),
    permissions: jsonb().default([]).notNull(),
    notifications: jsonb().default([]).notNull(),
    referralCode: text("referral_code"),
    cashtag: text(),
    email: text().notNull(),
    emailVerified: boolean("email_verified").default(false).notNull(),
    cashtagName: text("cashtag_name"),
  },
  (table) => [unique("users_referral_code_unique").on(table.referralCode)],
);

export const verifications = pgTable("verifications", {
  id: text().primaryKey(),
  identifier: text().notNull(),
  value: text().notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
});

export const vipRanks = pgTable("vip_ranks", {
  id: text().primaryKey(),
  name: text().notNull(),
  icon: text(),
  minXp: integer("min_xp").notNull(),
  maxBet: integer("max_bet").default(100),
  dailyCashbackMax: integer("daily_cashback_max").default(0),
  vipSpinMaxAmount: integer("vip_spin_max_amount").default(0),
  levels: jsonb().notNull(),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
});

export const vipRewardLogs = pgTable("vip_reward_logs", {
  id: text().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  type: text().notNull(),
  amount: integer().notNull(),
  currency: text().default("USD").notNull(),
  claimed: boolean().default(false).notNull(),
  metadata: jsonb(),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
});

export const wallets = pgTable("wallets", {
  id: text().primaryKey(),
  userId: text("user_id"),
  operatorId: text("operator_id").notNull(),
  creditBalance: integer("credit_balance").default(0).notNull(),
  totalCreditsBet: integer("total_credits_bet").default(0).notNull(),
  totalCreditsWon: integer("total_credits_won").default(0).notNull(),
  totalFiatDeposited: integer("total_fiat_deposited").default(0).notNull(),
  totalFiatCashedOut: integer("total_fiat_cashed_out").default(0).notNull(),
  betCount: integer("bet_count").default(0).notNull(),
  status: text().default("active").notNull(),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
  wagerRemainingInCents: integer("wager_remaining_in_cents").default(0).notNull(),
  wagerRequirementInCents: integer("wager_requirement_in_cents").default(0).notNull(),
  totalCreditsFromDeposits: integer("total_credits_from_deposits").default(0).notNull(),
});

export const withdrawalLogs = pgTable("withdrawal_logs", {
  id: text().primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  amountCents: integer("amount_cents").notNull(),
  status: text().default("pending").notNull(),
  method: text(),
  destination: text(),
  adminNote: text("admin_note"),
  processedBy: text("processed_by").references(() => users.id, {
    onDelete: "set null",
  }),
  processedAt: timestamp("processed_at"),
  createdAt: timestamp("created_at")
    .default(sql`now()`)
    .notNull(),
  updatedAt: timestamp("updated_at")
    .default(sql`now()`)
    .notNull(),
  operatorId: text("operator_id")
    .notNull()
    .references(() => operators.id, { onDelete: "restrict" }),
  walletId: text("wallet_id")
    .notNull()
    .references(() => wallets.id, { onDelete: "restrict" }),
});

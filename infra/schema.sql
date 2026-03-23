--
-- PostgreSQL database dump
--

\restrict QiJNCFPrunlp96pBZiDEDEVOIJ9WfVdq0fvIAvUcwpKlqCao5queIB6eyFYqs0r

-- Dumped from database version 17.7 (e429a59)
-- Dumped by pg_dump version 18.1 (Ubuntu 18.1-1.pgdg24.04+2)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: bet_log_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.bet_log_type AS ENUM (
    'SLOTS',
    'BLACKJACK',
    'POKER',
    'BACCARAT',
    'ROULETTE'
);


--
-- Name: bet_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.bet_status AS ENUM (
    'PENDING',
    'COMPLETED',
    'FAILED',
    'VOID'
);


--
-- Name: deposit_method_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.deposit_method_enum AS ENUM (
    'DEPOSIT_CASHAPP',
    'DEPOSIT_INSTORE_CASH',
    'DEPOSIT_INSTORE_CARD'
);


--
-- Name: deposit_status_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.deposit_status_enum AS ENUM (
    'PENDING',
    'COMPLETED',
    'FAILED',
    'CANCELLED',
    'ACTIVE'
);


--
-- Name: game_categories_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.game_categories_enum AS ENUM (
    'SLOTS',
    'FISH',
    'TABLE',
    'LIVE',
    'OTHER'
);


--
-- Name: game_status_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.game_status_enum AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'MAINTENANCE'
);


--
-- Name: game_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.game_type AS ENUM (
    'SLOTS',
    'FISH',
    'TABLE',
    'CRASH'
);


--
-- Name: poker_hand_rank; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.poker_hand_rank AS ENUM (
    'HIGH_CARD',
    'ONE_PAIR',
    'TWO_PAIR',
    'THREE_OF_A_KIND',
    'STRAIGHT',
    'FLUSH',
    'FULL_HOUSE',
    'FOUR_OF_A_KIND',
    'STRAIGHT_FLUSH',
    'ROYAL_FLUSH'
);


--
-- Name: product_type_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.product_type_enum AS ENUM (
    'DEPOSIT_PACKAGE',
    'BONUS_PACKAGE',
    'SUBSCRIPTION'
);


--
-- Name: promotion_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.promotion_type AS ENUM (
    'DEPOSIT_MATCH',
    'FREE_SPINS',
    'CASHBACK',
    'WHEEL'
);


--
-- Name: providers_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.providers_enum AS ENUM (
    'hacksaw',
    'redtiger',
    'nolimit',
    'relaxg'
);


--
-- Name: session_status_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.session_status_enum AS ENUM (
    'ACTIVE',
    'COMPLETED',
    'EXPIRED',
    'ABANDONED',
    'TIMEOUT',
    'SHUTDOWN'
);


--
-- Name: transaction_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.transaction_type AS ENUM (
    'DEPOSIT',
    'WITHDRAWAL',
    'BET',
    'WIN',
    'BONUS_AWARD',
    'LOYALTY_PAYOUT',
    'OPERATOR_FEE',
    'FUND_CONTRIBUTION'
);


--
-- Name: user_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.user_role AS ENUM (
    'PLAYER',
    'OPERATOR_ADMIN',
    'SUPER_ADMIN'
);


--
-- Name: user_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.user_status AS ENUM (
    'ACTIVE',
    'BANNED',
    'PENDING_KYC',
    'SUSPENDED'
);


--
-- Name: wallet_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.wallet_type AS ENUM (
    'CASH',
    'BONUS'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: accounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.accounts (
    id text NOT NULL,
    account_id text NOT NULL,
    provider_id text NOT NULL,
    user_id text NOT NULL,
    refresh_token text,
    id_token text,
    access_token_expires_at timestamp without time zone,
    refresh_token_expires_at timestamp without time zone,
    scope text,
    password text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


--
-- Name: api_keys; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.api_keys (
    id text NOT NULL,
    name text NOT NULL,
    key text NOT NULL,
    user_id text NOT NULL,
    expires_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    metadata jsonb,
    enabled boolean DEFAULT true NOT NULL,
    permissions text,
    refill_interval integer,
    refill_amount integer,
    last_refill_at timestamp without time zone,
    rate_limit_enabled boolean DEFAULT true NOT NULL,
    rate_limit_time_window integer,
    rate_limit_max integer,
    request_count integer DEFAULT 0 NOT NULL,
    remaining integer,
    last_request timestamp without time zone,
    start text,
    prefix text
);


--
-- Name: bet_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bet_logs (
    id text NOT NULL,
    user_id text NOT NULL,
    operator_id text NOT NULL,
    game_session_id text NOT NULL,
    game_id text NOT NULL,
    affiliate_id text,
    game_name text NOT NULL,
    bet_log_type public.bet_log_type DEFAULT 'SLOTS'::public.bet_log_type NOT NULL,
    status public.bet_status DEFAULT 'COMPLETED'::public.bet_status NOT NULL,
    credits_bet integer NOT NULL,
    credits_won integer NOT NULL,
    net_credit_delta integer NOT NULL,
    jackpot_contribution integer DEFAULT 0 NOT NULL,
    vip_points_added integer DEFAULT 0 NOT NULL,
    processing_time_ms integer,
    spin_time timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    game_data jsonb
);


--
-- Name: blackjack_games; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.blackjack_games (
    id character varying NOT NULL,
    "table" integer NOT NULL,
    type text NOT NULL,
    state text NOT NULL,
    deck jsonb,
    dealer_cards jsonb,
    fair jsonb,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: blackjack_message; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.blackjack_message (
    id character varying NOT NULL,
    event text,
    request_id text,
    payload jsonb,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: deposit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.deposit_logs (
    id text NOT NULL,
    user_id text NOT NULL,
    operator_id text DEFAULT 'xsygS7wl82MSXdkyH4N9OOiZzCyhouse'::text NOT NULL,
    amount_paid_in_cents integer NOT NULL,
    total_amount_received_in_cents integer DEFAULT 0 NOT NULL,
    bonus_amount_received_in_cents integer DEFAULT 0 NOT NULL,
    real_amount_received_in_cents integer DEFAULT 0 NOT NULL,
    method public.deposit_method_enum NOT NULL,
    status public.deposit_status_enum DEFAULT 'PENDING'::public.deposit_status_enum NOT NULL,
    total_amount_before integer NOT NULL,
    total_amount_after integer NOT NULL,
    deposit_wagering_required_before integer,
    deposit_wagering_required_after integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp(3) without time zone,
    cashtag text NOT NULL,
    product jsonb
);


--
-- Name: game_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.game_sessions (
    id text NOT NULL,
    user_id text NOT NULL,
    game_id text NOT NULL,
    wallet_id text NOT NULL,
    operator_id text NOT NULL,
    game_name text NOT NULL,
    is_bot boolean DEFAULT false NOT NULL,
    status public.session_status_enum DEFAULT 'ACTIVE'::public.session_status_enum NOT NULL,
    total_wagered integer DEFAULT 0,
    total_won integer DEFAULT 0,
    total_bets integer DEFAULT 0,
    game_session_rtp integer DEFAULT 0,
    player_starting_balance integer,
    player_ending_balance integer,
    duration integer DEFAULT 0,
    session_data jsonb,
    metadata jsonb DEFAULT '{"gameData": {}, "jackpots": {}}'::jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: game_spins; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.game_spins (
    id text NOT NULL,
    game_id text NOT NULL,
    provider public.providers_enum NOT NULL,
    bet_amount numeric(10,2) NOT NULL,
    win_amount numeric(10,2) NOT NULL,
    multiplier integer NOT NULL,
    user_id text,
    response jsonb NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: games; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.games (
    id text NOT NULL,
    version text,
    is_active boolean DEFAULT true NOT NULL,
    name text NOT NULL,
    title text,
    description text,
    category public.game_categories_enum DEFAULT 'SLOTS'::public.game_categories_enum NOT NULL,
    thumbnail_url text,
    developer_meta jsonb,
    url text,
    volatility integer DEFAULT 1 NOT NULL,
    developer text,
    current_rtp integer DEFAULT 0,
    target_rtp integer,
    status public.game_status_enum DEFAULT 'ACTIVE'::public.game_status_enum NOT NULL,
    total_bet_amount integer DEFAULT 0,
    total_won_amount integer DEFAULT 0,
    total_bets integer DEFAULT 0,
    total_wins integer DEFAULT 0,
    hit_percentage integer DEFAULT 0,
    total_seconds_played integer DEFAULT 0,
    reel_strips jsonb DEFAULT '{"base": {}}'::jsonb,
    distinct_players text[] DEFAULT '{}'::text[],
    started_at timestamp without time zone DEFAULT now(),
    min_bet integer DEFAULT 100,
    max_bet integer DEFAULT 100000,
    is_featured boolean DEFAULT false,
    goldsvet_data jsonb,
    relax_data jsonb,
    hacksaw_data jsonb,
    paytable jsonb,
    lines_percent_config jsonb,
    settings jsonb,
    internal boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: operator_daily_stats; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.operator_daily_stats (
    operator_id text NOT NULL,
    date timestamp without time zone NOT NULL,
    total_turnover_credits integer DEFAULT 0 NOT NULL,
    total_payout_credits integer DEFAULT 0 NOT NULL,
    ggr_gross_credits integer DEFAULT 0 NOT NULL,
    ggr_real_credits integer DEFAULT 0 NOT NULL,
    ggr_bonus_credits integer DEFAULT 0 NOT NULL,
    beginning_bank_balance integer DEFAULT 0 NOT NULL,
    ending_bank_balance integer DEFAULT 0 NOT NULL,
    total_fiat_cash_in_cents integer DEFAULT 0 NOT NULL,
    total_bets integer DEFAULT 0 NOT NULL,
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: operators; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.operators (
    id text NOT NULL,
    name text NOT NULL,
    slug character varying(50) NOT NULL,
    ggr_share_percent numeric(5,2) DEFAULT 15.00 NOT NULL,
    loyalty_contribution_percent numeric(5,2) DEFAULT 5.00 NOT NULL,
    weekly_turnover_credits integer DEFAULT 0 NOT NULL,
    weekly_payout_credits integer DEFAULT 0 NOT NULL,
    weekly_net_ggr_credits integer DEFAULT 0 NOT NULL,
    weekly_ggr_bonus_credits integer DEFAULT 0 NOT NULL,
    weekly_ggr_real_credits integer DEFAULT 0 NOT NULL,
    total_loyalty_contribution_cents integer DEFAULT 0 NOT NULL,
    current_bank_credit_balance integer DEFAULT 0 NOT NULL,
    total_credits_issued_from_bank integer DEFAULT 0 NOT NULL,
    lifetime_gross_cash_in_cents integer DEFAULT 0 NOT NULL,
    total_discounts_granted_cents integer DEFAULT 0 NOT NULL,
    current_player_liability_credits integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.products (
    id text NOT NULL,
    title text NOT NULL,
    product_type public.product_type_enum DEFAULT 'DEPOSIT_PACKAGE'::public.product_type_enum NOT NULL,
    price_in_cents integer NOT NULL,
    amount_to_receive_in_credits integer NOT NULL,
    bonus_total_in_credits integer DEFAULT 0 NOT NULL,
    total_discount_in_cents integer DEFAULT 0 NOT NULL,
    bonus_spins integer DEFAULT 0 NOT NULL,
    best_value boolean DEFAULT false NOT NULL,
    url text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: redtiger_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.redtiger_settings (
    id text NOT NULL,
    game_id text NOT NULL,
    game_name text NOT NULL,
    success boolean DEFAULT true,
    raw_data jsonb,
    user_id integer NOT NULL,
    user_token text NOT NULL,
    user_session_id text NOT NULL,
    user_can_gamble boolean DEFAULT false,
    user_country text,
    user_casino text,
    user_currency_code text,
    user_currency_symbol text,
    user_server_time timestamp without time zone,
    user_balance_cash integer,
    user_balance_free_bets integer,
    user_balance_bonus integer,
    user_stakes_default_index integer,
    user_stakes_last_index integer,
    game_cols integer,
    game_rows integer,
    game_pays_type text,
    game_version text,
    game_volatility_index integer,
    game_rtp_default integer,
    game_has_gamble boolean,
    game_has_feature_buy boolean,
    launcher_version text,
    user_bonuses jsonb DEFAULT '[]'::jsonb,
    user_autoplay jsonb,
    game_lines jsonb,
    game_tiles jsonb,
    game_features jsonb,
    game_multiplier_sequence jsonb,
    created_at timestamp without time zone DEFAULT now(),
    response jsonb
);


--
-- Name: redtiger_spins; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.redtiger_spins (
    id text NOT NULL,
    raw_data jsonb,
    game_id character varying NOT NULL,
    game_name character varying NOT NULL,
    success boolean DEFAULT true,
    user_id integer NOT NULL,
    session_id character varying,
    can_gamble boolean,
    token character varying,
    session_net_position numeric,
    server_time timestamp without time zone,
    balance_cash_at_start numeric,
    balance_cash_after_bet numeric,
    balance_cash_at_end numeric,
    balance_free_bets_at_start numeric,
    balance_free_bets_after_bet numeric,
    balance_free_bets_at_end numeric,
    balance_bonus_at_start numeric,
    balance_bonus_after_bet numeric,
    balance_bonus_at_end numeric,
    limits_bet_threshold_time integer,
    bonuses jsonb DEFAULT '[]'::jsonb,
    tournaments jsonb DEFAULT '[]'::jsonb,
    vouchers jsonb DEFAULT '[]'::jsonb,
    messages jsonb DEFAULT '[]'::jsonb,
    stake numeric,
    multiplier integer,
    win_total numeric,
    wins_multipliers_total numeric,
    wins_multipliers_lines numeric,
    spin_mode character varying,
    has_state boolean,
    win_lines jsonb DEFAULT '[]'::jsonb,
    fat_tiles jsonb,
    scatters jsonb,
    features jsonb DEFAULT '[]'::jsonb,
    reels_buffer jsonb,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: relax_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.relax_settings (
    id text NOT NULL,
    game_id character varying NOT NULL,
    game_name character varying NOT NULL,
    sid character varying,
    country character varying,
    currency character varying,
    version character varying,
    exchange_rate_to_eur integer,
    bet_multiplier integer,
    stats jsonb,
    refresh jsonb,
    config jsonb,
    limits jsonb,
    special_session_config jsonb,
    enabled_contained_gameround_games jsonb,
    saved_settings jsonb,
    raw_data jsonb NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: relax_spins; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.relax_spins (
    id text NOT NULL,
    game_id character varying NOT NULL,
    game_name character varying NOT NULL,
    user_id character varying,
    session_id character varying,
    round_id character varying,
    round_type character varying,
    type character varying,
    feature character varying,
    ended boolean,
    win integer,
    balance integer,
    corresponding_balance integer,
    grid character varying,
    bet_multiplier integer,
    win_cap_reached boolean,
    subgame_triggered boolean,
    buy_feature boolean,
    pay_tokens boolean,
    enhanced_bet boolean,
    jackpot boolean,
    tease boolean,
    stats jsonb,
    symbols jsonb,
    winnings jsonb,
    generations jsonb,
    jackpots jsonb,
    stack_replacements jsonb,
    stops jsonb,
    raw_data jsonb NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sessions (
    id text NOT NULL,
    expires_at timestamp without time zone NOT NULL,
    token text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    ip_address text,
    user_agent text,
    operator_id text,
    user_id text NOT NULL
);


--
-- Name: transaction_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.transaction_logs (
    id text NOT NULL,
    wallet_id text NOT NULL,
    type public.transaction_type NOT NULL,
    provider_id text NOT NULL,
    round_id text NOT NULL,
    credit_delta integer NOT NULL,
    fiat_delta_cents integer NOT NULL,
    bank_balance_before integer NOT NULL,
    bank_balance_after integer NOT NULL,
    player_balance_before integer NOT NULL,
    player_balance_after integer NOT NULL,
    reference_id text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id text NOT NULL,
    username text NOT NULL,
    display_username text NOT NULL,
    email text NOT NULL,
    email_verified boolean DEFAULT false NOT NULL,
    avatar text,
    age integer DEFAULT 18 NOT NULL,
    location text DEFAULT 'Earth, MiddleNowhere'::text NOT NULL,
    gender text DEFAULT 'Unspecified'::text NOT NULL,
    xp integer DEFAULT 0 NOT NULL,
    vip_level integer DEFAULT 0 NOT NULL,
    operator_id text,
    status text DEFAULT 'OFFLINE'::text NOT NULL,
    active_game_id text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    roles public.user_role[] DEFAULT '{PLAYER}'::public.user_role[] NOT NULL,
    is_bot boolean DEFAULT false
);


--
-- Name: verifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.verifications (
    id text NOT NULL,
    identifier text NOT NULL,
    value text NOT NULL,
    expires_at timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: vip_ranks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.vip_ranks (
    id text NOT NULL,
    operator_id text,
    name text NOT NULL,
    icon text,
    min_xp integer NOT NULL,
    max_bet integer DEFAULT 100,
    daily_cashback_max integer DEFAULT 0,
    vip_spin_max_amount integer DEFAULT 0,
    levels jsonb NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: vip_reward_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.vip_reward_logs (
    id text NOT NULL,
    user_id text NOT NULL,
    type text NOT NULL,
    amount integer NOT NULL,
    currency text DEFAULT 'USD'::text,
    claimed boolean DEFAULT false,
    metadata jsonb,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: wallets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.wallets (
    id text NOT NULL,
    user_id text NOT NULL,
    operator_id text NOT NULL,
    fiat_balance_cents integer DEFAULT 0 NOT NULL,
    credit_balance integer DEFAULT 0 NOT NULL,
    bonus_balance integer DEFAULT 0 NOT NULL,
    total_credits_bet integer DEFAULT 0,
    total_credits_won integer DEFAULT 0,
    total_credits_socialized integer DEFAULT 0,
    total_fiat_deposited integer DEFAULT 0 NOT NULL,
    total_fiat_cashed_out integer DEFAULT 0 NOT NULL,
    bet_count integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    status text DEFAULT 'ACTIVE'::text NOT NULL,
    total_current_wagering_remaining integer DEFAULT 0 NOT NULL
);


--
-- Name: accounts accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT accounts_pkey PRIMARY KEY (id);


--
-- Name: api_keys api_keys_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.api_keys
    ADD CONSTRAINT api_keys_key_key UNIQUE (key);


--
-- Name: api_keys api_keys_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.api_keys
    ADD CONSTRAINT api_keys_pkey PRIMARY KEY (id);


--
-- Name: bet_logs bet_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bet_logs
    ADD CONSTRAINT bet_logs_pkey PRIMARY KEY (id);


--
-- Name: blackjack_games blackjack_games_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.blackjack_games
    ADD CONSTRAINT blackjack_games_pkey PRIMARY KEY (id);


--
-- Name: blackjack_message blackjack_message_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.blackjack_message
    ADD CONSTRAINT blackjack_message_pkey PRIMARY KEY (id);


--
-- Name: deposit_logs deposit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deposit_logs
    ADD CONSTRAINT deposit_logs_pkey PRIMARY KEY (id);


--
-- Name: game_sessions game_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.game_sessions
    ADD CONSTRAINT game_sessions_pkey PRIMARY KEY (id);


--
-- Name: game_spins game_spins_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.game_spins
    ADD CONSTRAINT game_spins_pkey PRIMARY KEY (id);


--
-- Name: games games_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.games
    ADD CONSTRAINT games_name_key UNIQUE (name);


--
-- Name: games games_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.games
    ADD CONSTRAINT games_pkey PRIMARY KEY (id);


--
-- Name: operator_daily_stats operator_daily_stats_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.operator_daily_stats
    ADD CONSTRAINT operator_daily_stats_pkey PRIMARY KEY (operator_id, date);


--
-- Name: operators operators_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.operators
    ADD CONSTRAINT operators_pkey PRIMARY KEY (id);


--
-- Name: operators operators_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.operators
    ADD CONSTRAINT operators_slug_key UNIQUE (slug);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: redtiger_settings redtiger_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.redtiger_settings
    ADD CONSTRAINT redtiger_settings_pkey PRIMARY KEY (id);


--
-- Name: redtiger_spins redtiger_spins_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.redtiger_spins
    ADD CONSTRAINT redtiger_spins_pkey PRIMARY KEY (id);


--
-- Name: relax_settings relax_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.relax_settings
    ADD CONSTRAINT relax_settings_pkey PRIMARY KEY (id);


--
-- Name: relax_spins relax_spins_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.relax_spins
    ADD CONSTRAINT relax_spins_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_token_key UNIQUE (token);


--
-- Name: transaction_logs transaction_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transaction_logs
    ADD CONSTRAINT transaction_logs_pkey PRIMARY KEY (id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: verifications verifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verifications
    ADD CONSTRAINT verifications_pkey PRIMARY KEY (id);


--
-- Name: vip_ranks vip_ranks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vip_ranks
    ADD CONSTRAINT vip_ranks_pkey PRIMARY KEY (id);


--
-- Name: vip_reward_logs vip_reward_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vip_reward_logs
    ADD CONSTRAINT vip_reward_logs_pkey PRIMARY KEY (id);


--
-- Name: wallets wallets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wallets
    ADD CONSTRAINT wallets_pkey PRIMARY KEY (id);


--
-- Name: account_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "account_userId_idx" ON public.accounts USING btree (user_id);


--
-- Name: bet_logs_bet_log_type_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX bet_logs_bet_log_type_idx ON public.bet_logs USING btree (bet_log_type);


--
-- Name: bet_logs_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX bet_logs_created_at_idx ON public.bet_logs USING btree (created_at);


--
-- Name: bet_logs_game_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX bet_logs_game_id_idx ON public.bet_logs USING btree (game_id);


--
-- Name: bet_logs_game_session_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX bet_logs_game_session_id_idx ON public.bet_logs USING btree (game_session_id);


--
-- Name: bet_logs_operator_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX bet_logs_operator_id_idx ON public.bet_logs USING btree (operator_id);


--
-- Name: bet_logs_user_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX bet_logs_user_id_idx ON public.bet_logs USING btree (user_id);


--
-- Name: category_index; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX category_index ON public.games USING btree (category);


--
-- Name: game_sessions_status_index; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX game_sessions_status_index ON public.game_sessions USING btree (status);


--
-- Name: game_sessions_user_id_index; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX game_sessions_user_id_index ON public.game_sessions USING btree (user_id);


--
-- Name: games_status_index; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX games_status_index ON public.games USING btree (status);


--
-- Name: session_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "session_userId_idx" ON public.sessions USING btree (user_id);


--
-- Name: unique_bet_per_round_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX unique_bet_per_round_idx ON public.transaction_logs USING btree (provider_id, round_id) WHERE (type = 'BET'::public.transaction_type);


--
-- Name: unq_operator_rank_name; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX unq_operator_rank_name ON public.vip_ranks USING btree (operator_id, name);


--
-- Name: users_operator_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX users_operator_id_idx ON public.users USING btree (operator_id);


--
-- Name: verification_identifier_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX verification_identifier_idx ON public.verifications USING btree (identifier);


--
-- Name: accounts accounts_user_id_users_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT accounts_user_id_users_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: api_keys api_keys_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.api_keys
    ADD CONSTRAINT api_keys_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: bet_logs bet_logs_operator_id_operators_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bet_logs
    ADD CONSTRAINT bet_logs_operator_id_operators_id_fkey FOREIGN KEY (operator_id) REFERENCES public.operators(id);


--
-- Name: bet_logs bet_logs_user_id_users_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bet_logs
    ADD CONSTRAINT bet_logs_user_id_users_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: deposit_logs deposit_logs_user_id_users_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deposit_logs
    ADD CONSTRAINT deposit_logs_user_id_users_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: game_sessions game_sessions_user_id_users_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.game_sessions
    ADD CONSTRAINT game_sessions_user_id_users_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: operator_daily_stats operator_daily_stats_operator_id_operators_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.operator_daily_stats
    ADD CONSTRAINT operator_daily_stats_operator_id_operators_id_fkey FOREIGN KEY (operator_id) REFERENCES public.operators(id);


--
-- Name: sessions sessions_user_id_users_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_user_id_users_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: transaction_logs transaction_logs_wallet_id_wallets_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transaction_logs
    ADD CONSTRAINT transaction_logs_wallet_id_wallets_id_fkey FOREIGN KEY (wallet_id) REFERENCES public.wallets(id);


--
-- Name: users users_operator_id_operators_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_operator_id_operators_id_fkey FOREIGN KEY (operator_id) REFERENCES public.operators(id);


--
-- Name: vip_ranks vip_ranks_operator_id_operators_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vip_ranks
    ADD CONSTRAINT vip_ranks_operator_id_operators_id_fkey FOREIGN KEY (operator_id) REFERENCES public.operators(id);


--
-- Name: wallets wallets_operator_id_operators_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wallets
    ADD CONSTRAINT wallets_operator_id_operators_id_fkey FOREIGN KEY (operator_id) REFERENCES public.operators(id);


--
-- Name: wallets wallets_user_id_users_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.wallets
    ADD CONSTRAINT wallets_user_id_users_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- PostgreSQL database dump complete
--

\unrestrict QiJNCFPrunlp96pBZiDEDEVOIJ9WfVdq0fvIAvUcwpKlqCao5queIB6eyFYqs0r


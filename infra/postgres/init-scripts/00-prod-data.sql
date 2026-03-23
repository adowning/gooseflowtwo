--
-- PostgreSQL database dump
--

\restrict tNqG0CMweEO4kdRFfECB3hiTeQqVFF2OHbojJSbd1mH9nBJkJBlLrvvHDaDhXka

-- Dumped from database version 17.7 (Debian 17.7-3.pgdg13+1)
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
-- Name: drizzle; Type: SCHEMA; Schema: -; Owner: neondb_owner
--

CREATE SCHEMA drizzle;


ALTER SCHEMA drizzle OWNER TO neondb_owner;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: __drizzle_migrations; Type: TABLE; Schema: drizzle; Owner: neondb_owner
--

CREATE TABLE drizzle.__drizzle_migrations (
    id integer NOT NULL,
    hash text NOT NULL,
    created_at bigint
);


ALTER TABLE drizzle.__drizzle_migrations OWNER TO neondb_owner;

--
-- Name: __drizzle_migrations_id_seq; Type: SEQUENCE; Schema: drizzle; Owner: neondb_owner
--

CREATE SEQUENCE drizzle.__drizzle_migrations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE drizzle.__drizzle_migrations_id_seq OWNER TO neondb_owner;

--
-- Name: __drizzle_migrations_id_seq; Type: SEQUENCE OWNED BY; Schema: drizzle; Owner: neondb_owner
--

ALTER SEQUENCE drizzle.__drizzle_migrations_id_seq OWNED BY drizzle.__drizzle_migrations.id;


--
-- Name: accounts; Type: TABLE; Schema: public; Owner: neondb_owner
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


ALTER TABLE public.accounts OWNER TO neondb_owner;

--
-- Name: activities; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.activities (
    id text NOT NULL,
    "userId" text,
    action text NOT NULL,
    "tableName" text NOT NULL,
    type text NOT NULL,
    "entityId" text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    "changedKeys" jsonb,
    tx jsonb,
    seq integer
);


ALTER TABLE public.activities OWNER TO neondb_owner;

--
-- Name: affiliate_withdrawals; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.affiliate_withdrawals (
    id text NOT NULL,
    agent_id text NOT NULL,
    amount_cents integer NOT NULL,
    method text NOT NULL,
    destination text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    admin_note text,
    processed_by text,
    processed_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.affiliate_withdrawals OWNER TO neondb_owner;

--
-- Name: agent_tree; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.agent_tree (
    ancestor_id text NOT NULL,
    descendant_id text NOT NULL,
    depth integer NOT NULL
);


ALTER TABLE public.agent_tree OWNER TO neondb_owner;

--
-- Name: api_keys; Type: TABLE; Schema: public; Owner: neondb_owner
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


ALTER TABLE public.api_keys OWNER TO neondb_owner;

--
-- Name: bet_logs; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.bet_logs (
    id text NOT NULL,
    user_id text NOT NULL,
    operator_id text NOT NULL,
    game_session_id text NOT NULL,
    game_id text NOT NULL,
    affiliate_id text,
    game_name text NOT NULL,
    bet_log_type text,
    status text,
    credits_bet integer NOT NULL,
    credits_won integer NOT NULL,
    net_credit_delta integer NOT NULL,
    jackpot_contribution integer DEFAULT 0 NOT NULL,
    vip_points_added integer DEFAULT 0 NOT NULL,
    processing_time_ms integer,
    spin_time timestamp with time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    game_data jsonb,
    wallet_id text NOT NULL
);


ALTER TABLE public.bet_logs OWNER TO neondb_owner;

--
-- Name: blackjack_games; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.blackjack_games (
    id text NOT NULL,
    "table" integer NOT NULL,
    type text NOT NULL,
    state text NOT NULL,
    deck jsonb,
    dealer_cards jsonb,
    fair jsonb,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.blackjack_games OWNER TO neondb_owner;

--
-- Name: blackjack_message; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.blackjack_message (
    id text NOT NULL,
    event text,
    request_id text,
    payload jsonb,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.blackjack_message OWNER TO neondb_owner;

--
-- Name: client_levels; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.client_levels (
    id text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    level integer NOT NULL,
    cashback integer NOT NULL,
    amount_to_unlock double precision NOT NULL
);


ALTER TABLE public.client_levels OWNER TO neondb_owner;

--
-- Name: deposit_logs; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.deposit_logs (
    id text NOT NULL,
    user_id text NOT NULL,
    operator_id text DEFAULT 'xsygS7wl82MSXdkyH4N9OOiZzCyhouse'::text NOT NULL,
    amount_paid_in_cents integer NOT NULL,
    total_amount_received_in_cents integer DEFAULT 0 NOT NULL,
    bonus_amount_received_in_cents integer DEFAULT 0 NOT NULL,
    real_amount_received_in_cents integer DEFAULT 0 NOT NULL,
    method text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    total_amount_before integer NOT NULL,
    total_amount_after integer NOT NULL,
    deposit_wagering_required_before integer,
    deposit_wagering_required_after integer,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    completed_at timestamp without time zone DEFAULT now() NOT NULL,
    cashtag text NOT NULL,
    product jsonb,
    wallet_id text NOT NULL
);


ALTER TABLE public.deposit_logs OWNER TO neondb_owner;

--
-- Name: game_sessions; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.game_sessions (
    id text NOT NULL,
    user_id text NOT NULL,
    game_id text NOT NULL,
    developer text NOT NULL,
    wallet_id text NOT NULL,
    operator_id text NOT NULL,
    game_name text NOT NULL,
    is_bot boolean DEFAULT false NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    total_wagered integer DEFAULT 0,
    total_won integer DEFAULT 0,
    total_bets integer DEFAULT 0,
    game_session_rtp integer DEFAULT 0,
    player_starting_balance bigint,
    player_ending_balance bigint,
    duration bigint DEFAULT 0,
    session_data jsonb,
    metadata jsonb DEFAULT '{"gameData": {}, "jackpots": {}}'::jsonb,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.game_sessions OWNER TO neondb_owner;

--
-- Name: games; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.games (
    id text NOT NULL,
    version text,
    is_active boolean DEFAULT true NOT NULL,
    name text NOT NULL,
    title text,
    description text,
    category text DEFAULT 'slots'::text NOT NULL,
    thumbnail_url text,
    developer_meta jsonb,
    url text,
    volatility integer DEFAULT 1 NOT NULL,
    developer text,
    current_rtp integer DEFAULT 0,
    target_rtp integer,
    game_status text DEFAULT 'active'::text NOT NULL,
    total_bet_amount integer DEFAULT 0,
    total_won_amount integer DEFAULT 0,
    total_bets integer DEFAULT 0,
    total_wins integer DEFAULT 0,
    hit_percentage integer DEFAULT 0,
    total_seconds_played integer DEFAULT 0,
    reel_strips jsonb DEFAULT '{"base": {}}'::jsonb,
    distinct_players text[] DEFAULT '{""}'::text[],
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
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.games OWNER TO neondb_owner;

--
-- Name: operator_daily_stats; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.operator_daily_stats (
    operator_id text DEFAULT 'house'::text NOT NULL,
    date timestamp without time zone DEFAULT now() NOT NULL,
    total_turnover_credits integer DEFAULT 0 NOT NULL,
    total_payout_credits integer DEFAULT 0 NOT NULL,
    ggr_gross_credits integer DEFAULT 0 NOT NULL,
    ggr_real_credits integer DEFAULT 0 NOT NULL,
    ggr_bonus_credits integer DEFAULT 0 NOT NULL,
    beginning_bank_balance integer DEFAULT 0 NOT NULL,
    ending_bank_balance integer DEFAULT 0 NOT NULL,
    total_fiat_cash_in_cents integer DEFAULT 0 NOT NULL,
    total_bets integer DEFAULT 0 NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.operator_daily_stats OWNER TO neondb_owner;

--
-- Name: operators; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.operators (
    id text NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    ggr_share_percent numeric(5,2) DEFAULT '15'::numeric NOT NULL,
    loyalty_contribution_percent numeric(5,2) DEFAULT '5'::numeric NOT NULL,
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
    emergency_stop boolean DEFAULT false NOT NULL,
    price_level integer DEFAULT 0 NOT NULL,
    prestige integer DEFAULT 0 NOT NULL,
    balance numeric DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    city text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.operators OWNER TO neondb_owner;

--
-- Name: permissions; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.permissions (
    id text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.permissions OWNER TO neondb_owner;

--
-- Name: products; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.products (
    id text NOT NULL,
    title text NOT NULL,
    price_in_cents integer NOT NULL,
    amount_to_receive_in_credits integer NOT NULL,
    bonus_total_in_credits integer DEFAULT 0 NOT NULL,
    total_discount_in_cents integer DEFAULT 0 NOT NULL,
    bonus_spins integer DEFAULT 0 NOT NULL,
    best_value boolean DEFAULT false NOT NULL,
    url text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    operator_id text NOT NULL
);


ALTER TABLE public.products OWNER TO neondb_owner;

--
-- Name: redtiger_settings; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.redtiger_settings (
    id text NOT NULL,
    game_id text NOT NULL,
    game_name text NOT NULL,
    success boolean DEFAULT true,
    raw_data jsonb,
    user_id text NOT NULL,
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
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    response jsonb
);


ALTER TABLE public.redtiger_settings OWNER TO neondb_owner;

--
-- Name: sessions; Type: TABLE; Schema: public; Owner: neondb_owner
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


ALTER TABLE public.sessions OWNER TO neondb_owner;

--
-- Name: spin_logs; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.spin_logs (
    id text NOT NULL,
    game_id text NOT NULL,
    provider text NOT NULL,
    bet_amount numeric(10,2) NOT NULL,
    win_amount numeric(10,2) NOT NULL,
    multiplier integer NOT NULL,
    user_id text,
    response jsonb NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    game_name text NOT NULL
);


ALTER TABLE public.spin_logs OWNER TO neondb_owner;

--
-- Name: users; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.users (
    id text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    is_online boolean DEFAULT false NOT NULL,
    type text DEFAULT 'player'::text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    gender text DEFAULT 'unknown'::text NOT NULL,
    name text,
    surname text DEFAULT ''::text NOT NULL,
    caption text DEFAULT ''::text NOT NULL,
    username text NOT NULL,
    display_username text NOT NULL,
    email text NOT NULL,
    email_verified boolean DEFAULT false NOT NULL,
    avatar text,
    category text,
    active_wallet_id text NOT NULL,
    last_activity timestamp without time zone,
    age integer DEFAULT 18 NOT NULL,
    location text DEFAULT 'Earth, MiddleNowhere'::text NOT NULL,
    xp integer DEFAULT 0 NOT NULL,
    vip_level integer DEFAULT 0 NOT NULL,
    active_operator_id text DEFAULT 'xsygS7w3rf4fCyhouse'::text NOT NULL,
    status text DEFAULT 'OFFLINE'::text NOT NULL,
    active_game_session_id text,
    is_bot boolean DEFAULT false,
    is_agent boolean DEFAULT false,
    is_super_agent boolean DEFAULT false,
    parent_agent_id text,
    total_customers integer DEFAULT 0,
    net_customers integer DEFAULT 0,
    net_deposited integer DEFAULT 0,
    total_commission integer DEFAULT 0,
    roles text[] DEFAULT '{player}'::text[] NOT NULL,
    phone text,
    avatar_url text,
    focused_task_id text,
    prospective_points integer DEFAULT 0 NOT NULL,
    permissions jsonb DEFAULT '[]'::jsonb NOT NULL,
    notifications jsonb DEFAULT '[]'::jsonb NOT NULL,
    referral_code text
);


ALTER TABLE public.users OWNER TO neondb_owner;

--
-- Name: verifications; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.verifications (
    id text NOT NULL,
    identifier text NOT NULL,
    value text NOT NULL,
    expires_at timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.verifications OWNER TO neondb_owner;

--
-- Name: vip_ranks; Type: TABLE; Schema: public; Owner: neondb_owner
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
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.vip_ranks OWNER TO neondb_owner;

--
-- Name: vip_reward_logs; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.vip_reward_logs (
    id text NOT NULL,
    user_id text NOT NULL,
    type text NOT NULL,
    amount integer NOT NULL,
    currency text DEFAULT 'USD'::text,
    claimed boolean DEFAULT false,
    metadata jsonb,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.vip_reward_logs OWNER TO neondb_owner;

--
-- Name: wallets; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.wallets (
    id text NOT NULL,
    user_id text,
    operator_id text NOT NULL,
    fiat_balance_cents integer DEFAULT 0 NOT NULL,
    credit_balance bigint DEFAULT 0 NOT NULL,
    bonus_balance integer DEFAULT 0 NOT NULL,
    total_credits_bet integer DEFAULT 0,
    total_credits_won integer DEFAULT 0,
    total_credits_socialized integer DEFAULT 0,
    total_fiat_deposited integer DEFAULT 0 NOT NULL,
    total_fiat_cashed_out integer DEFAULT 0 NOT NULL,
    bet_count integer DEFAULT 0,
    status text DEFAULT 'active'::text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    wager_remaining_in_cents integer DEFAULT 0 NOT NULL,
    wager_requirement_in_cents integer DEFAULT 0 NOT NULL
);


ALTER TABLE public.wallets OWNER TO neondb_owner;

--
-- Name: withdrawal_logs; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.withdrawal_logs (
    id text NOT NULL,
    user_id text NOT NULL,
    amount_cents bigint NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    method text,
    destination text,
    admin_note text,
    processed_by text,
    processed_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    operator_id text NOT NULL,
    wallet_id text NOT NULL
);


ALTER TABLE public.withdrawal_logs OWNER TO neondb_owner;

--
-- Name: __drizzle_migrations id; Type: DEFAULT; Schema: drizzle; Owner: neondb_owner
--

ALTER TABLE ONLY drizzle.__drizzle_migrations ALTER COLUMN id SET DEFAULT nextval('drizzle.__drizzle_migrations_id_seq'::regclass);


--
-- Data for Name: __drizzle_migrations; Type: TABLE DATA; Schema: drizzle; Owner: neondb_owner
--

COPY drizzle.__drizzle_migrations (id, hash, created_at) FROM stdin;
\.


--
-- Data for Name: accounts; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.accounts (id, account_id, provider_id, user_id, refresh_token, id_token, access_token_expires_at, refresh_token_expires_at, scope, password, created_at, updated_at) FROM stdin;
rLLR01rW3KkfAxgn77BhKFbFHXt0h3R5	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	credential	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	\N	\N	\N	\N	\N	8bd5a77004c53bc029468f4b7aa2ae4f:4e6debf85724b97d77f582310c36e4152012c69b92e7c5ccddab4d61dc56e4b5d9fc5f8b3ac7d5b9f9d622a033e716f455087b711490d7a989d5b6c1dc4c7cde	2026-01-30 19:45:27.987	2026-01-30 19:45:27.987
\.


--
-- Data for Name: activities; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.activities (id, "userId", action, "tableName", type, "entityId", created_at, "changedKeys", tx, seq) FROM stdin;
\.


--
-- Data for Name: affiliate_withdrawals; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.affiliate_withdrawals (id, agent_id, amount_cents, method, destination, status, admin_note, processed_by, processed_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: agent_tree; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.agent_tree (ancestor_id, descendant_id, depth) FROM stdin;
\.


--
-- Data for Name: api_keys; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.api_keys (id, name, key, user_id, expires_at, created_at, updated_at, metadata, enabled, permissions, refill_interval, refill_amount, last_refill_at, rate_limit_enabled, rate_limit_time_window, rate_limit_max, request_count, remaining, last_request, start, prefix) FROM stdin;
\.


--
-- Data for Name: bet_logs; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.bet_logs (id, user_id, operator_id, game_session_id, game_id, affiliate_id, game_name, bet_log_type, status, credits_bet, credits_won, net_credit_delta, jackpot_contribution, vip_points_added, processing_time_ms, spin_time, created_at, game_data, wallet_id) FROM stdin;
i5cvz57uow38fr1e0g61468c	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	xsygS7w3rf4fCyhouse	yb3tf2x8026nb60zz9rk85ma	957dd396-db1c-4a7d-97d5-2cbea2ce56f3	\N	CashOrNothingRTG	\N	completed	0	0	0	0	0	\N	\N	2026-01-30 20:51:48.791304	\N	ocizukizm24yz767esg2runp
jfwbxqayassulazy80x106sh	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	xsygS7w3rf4fCyhouse	yb3tf2x8026nb60zz9rk85ma	957dd396-db1c-4a7d-97d5-2cbea2ce56f3	\N	CashOrNothingRTG	\N	completed	0	0	0	0	0	\N	\N	2026-01-30 20:51:52.444547	\N	ocizukizm24yz767esg2runp
j6ivnujm7sn9g0meqxjofd9x	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	xsygS7w3rf4fCyhouse	yb3tf2x8026nb60zz9rk85ma	957dd396-db1c-4a7d-97d5-2cbea2ce56f3	\N	CashOrNothingRTG	\N	completed	0	0	0	0	0	\N	\N	2026-01-30 20:52:08.482306	\N	ocizukizm24yz767esg2runp
qbd1t1hy2xdnzsg8z67sb4ml	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	xsygS7w3rf4fCyhouse	p6g16a2g3g187jxiotltk3y8	9b3103e1-da0f-48f3-aa27-3d83d30aece4	\N	Lobby	\N	completed	0	0	0	0	0	\N	\N	2026-02-02 23:11:15.187058	\N	ocizukizm24yz767esg2runp
to4yr4941y4s4l5d8ci5qt7n	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	xsygS7w3rf4fCyhouse	p6g16a2g3g187jxiotltk3y8	9b3103e1-da0f-48f3-aa27-3d83d30aece4	\N	Lobby	\N	completed	200	0	-200	0	200	\N	\N	2026-02-02 23:44:03.948795	\N	ocizukizm24yz767esg2runp
\.


--
-- Data for Name: blackjack_games; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.blackjack_games (id, "table", type, state, deck, dealer_cards, fair, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: blackjack_message; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.blackjack_message (id, event, request_id, payload, created_at) FROM stdin;
\.


--
-- Data for Name: client_levels; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.client_levels (id, created_at, updated_at, level, cashback, amount_to_unlock) FROM stdin;
\.


--
-- Data for Name: deposit_logs; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.deposit_logs (id, user_id, operator_id, amount_paid_in_cents, total_amount_received_in_cents, bonus_amount_received_in_cents, real_amount_received_in_cents, method, status, total_amount_before, total_amount_after, deposit_wagering_required_before, deposit_wagering_required_after, created_at, updated_at, completed_at, cashtag, product, wallet_id) FROM stdin;
\.


--
-- Data for Name: game_sessions; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.game_sessions (id, user_id, game_id, developer, wallet_id, operator_id, game_name, is_bot, status, total_wagered, total_won, total_bets, game_session_rtp, player_starting_balance, player_ending_balance, duration, session_data, metadata, created_at, updated_at) FROM stdin;
opbui7d8bh7n8h3slfufucqq	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	0	\N	1769802331530	\N	"{}"	2026-01-30 19:45:31.53	2026-01-30 19:45:31.53
egohhxj7zq78jzavhyj4m0xl	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	957dd396-db1c-4a7d-97d5-2cbea2ce56f3	redtiger	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	CashOrNothingRTG	f	shutdown	0	0	0	\N	0	\N	1769806164841	\N	"{}"	2026-01-30 20:49:24.841	2026-01-30 20:49:24.841
b9cczj7ufgz4jt1won904uui	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	ebcf9a0d-f534-43a6-b942-174f3968c0f6	redtiger	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	BlazingClustersRTG	f	abandoned	0	0	0	\N	0	\N	1769802341613	\N	"{}"	2026-01-30 19:45:41.613	2026-01-30 19:45:41.613
qapwfab5gzl1ng09wv1l3qxc	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	0	\N	1769802694095	\N	"{}"	2026-01-30 19:51:34.095	2026-01-30 19:51:34.095
i56ov2ed9filrmxwe4rpephf	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1769806287956	\N	"{}"	2026-01-30 20:51:27.956	2026-01-30 20:51:27.956
pixdpdgb151upi03kdh2mxsu	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	ebcf9a0d-f534-43a6-b942-174f3968c0f6	redtiger	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	BlazingClustersRTG	f	completed	0	0	0	\N	0	\N	1769803483354	\N	"{}"	2026-01-30 20:04:43.354	2026-01-30 20:04:43.354
rsfghuy5vsf9i8h0mzdfy07l	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	0a85d90f-8d97-42ce-94be-c99e7cad0d4b	redtiger	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	BassBossRTG	f	abandoned	0	0	0	\N	0	\N	1769803518386	\N	"{}"	2026-01-30 20:05:18.386	2026-01-30 20:05:18.386
jxl42gz2b1n4tmvziob2wrg6	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	shutdown	0	0	0	\N	0	\N	1769803929121	\N	"{}"	2026-01-30 20:12:09.121	2026-01-30 20:12:09.121
gyfq43vlcvopmt27tz6bch22	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	0a85d90f-8d97-42ce-94be-c99e7cad0d4b	redtiger	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	BassBossRTG	f	abandoned	0	0	0	\N	0	\N	1769804345439	\N	"{}"	2026-01-30 20:19:05.439	2026-01-30 20:19:05.439
behpv9pdalefpr89lfj2uj3o	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1769818556116	\N	"{}"	2026-01-31 00:15:56.116	2026-01-31 00:15:56.116
ane0gqn94ylp35ssfvnape2n	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	0	\N	1769804882949	\N	"{}"	2026-01-30 20:28:02.949	2026-01-30 20:28:02.949
g7x4mjlw98998yx2v5o9yw2c	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	0	\N	1769805564693	\N	"{}"	2026-01-30 20:39:24.693	2026-01-30 20:39:24.693
c844s98xv761v041grgxctw7	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	957dd396-db1c-4a7d-97d5-2cbea2ce56f3	redtiger	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	CashOrNothingRTG	f	shutdown	0	0	0	\N	0	\N	1769806011189	\N	"{}"	2026-01-30 20:46:51.189	2026-01-30 20:46:51.189
ftieqcnczbgnkohwesfmf4z5	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	0	\N	1769806163088	\N	"{}"	2026-01-30 20:49:23.088	2026-01-30 20:49:23.088
vdoi8fcylkzx7k465icahspz	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	shutdown	0	0	0	\N	10000	\N	1769819173497	\N	"{}"	2026-01-31 00:26:13.497	2026-01-31 00:26:13.497
yb3tf2x8026nb60zz9rk85ma	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	957dd396-db1c-4a7d-97d5-2cbea2ce56f3	redtiger	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	CashOrNothingRTG	f	abandoned	0	0	3	\N	10000	\N	1769806289384	\N	"{}"	2026-01-30 20:51:29.384	2026-01-30 20:52:06.483
ik3poew7t930cy5sq2azejbq	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	shutdown	0	0	0	\N	10000	\N	1769819235105	\N	"{}"	2026-01-31 00:27:15.105	2026-01-31 00:27:15.105
pzs2flu2ywkz2dqxe5gzt88e	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	957dd396-db1c-4a7d-97d5-2cbea2ce56f3	redtiger	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	CashOrNothingRTG	f	abandoned	0	0	0	\N	10000	\N	1769808527365	\N	"{}"	2026-01-30 21:28:47.365	2026-01-30 21:28:47.365
dlr4q0vi32pt4y6w1st8ifn0	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	shutdown	0	0	0	\N	10000	\N	1769818220771	\N	"{}"	2026-01-31 00:10:20.771	2026-01-31 00:10:20.771
pryi0kxfk2lx4mdodjp21mzc	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1769997233353	\N	"{}"	2026-02-02 01:53:53.353	2026-02-02 01:53:53.353
ccquuditkycc5drtd8z4dm9r	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1769819340134	\N	"{}"	2026-01-31 00:29:00.134	2026-01-31 00:29:00.134
mfeslhfu7wbdz4ucv11aen1b	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1769822088097	\N	"{}"	2026-01-31 01:14:48.097	2026-01-31 01:14:48.097
pv82vlcr9qd0bwois1g1ax1p	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1769820352128	\N	"{}"	2026-01-31 00:45:52.128	2026-01-31 00:45:52.128
wiu1rz2auzyzyj5b2yhc9gcu	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1769995350145	\N	"{}"	2026-02-02 01:22:30.145	2026-02-02 01:22:30.145
txrw9cbp0pzvpm1ipkz2y2mq	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1769993921049	\N	"{}"	2026-02-02 00:58:41.049	2026-02-02 00:58:41.049
zv0je6ucac6vr1vmgzayx99q	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1769997023954	\N	"{}"	2026-02-02 01:50:23.954	2026-02-02 01:50:23.954
i0bmc2d00yvy6ge1jz2euool	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1769997357968	\N	"{}"	2026-02-02 01:55:57.968	2026-02-02 01:55:57.968
bmc6l40i2iw29mcbh16l7pfy	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1769997360882	\N	"{}"	2026-02-02 01:56:00.882	2026-02-02 01:56:00.882
lhg4eu78n9h5av8fmrrbxda0	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1769997871222	\N	"{}"	2026-02-02 02:04:31.222	2026-02-02 02:04:31.222
fcw9sxslymv5uysqpz0k6shg	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1769997973188	\N	"{}"	2026-02-02 02:06:13.188	2026-02-02 02:06:13.188
dcuhewbp3lske7l9pc3hdehy	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1769998016309	\N	"{}"	2026-02-02 02:06:56.309	2026-02-02 02:06:56.309
v45uvrlwxz9zb3v9hp37zlkb	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1769998123703	\N	"{}"	2026-02-02 02:08:43.703	2026-02-02 02:08:43.703
idzfd40ukvo7zs4z8rcfas9c	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1769998125591	\N	"{}"	2026-02-02 02:08:45.591	2026-02-02 02:08:45.591
dt9xjqi003h4bu8ju086q6yn	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770005275242	\N	"{}"	2026-02-02 04:07:55.242	2026-02-02 04:07:55.242
hdd17rfv77994njcnucs877l	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1769998140294	\N	"{}"	2026-02-02 02:09:00.294	2026-02-02 02:09:00.294
xvw7zsdtzkbv67qwqbcbhsh7	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	shutdown	0	0	0	\N	10000	\N	1769999394690	\N	"{}"	2026-02-02 02:29:54.69	2026-02-02 02:29:54.69
ev4kt57yikueyk3ns3e3prrl	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1769999554591	\N	"{}"	2026-02-02 02:32:34.591	2026-02-02 02:32:34.591
v2qxnzhxcub2uqp5vy2peibk	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770005495989	\N	"{}"	2026-02-02 04:11:35.989	2026-02-02 04:11:35.989
k9vq35j2pueb235i4c8e51yr	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770000331552	\N	"{}"	2026-02-02 02:45:31.552	2026-02-02 02:45:31.552
kr5hsai68sr7tg80wmnwlpv4	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770000966587	\N	"{}"	2026-02-02 02:56:06.587	2026-02-02 02:56:06.587
tchl8d32arv9h9sfckj4chvx	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770001013417	\N	"{}"	2026-02-02 02:56:53.417	2026-02-02 02:56:53.417
phc9mwok6n6kvzpb3u0qdt28	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770005603987	\N	"{}"	2026-02-02 04:13:23.987	2026-02-02 04:13:23.987
tgrwy9di3wzpyhxb17g9wazr	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770002932353	\N	"{}"	2026-02-02 03:28:52.353	2026-02-02 03:28:52.353
zo3wm79u8c25emci62pq34u0	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770005764645	\N	"{}"	2026-02-02 04:16:04.645	2026-02-02 04:16:04.645
e8wkidqtnmjx9gwx6h2sr8t5	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770005772397	\N	"{}"	2026-02-02 04:16:12.397	2026-02-02 04:16:12.397
pp8lr9238tauyvwzt2bcp1c9	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770006437391	\N	"{}"	2026-02-02 04:27:17.391	2026-02-02 04:27:17.391
ngqq6lc9cplzpjuvvyt30o5c	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770006438975	\N	"{}"	2026-02-02 04:27:18.975	2026-02-02 04:27:18.975
tuce0lx7jyl1j5nofsnwc0gx	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770006519815	\N	"{}"	2026-02-02 04:28:39.815	2026-02-02 04:28:39.815
ktg3iscok3ge0y8m8tevi7oc	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770006556407	\N	"{}"	2026-02-02 04:29:16.407	2026-02-02 04:29:16.407
ieo9c3s3qntly5q98erhf9kl	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770006619733	\N	"{}"	2026-02-02 04:30:19.733	2026-02-02 04:30:19.733
zslvlm1svuiun28c80pj8u78	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770006688491	\N	"{}"	2026-02-02 04:31:28.491	2026-02-02 04:31:28.491
ln4znn340u5zk8kchql1ilo4	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770006689689	\N	"{}"	2026-02-02 04:31:29.689	2026-02-02 04:31:29.689
ffspgmtk0lafkkl9c1w3hiyt	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770007497217	\N	"{}"	2026-02-02 04:44:57.217	2026-02-02 04:44:57.217
e37lg4zvon00ynzdgl6ufrk3	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770006733225	\N	"{}"	2026-02-02 04:32:13.225	2026-02-02 04:32:13.225
s3k4mzxee1mrwytb51yfmk9v	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770007245614	\N	"{}"	2026-02-02 04:40:45.614	2026-02-02 04:40:45.614
qy3ocpqten6bqfpx8l2vnx7k	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770007594318	\N	"{}"	2026-02-02 04:46:34.318	2026-02-02 04:46:34.318
zv2t2gndnx7vyuwjaomvn4fy	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770007695146	\N	"{}"	2026-02-02 04:48:15.146	2026-02-02 04:48:15.146
c2g96eykf27v1g00yltoo44i	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770007742002	\N	"{}"	2026-02-02 04:49:02.002	2026-02-02 04:49:02.002
ti7c6wbjasq2vbpgq0prd2k1	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770013198260	\N	"{}"	2026-02-02 06:19:58.26	2026-02-02 06:19:58.26
te5mpboxqpee2mhvolyulqix	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770007747254	\N	"{}"	2026-02-02 04:49:07.254	2026-02-02 04:49:07.254
vcsa56nsjdasply271s6wpcb	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770008145916	\N	"{}"	2026-02-02 04:55:45.916	2026-02-02 04:55:45.916
fisu8zxa75qu3058hai4ejyq	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770008147696	\N	"{}"	2026-02-02 04:55:47.696	2026-02-02 04:55:47.696
o13dszzf5u0eqsngsajjy4a2	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770008306926	\N	"{}"	2026-02-02 04:58:26.926	2026-02-02 04:58:26.926
ea95bdpazw8ye1fxo1euxeio	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770008310601	\N	"{}"	2026-02-02 04:58:30.601	2026-02-02 04:58:30.601
vfrp6fnmleqehyfsjjxm3p1g	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770008336180	\N	"{}"	2026-02-02 04:58:56.18	2026-02-02 04:58:56.18
bvit3y414bm9e6i4ystciwgl	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770012497741	\N	"{}"	2026-02-02 06:08:17.741	2026-02-02 06:08:17.741
ag9s9kbiy21fluaibs3908x1	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770008342735	\N	"{}"	2026-02-02 04:59:02.735	2026-02-02 04:59:02.735
fd4q5x3jbucmgua5npn4bu0w	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770009141074	\N	"{}"	2026-02-02 05:12:21.074	2026-02-02 05:12:21.074
hiudwyi35o7ae4g1b6nvznh9	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770011977292	\N	"{}"	2026-02-02 05:59:37.292	2026-02-02 05:59:37.292
v8tetylotixs1mdboameqkq4	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770012220224	\N	"{}"	2026-02-02 06:03:40.224	2026-02-02 06:03:40.224
dci14dzmtmn54g8l4xxuyxmo	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770012232892	\N	"{}"	2026-02-02 06:03:52.892	2026-02-02 06:03:52.892
ijmyvtyb01pmrdeu5gv3jf6c	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770012496296	\N	"{}"	2026-02-02 06:08:16.296	2026-02-02 06:08:16.296
ae5mt8j0k3hg0gbxk8paleof	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770012890502	\N	"{}"	2026-02-02 06:14:50.502	2026-02-02 06:14:50.502
anc6hpr0ear0igv4vzc8214o	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770012919171	\N	"{}"	2026-02-02 06:15:19.171	2026-02-02 06:15:19.171
lknf50kkbbhnolhn175j45v7	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770013050125	\N	"{}"	2026-02-02 06:17:30.125	2026-02-02 06:17:30.125
rkxl80dc5p1tgzy016cbzp6k	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770013054973	\N	"{}"	2026-02-02 06:17:34.973	2026-02-02 06:17:34.973
cby6ayjidn8r7rav43v3bzs6	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770013160121	\N	"{}"	2026-02-02 06:19:20.121	2026-02-02 06:19:20.121
vlx44hziti5jmir08jq5ox5o	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770013165907	\N	"{}"	2026-02-02 06:19:25.907	2026-02-02 06:19:25.907
qv7flga1j2gf8oaxt605m28q	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770013208517	\N	"{}"	2026-02-02 06:20:08.517	2026-02-02 06:20:08.517
bd3zbhyi0b4runl8j1zv2g6e	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770013417351	\N	"{}"	2026-02-02 06:23:37.351	2026-02-02 06:23:37.351
pc6uacsvtbamfxzezujys5zf	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770013419971	\N	"{}"	2026-02-02 06:23:39.971	2026-02-02 06:23:39.971
sw95po0sybq5hg2b3cjkbv62	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770013468076	\N	"{}"	2026-02-02 06:24:28.076	2026-02-02 06:24:28.076
znj81g1qtqpigk8hwckx8s5s	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770013503960	\N	"{}"	2026-02-02 06:25:03.96	2026-02-02 06:25:03.96
b5r55y9hdy93o3odtu2c5wlm	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770013534369	\N	"{}"	2026-02-02 06:25:34.369	2026-02-02 06:25:34.369
oshtapf4r32km23k1plvges1	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770013546992	\N	"{}"	2026-02-02 06:25:46.992	2026-02-02 06:25:46.992
ks6ggrd3gr9qfpewzfsoc7uu	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770013562725	\N	"{}"	2026-02-02 06:26:02.725	2026-02-02 06:26:02.725
xo1qqwy2rf7z38wl0xfw5psz	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770015469757	\N	"{}"	2026-02-02 06:57:49.757	2026-02-02 06:57:49.757
n8xc7dxqiyr4sg1l4casen39	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770013564776	\N	"{}"	2026-02-02 06:26:04.776	2026-02-02 06:26:04.776
mnhxbc83dutruk8x6v87bdnv	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770013590937	\N	"{}"	2026-02-02 06:26:30.937	2026-02-02 06:26:30.937
ragwtx8s2gfep3val7khewws	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770014167014	\N	"{}"	2026-02-02 06:36:07.014	2026-02-02 06:36:07.014
bafszu1m7uagqvirz92s6pk6	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770018983725	\N	"{}"	2026-02-02 07:56:23.725	2026-02-02 07:56:23.725
lsgvoo5ebymi1aflh1rykowf	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770015509671	\N	"{}"	2026-02-02 06:58:29.671	2026-02-02 06:58:29.671
cr1w8mofwv02u6tnbzrz3u4n	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770014277967	\N	"{}"	2026-02-02 06:37:57.967	2026-02-02 06:37:57.967
hjbvhpx9efslsiaf5fapihsr	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770014477016	\N	"{}"	2026-02-02 06:41:17.016	2026-02-02 06:41:17.016
m47v1ha7qmxel48z538x01tk	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770014628489	\N	"{}"	2026-02-02 06:43:48.489	2026-02-02 06:43:48.489
mveut8zqdsp3smjrshwzueju	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770014632604	\N	"{}"	2026-02-02 06:43:52.604	2026-02-02 06:43:52.604
y4bns6hmandxxyz1n4ysxmtt	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770014645174	\N	"{}"	2026-02-02 06:44:05.174	2026-02-02 06:44:05.174
wuqprs5bjok5l93z3b8ogtql	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770014650037	\N	"{}"	2026-02-02 06:44:10.037	2026-02-02 06:44:10.037
frb586z2y7f7ck169mmws56w	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770015443561	\N	"{}"	2026-02-02 06:57:23.561	2026-02-02 06:57:23.561
z8dl7b9tw86ubqtn33rnqa0j	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770018002269	\N	"{}"	2026-02-02 07:40:02.269	2026-02-02 07:40:02.269
xvtrb2zbwtbgmcdyp44wv5id	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770018645884	\N	"{}"	2026-02-02 07:50:45.884	2026-02-02 07:50:45.884
qg5hkmcwd4grqym5pkdf9grx	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770018701924	\N	"{}"	2026-02-02 07:51:41.924	2026-02-02 07:51:41.924
oz4n7gc0b4qn9qjtfmerslg4	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770018775102	\N	"{}"	2026-02-02 07:52:55.102	2026-02-02 07:52:55.102
rceyndix95tocbtivm26an3l	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770018785763	\N	"{}"	2026-02-02 07:53:05.763	2026-02-02 07:53:05.763
iw81uuxiny3pfxehbtqrmcer	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770018986785	\N	"{}"	2026-02-02 07:56:26.785	2026-02-02 07:56:26.785
cyy6usboglnz2uw0ubr2dcng	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770019125388	\N	"{}"	2026-02-02 07:58:45.388	2026-02-02 07:58:45.388
vqc2suqmnlg2ja9a99unvjxu	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770019129141	\N	"{}"	2026-02-02 07:58:49.141	2026-02-02 07:58:49.141
lu6ypi6v9n1s0c32929y5ap5	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770019613019	\N	"{}"	2026-02-02 08:06:53.019	2026-02-02 08:06:53.019
f1891cgxsaw8dwjo92mu5gg8	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770019614702	\N	"{}"	2026-02-02 08:06:54.702	2026-02-02 08:06:54.702
h5p48fo0lcv5vxrbm8k7j4vg	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770019783372	\N	"{}"	2026-02-02 08:09:43.372	2026-02-02 08:09:43.372
g8ghnf7821h7meopn6ytfhdm	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770019789398	\N	"{}"	2026-02-02 08:09:49.398	2026-02-02 08:09:49.398
kwwsqwxroqr5gcg6zy030896	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770020181860	\N	"{}"	2026-02-02 08:16:21.86	2026-02-02 08:16:21.86
dojyiw9i3pi6ezniwaz4bbb9	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770020188395	\N	"{}"	2026-02-02 08:16:28.395	2026-02-02 08:16:28.395
aku24sifes50oti29tmnoyx9	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770021805319	\N	"{}"	2026-02-02 08:43:25.319	2026-02-02 08:43:25.319
zq0izhyiivc7obv0fhmkhdgh	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770022399586	\N	"{}"	2026-02-02 08:53:19.586	2026-02-02 08:53:19.586
g187t7z2uf7zjgqu5t2yw2p9	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770022401256	\N	"{}"	2026-02-02 08:53:21.256	2026-02-02 08:53:21.256
lp2gk33uzz17yixig4rnlfbi	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770031109856	\N	"{}"	2026-02-02 11:18:29.856	2026-02-02 11:18:29.856
k6k2nuto2qfhcc7see1t385d	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770022937877	\N	"{}"	2026-02-02 09:02:17.877	2026-02-02 09:02:17.877
t4lfwjczcp5lj8s7hxa81ldr	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770030739938	\N	"{}"	2026-02-02 11:12:19.938	2026-02-02 11:12:19.938
swl5yh76qlaezh4e3xk2ps4v	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770023125964	\N	"{}"	2026-02-02 09:05:25.964	2026-02-02 09:05:25.964
tpbgqht2h1j8dr4j7qmy0oyf	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770029893043	\N	"{}"	2026-02-02 10:58:13.043	2026-02-02 10:58:13.043
m18as17o5icsyk9kwckx4t9k	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770029928454	\N	"{}"	2026-02-02 10:58:48.454	2026-02-02 10:58:48.454
d7uvn89tdq3tfeoktq1576pi	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770030845122	\N	"{}"	2026-02-02 11:14:05.122	2026-02-02 11:14:05.122
o30osl5xrs4f5mlwrmmi27fb	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770030174284	\N	"{}"	2026-02-02 11:02:54.284	2026-02-02 11:02:54.284
rbznqaqu8oshcq4n91co6wji	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770030295302	\N	"{}"	2026-02-02 11:04:55.302	2026-02-02 11:04:55.302
yxf3xha0wr2y0eqyi22g8bo5	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770031281283	\N	"{}"	2026-02-02 11:21:21.283	2026-02-02 11:21:21.283
goy08mbq98hq9qngui0udz0w	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770030348226	\N	"{}"	2026-02-02 11:05:48.226	2026-02-02 11:05:48.226
o5ml9zlrbf91mk7q1y7ce0wy	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770030897156	\N	"{}"	2026-02-02 11:14:57.156	2026-02-02 11:14:57.156
ysd5xc4q76nwrlfjp8fhm49u	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770030733171	\N	"{}"	2026-02-02 11:12:13.171	2026-02-02 11:12:13.171
fa56seahpatwlbrpo7z7lp2e	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770030978220	\N	"{}"	2026-02-02 11:16:18.22	2026-02-02 11:16:18.22
coznzjal9poivusep0l1v8l4	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770031197754	\N	"{}"	2026-02-02 11:19:57.754	2026-02-02 11:19:57.754
wvvdr4sq60hks71d0zwsr908	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770030980476	\N	"{}"	2026-02-02 11:16:20.476	2026-02-02 11:16:20.476
kcf4ngw29szqzrmxf63fiwqk	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770031108642	\N	"{}"	2026-02-02 11:18:28.642	2026-02-02 11:18:28.642
tboe8fcr9rm5tdntzrembxq2	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770031208991	\N	"{}"	2026-02-02 11:20:08.991	2026-02-02 11:20:08.991
ilr3673vum6jinapbn03nvph	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770031283486	\N	"{}"	2026-02-02 11:21:23.486	2026-02-02 11:21:23.486
khvps1ddcx86otqx2z4gjnof	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770031215849	\N	"{}"	2026-02-02 11:20:15.849	2026-02-02 11:20:15.849
xz3yqn38gdrr4yw64ma1qxfx	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770031560947	\N	"{}"	2026-02-02 11:26:00.947	2026-02-02 11:26:00.947
jthard71akrwbop52i947kaw	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770031563910	\N	"{}"	2026-02-02 11:26:03.91	2026-02-02 11:26:03.91
hl1j1zkhso6r5jrsshmpur0v	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770031674881	\N	"{}"	2026-02-02 11:27:54.881	2026-02-02 11:27:54.881
hdph8pfbtozi7rxxlhedzfp4	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770031678643	\N	"{}"	2026-02-02 11:27:58.643	2026-02-02 11:27:58.643
b2asg27v0v5x5k6xlifra87v	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770031728555	\N	"{}"	2026-02-02 11:28:48.555	2026-02-02 11:28:48.555
ed5spcskn0topscij6qhemkl	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770031729682	\N	"{}"	2026-02-02 11:28:49.682	2026-02-02 11:28:49.682
xo44spjkhqczkwrp4vaq4ov4	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770031784143	\N	"{}"	2026-02-02 11:29:44.143	2026-02-02 11:29:44.143
dxvepuu5nuzvitxgdwgz2k9k	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770031785286	\N	"{}"	2026-02-02 11:29:45.286	2026-02-02 11:29:45.286
ocz694qi8u6qbasrj5a1k8oi	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770032645875	\N	"{}"	2026-02-02 11:44:05.875	2026-02-02 11:44:05.875
os9k0seckxgeh2sbe2p3604j	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770031987879	\N	"{}"	2026-02-02 11:33:07.879	2026-02-02 11:33:07.879
tpj5n125uoeq6j5oqtvqbdv4	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770031995790	\N	"{}"	2026-02-02 11:33:15.79	2026-02-02 11:33:15.79
gneu7ci1gl4f97hdrvohmqlg	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770032128532	\N	"{}"	2026-02-02 11:35:28.532	2026-02-02 11:35:28.532
pbjd947osckfdnfpovvnfo33	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770032132794	\N	"{}"	2026-02-02 11:35:32.794	2026-02-02 11:35:32.794
fgz7vyslk1t9cgjwbronik2u	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770032203828	\N	"{}"	2026-02-02 11:36:43.828	2026-02-02 11:36:43.828
bvtror11li8ulz57uh5xkscw	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770032205306	\N	"{}"	2026-02-02 11:36:45.306	2026-02-02 11:36:45.306
bv6mxk78en9r3c94izy2e4p5	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770032288121	\N	"{}"	2026-02-02 11:38:08.121	2026-02-02 11:38:08.121
dnthk1ioaacjf7lb1a8d8p52	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770032850687	\N	"{}"	2026-02-02 11:47:30.687	2026-02-02 11:47:30.687
duj8hppsqlld1fawx32b83vl	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770032347789	\N	"{}"	2026-02-02 11:39:07.789	2026-02-02 11:39:07.789
f09caxf516avx7n2yk3ywis5	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770032647915	\N	"{}"	2026-02-02 11:44:07.915	2026-02-02 11:44:07.915
d5hffuu9j7rvlf6soak6tteb	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770032374141	\N	"{}"	2026-02-02 11:39:34.141	2026-02-02 11:39:34.141
w7tptotdc1409jcuzw24ob1x	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770032564718	\N	"{}"	2026-02-02 11:42:44.718	2026-02-02 11:42:44.718
qdgbuzn6bd2ufqvhkdwv9aqf	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770032671643	\N	"{}"	2026-02-02 11:44:31.643	2026-02-02 11:44:31.643
fcjs7hdgn16htjqn7r43ant3	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770032680883	\N	"{}"	2026-02-02 11:44:40.883	2026-02-02 11:44:40.883
aq1xp6cziemfqkjq0ok404mj	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770032774357	\N	"{}"	2026-02-02 11:46:14.357	2026-02-02 11:46:14.357
zlo0cuznil5oemqbh5xr9os9	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770032787034	\N	"{}"	2026-02-02 11:46:27.034	2026-02-02 11:46:27.034
uy1lcgi3emrwaiwemw9hn4xm	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770033586995	\N	"{}"	2026-02-02 11:59:46.995	2026-02-02 11:59:46.995
h0ghg3osl1nlzafp9p3kwq4d	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770032856068	\N	"{}"	2026-02-02 11:47:36.068	2026-02-02 11:47:36.068
xby261bsnawwoezid4qy9rxt	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770033371185	\N	"{}"	2026-02-02 11:56:11.185	2026-02-02 11:56:11.185
ber796n4uh0xonsf66av25as	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770033179621	\N	"{}"	2026-02-02 11:52:59.621	2026-02-02 11:52:59.621
vgjkgpu094sf4eh96id90x9f	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770033185935	\N	"{}"	2026-02-02 11:53:05.935	2026-02-02 11:53:05.935
vpp86hy6j9pvxe3gjqey91qq	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770033379835	\N	"{}"	2026-02-02 11:56:19.835	2026-02-02 11:56:19.835
skw748kvysy0pvzm6vgb4xmw	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770033718559	\N	"{}"	2026-02-02 12:01:58.559	2026-02-02 12:01:58.559
g508bd7uxt7zrpnjktj9q6s4	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770033733065	\N	"{}"	2026-02-02 12:02:13.065	2026-02-02 12:02:13.065
gkx33ykkbc8mtces9qoo0gsa	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770034003060	\N	"{}"	2026-02-02 12:06:43.06	2026-02-02 12:06:43.06
g2o5eqrnfevhw1i8y9wilshl	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770034006070	\N	"{}"	2026-02-02 12:06:46.07	2026-02-02 12:06:46.07
e1xg0et0ro90ejndb4e4cyat	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770034102278	\N	"{}"	2026-02-02 12:08:22.278	2026-02-02 12:08:22.278
j0aff05p57vl3nl11rxloa42	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770034387040	\N	"{}"	2026-02-02 12:13:07.04	2026-02-02 12:13:07.04
w3oihlzg0whro3nyq141muae	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770034389882	\N	"{}"	2026-02-02 12:13:09.882	2026-02-02 12:13:09.882
wgi2s6z3mh3w5nkg8b9r8he3	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770034511020	\N	"{}"	2026-02-02 12:15:11.02	2026-02-02 12:15:11.02
d1ki69d8arzo63fti15ttz6h	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770034514019	\N	"{}"	2026-02-02 12:15:14.019	2026-02-02 12:15:14.019
kgue7qoit9w40qfirndjon88	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770034840646	\N	"{}"	2026-02-02 12:20:40.646	2026-02-02 12:20:40.646
wqtramx7f95ozj95kkwhk11u	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770034624729	\N	"{}"	2026-02-02 12:17:04.729	2026-02-02 12:17:04.729
spza1yvj1idscshygnk0s61w	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770034629237	\N	"{}"	2026-02-02 12:17:09.237	2026-02-02 12:17:09.237
s5y680jmlj571dlm8jnml4gt	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035594858	\N	"{}"	2026-02-02 12:33:14.858	2026-02-02 12:33:14.858
ojy3teflee3jfdlbh0hnxutq	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770034693722	\N	"{}"	2026-02-02 12:18:13.722	2026-02-02 12:18:13.722
dhfesudiyp24a95trzfz0gdu	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770034897230	\N	"{}"	2026-02-02 12:21:37.23	2026-02-02 12:21:37.23
eaa0jteule0ku721y1rsg2l9	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770034697068	\N	"{}"	2026-02-02 12:18:17.068	2026-02-02 12:18:17.068
gwkxzsrpi47kmpoytblw2iuy	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770034746135	\N	"{}"	2026-02-02 12:19:06.135	2026-02-02 12:19:06.135
lxsia04eclo09ot78wx9lyos	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035383972	\N	"{}"	2026-02-02 12:29:43.972	2026-02-02 12:29:43.972
bf8s987r4gck64o1eufpmmxl	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770034837672	\N	"{}"	2026-02-02 12:20:37.672	2026-02-02 12:20:37.672
y6d5m2tpeud0k8ssnctqm4bw	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770034951738	\N	"{}"	2026-02-02 12:22:31.738	2026-02-02 12:22:31.738
i2w2ensmtkkm1uptxp045z3p	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770034956125	\N	"{}"	2026-02-02 12:22:36.125	2026-02-02 12:22:36.125
v7o1325osyrtes95ukxoycji	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035568739	\N	"{}"	2026-02-02 12:32:48.739	2026-02-02 12:32:48.739
uqn4q8xntlwbijp9s40p3f14	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035311269	\N	"{}"	2026-02-02 12:28:31.269	2026-02-02 12:28:31.269
ulfiml2n2sa7g1v6teiq2neu	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035518510	\N	"{}"	2026-02-02 12:31:58.51	2026-02-02 12:31:58.51
o84j4gqb2crf4nmke88x2b55	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035379440	\N	"{}"	2026-02-02 12:29:39.44	2026-02-02 12:29:39.44
ya0xu8xywfij896ysceegl0i	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035521843	\N	"{}"	2026-02-02 12:32:01.843	2026-02-02 12:32:01.843
eqqt24ms1f4yr05w4g9yrtbf	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035565535	\N	"{}"	2026-02-02 12:32:45.535	2026-02-02 12:32:45.535
iq4cqz065mtd05ws8gvmlwoq	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035591756	\N	"{}"	2026-02-02 12:33:11.756	2026-02-02 12:33:11.756
v98tiirddvmkke7kpjskie4m	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035694428	\N	"{}"	2026-02-02 12:34:54.428	2026-02-02 12:34:54.428
i22o0e4anak8r52ecpaahcaw	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035641469	\N	"{}"	2026-02-02 12:34:01.469	2026-02-02 12:34:01.469
a5qjxarg6muv0psjjitp2b02	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035697551	\N	"{}"	2026-02-02 12:34:57.551	2026-02-02 12:34:57.551
bjfe9u02x6pkpgxl55vkukvg	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035777877	\N	"{}"	2026-02-02 12:36:17.877	2026-02-02 12:36:17.877
z5rb1wmcu8vmgkh8hg28q5f4	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035780875	\N	"{}"	2026-02-02 12:36:20.875	2026-02-02 12:36:20.875
g2obg723p6mqt6c9xw3v8qwr	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035798144	\N	"{}"	2026-02-02 12:36:38.144	2026-02-02 12:36:38.144
vfru7ijhs5fhtq30lafchr7m	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035904954	\N	"{}"	2026-02-02 12:38:24.954	2026-02-02 12:38:24.954
kq6glp2qy8pd1h4583j1vvxs	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770036228936	\N	"{}"	2026-02-02 12:43:48.936	2026-02-02 12:43:48.936
rpx8jg180s7vtxnhl1iqmll3	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035930493	\N	"{}"	2026-02-02 12:38:50.493	2026-02-02 12:38:50.493
a8o7xcqb25mpz0ciwvhsu7us	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035933934	\N	"{}"	2026-02-02 12:38:53.934	2026-02-02 12:38:53.934
nj3lkzlo0uqv4qcj21ja06st	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770035987404	\N	"{}"	2026-02-02 12:39:47.404	2026-02-02 12:39:47.404
y3u66oq8sav9o5pjg9xyyx5l	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770036231745	\N	"{}"	2026-02-02 12:43:51.745	2026-02-02 12:43:51.745
h5lc5h7729b6zldfrbvnfdxn	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770036014603	\N	"{}"	2026-02-02 12:40:14.603	2026-02-02 12:40:14.603
khiq11o9pyl85p2lvuc9ryky	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770036017582	\N	"{}"	2026-02-02 12:40:17.582	2026-02-02 12:40:17.582
bsxuuz87wbamtmkb76kwflr6	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770036120548	\N	"{}"	2026-02-02 12:42:00.548	2026-02-02 12:42:00.548
l9d6u55o4lj56z3xbv8jyal0	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770037203172	\N	"{}"	2026-02-02 13:00:03.172	2026-02-02 13:00:03.172
whhkxbyj5vuxg7o7em2546h2	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770036123514	\N	"{}"	2026-02-02 12:42:03.514	2026-02-02 12:42:03.514
q9li0y454ka365knk2ejp1jj	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770036207705	\N	"{}"	2026-02-02 12:43:27.705	2026-02-02 12:43:27.705
a3v6fsip9kgxfgjd011tbuci	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770036654730	\N	"{}"	2026-02-02 12:50:54.73	2026-02-02 12:50:54.73
d4hgprm0ff6ndit8mid8j5r2	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770036210656	\N	"{}"	2026-02-02 12:43:30.656	2026-02-02 12:43:30.656
urcr1fh0knz6cvjlcq3q1iiy	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770036657993	\N	"{}"	2026-02-02 12:50:57.993	2026-02-02 12:50:57.993
kjed8qi62daffq5p08jk00d5	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770036710448	\N	"{}"	2026-02-02 12:51:50.448	2026-02-02 12:51:50.448
vro9tkmw9dnv8b98pqg6npin	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770045395460	\N	"{}"	2026-02-02 15:16:35.46	2026-02-02 15:16:35.46
a222pu4utgz6ijxtyqh68m96	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770036713474	\N	"{}"	2026-02-02 12:51:53.474	2026-02-02 12:51:53.474
da9bgayij18rzw1wfye3zc2s	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770046857469	\N	"{}"	2026-02-02 15:40:57.469	2026-02-02 15:40:57.469
n606ukgbcsl9f0m59irn1kig	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770046900855	\N	"{}"	2026-02-02 15:41:40.855	2026-02-02 15:41:40.855
asmq8dsg2ues24b7f65iahed	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770047616880	\N	"{}"	2026-02-02 15:53:36.88	2026-02-02 15:53:36.88
rdca9xf1cud5bpk0t5cmuhpk	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770053062457	\N	"{}"	2026-02-02 17:24:22.457	2026-02-02 17:24:22.457
gonagbmr9ix7zrtym8894flo	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770047625976	\N	"{}"	2026-02-02 15:53:45.976	2026-02-02 15:53:45.976
tf719cuyl2cpraxs2wov5elj	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770051757947	\N	"{}"	2026-02-02 17:02:37.947	2026-02-02 17:02:37.947
qusgnp18m3ab62sjtl97k950	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770048048587	\N	"{}"	2026-02-02 16:00:48.587	2026-02-02 16:00:48.587
nk67zj9tc1qtgbjx4urvr7tg	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770048051827	\N	"{}"	2026-02-02 16:00:51.827	2026-02-02 16:00:51.827
z2etlpwphvp0jrwr4wbnehax	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	shutdown	0	0	0	\N	10000	\N	1770051763728	\N	"{}"	2026-02-02 17:02:43.728	2026-02-02 17:02:43.728
lwrf15f0icxywq6j58m0xplq	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770048072869	\N	"{}"	2026-02-02 16:01:12.869	2026-02-02 16:01:12.869
g7u4utdaujqro38ym7b5muzq	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770048077072	\N	"{}"	2026-02-02 16:01:17.072	2026-02-02 16:01:17.072
c84vr50fltdw1ln0l9p7bae7	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770048843187	\N	"{}"	2026-02-02 16:14:03.187	2026-02-02 16:14:03.187
uny4ieduv5v29m7xd3v9vsfx	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770052277904	\N	"{}"	2026-02-02 17:11:17.904	2026-02-02 17:11:17.904
jylaoqzs9cmckhqfy0gb5wx8	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770048850501	\N	"{}"	2026-02-02 16:14:10.501	2026-02-02 16:14:10.501
eau281wz6g377q813qgusm71	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770049247988	\N	"{}"	2026-02-02 16:20:47.988	2026-02-02 16:20:47.988
aognsk16gomdmi25iquof49k	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770054167268	\N	"{}"	2026-02-02 17:42:47.268	2026-02-02 17:42:47.268
rx658a7pcxew25x2futd5bad	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770052340327	\N	"{}"	2026-02-02 17:12:20.327	2026-02-02 17:12:20.327
k23he81o5po57u1ni6zisfs5	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770053065542	\N	"{}"	2026-02-02 17:24:25.542	2026-02-02 17:24:25.542
fvmry57zg3z1drfppxvrpsp5	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770052343928	\N	"{}"	2026-02-02 17:12:23.928	2026-02-02 17:12:23.928
eugywgvx6yfj4ef2fpageqke	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770052479176	\N	"{}"	2026-02-02 17:14:39.176	2026-02-02 17:14:39.176
bxr74kf3wg1d7mvzorpechc7	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770053502128	\N	"{}"	2026-02-02 17:31:42.128	2026-02-02 17:31:42.128
saxey0ihs021jfta1ps8r9nx	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770053250481	\N	"{}"	2026-02-02 17:27:30.481	2026-02-02 17:27:30.481
m4sewmzz2ntfagwtdf1g4p59	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770053263709	\N	"{}"	2026-02-02 17:27:43.709	2026-02-02 17:27:43.709
f3tyaumzanfl5pfmn7rnxr4o	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770054163764	\N	"{}"	2026-02-02 17:42:43.764	2026-02-02 17:42:43.764
iv7m8pdz20h2v5lwl39xvkf9	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770054288470	\N	"{}"	2026-02-02 17:44:48.47	2026-02-02 17:44:48.47
uj2gqrjijydhxybq5ae3tn6y	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770054285253	\N	"{}"	2026-02-02 17:44:45.253	2026-02-02 17:44:45.253
ivnm3ybufsxfdso7iosuzh9j	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770054754495	\N	"{}"	2026-02-02 17:52:34.495	2026-02-02 17:52:34.495
j6ca7uomnabq0j51momwu9ry	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770054758133	\N	"{}"	2026-02-02 17:52:38.133	2026-02-02 17:52:38.133
xpjdym1nrw72m1tg0sc376nz	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770054932636	\N	"{}"	2026-02-02 17:55:32.636	2026-02-02 17:55:32.636
idawey9wncyf6wrjcp7lc055	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770055127464	\N	"{}"	2026-02-02 17:58:47.464	2026-02-02 17:58:47.464
i6swzjdzvrqmnufls5sja1y0	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770068739453	\N	"{}"	2026-02-02 21:45:39.453	2026-02-02 21:45:39.453
p3tilj81wm7quof0en4wdpet	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770055130647	\N	"{}"	2026-02-02 17:58:50.647	2026-02-02 17:58:50.647
wt6fpitzugzami38xdjcd2p3	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770066425289	\N	"{}"	2026-02-02 21:07:05.289	2026-02-02 21:07:05.289
n3o377d9y0e77rmmgoswyvvd	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770057922833	\N	"{}"	2026-02-02 18:45:22.833	2026-02-02 18:45:22.833
zk0qbb4m5rlbeiw6qkibj2jy	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770057930279	\N	"{}"	2026-02-02 18:45:30.279	2026-02-02 18:45:30.279
h9k3u066d0jyde59tljt0g8o	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770064695711	\N	"{}"	2026-02-02 20:38:15.711	2026-02-02 20:38:15.711
ios0ix1hr99ytlvdoyu6iw4n	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770066499644	\N	"{}"	2026-02-02 21:08:19.644	2026-02-02 21:08:19.643
w0fe6q2w2s1z4cyqrriksobl	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770064703003	\N	"{}"	2026-02-02 20:38:23.003	2026-02-02 20:38:23.003
b5nqymehhblqcw7lurz2n0ma	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770064706440	\N	"{}"	2026-02-02 20:38:26.44	2026-02-02 20:38:26.44
gsxwmbeedscnbz0uo4xlci5l	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770067154942	\N	"{}"	2026-02-02 21:19:14.942	2026-02-02 21:19:14.942
d6ogy7ku9g9ojfjl6yrsjyus	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770064803465	\N	"{}"	2026-02-02 20:40:03.465	2026-02-02 20:40:03.465
eqbtjjm3widp8zug18hlnq31	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770064872714	\N	"{}"	2026-02-02 20:41:12.714	2026-02-02 20:41:12.714
yi9squpwo0kd0r24xzhyl86g	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770071608216	\N	"{}"	2026-02-02 22:33:28.216	2026-02-02 22:33:28.216
pr5ap2kal1hlomvp9d863ila	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770066215950	\N	"{}"	2026-02-02 21:03:35.95	2026-02-02 21:03:35.95
g4wnwjvs62b2r1oaiujnsd4q	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770067157855	\N	"{}"	2026-02-02 21:19:17.855	2026-02-02 21:19:17.855
yoj2gvegq1yah6hxzetv3e3b	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770068931528	\N	"{}"	2026-02-02 21:48:51.528	2026-02-02 21:48:51.528
f2s9jxpwprqmk9x5wt7spvzs	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770067815862	\N	"{}"	2026-02-02 21:30:15.862	2026-02-02 21:30:15.862
kdt3lwtgkfz99bbho52g92so	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770067915878	\N	"{}"	2026-02-02 21:31:55.878	2026-02-02 21:31:55.878
tffljkyw14kgjy5ehvfljffo	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770071482201	\N	"{}"	2026-02-02 22:31:22.201	2026-02-02 22:31:22.201
b4stnmzdyl6kanbemkve1mhp	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	completed	0	0	0	\N	10000	\N	1770072723934	\N	"{}"	2026-02-02 22:52:03.934	2026-02-02 22:52:03.934
fy4w58zx1snujp5b9zsaev03	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	3eddc8b4-bbc8-414e-838e-64b92ca862fc	kickass	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	SpaceCatKA	f	abandoned	0	0	0	\N	10000	\N	1770071491127	\N	"{}"	2026-02-02 22:31:31.127	2026-02-02 22:31:31.127
yoa1y1rjaroibshy9tr213f2	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	ebcf9a0d-f534-43a6-b942-174f3968c0f6	redtiger	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	BlazingClustersRTG	f	abandoned	0	0	0	\N	10000	\N	1770073776688	\N	"{}"	2026-02-02 23:09:36.688	2026-02-02 23:09:36.688
p6g16a2g3g187jxiotltk3y8	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	9b3103e1-da0f-48f3-aa27-3d83d30aece4	house	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	Lobby	f	abandoned	0	0	0	\N	10000	\N	1770072897766	\N	"{}"	2026-02-02 22:54:57.766	2026-02-02 22:54:57.766
cokme0pnerd0tl1bhi77iwv1	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	d80557fa-65d4-48d0-abc5-b738e2cf8b12	redtiger	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	AncientDiscoRTG	f	abandoned	0	0	0	\N	10000	\N	1770072931482	\N	"{}"	2026-02-02 22:55:31.482	2026-02-02 22:55:31.482
p1xvnenp05wi21amwq2meq13	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	ebcf9a0d-f534-43a6-b942-174f3968c0f6	redtiger	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	BlazingClustersRTG	f	abandoned	0	0	0	\N	10000	\N	1770073349280	\N	"{}"	2026-02-02 23:02:29.28	2026-02-02 23:02:29.28
if0z2glp1biqwmbi2c53j9v7	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	Ik9EGWcK6qP8vvCvGHGw9	hacksaw	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	RipCityHS	f	abandoned	0	0	0	\N	10000	\N	1770073919689	\N	"{}"	2026-02-02 23:11:59.689	2026-02-02 23:11:59.689
zrjiab4o8ei6zaduobqetwue	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	XdGEgtQmOuN3bsUR1c7qf	hacksaw	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	TheBoweryBoysHS	f	abandoned	0	0	0	\N	10000	\N	1770073964693	\N	"{}"	2026-02-02 23:12:44.693	2026-02-02 23:12:44.693
rjhm6bhthmvht71j5rpf5st3	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	p7Duo6vBrFwcpKf9TUR6n	hacksaw	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	LePharaohHS	f	abandoned	0	0	0	\N	10000	\N	1770073990639	\N	"{}"	2026-02-02 23:13:10.639	2026-02-02 23:13:10.639
bmfhjp6eglu40h4wb5m60g7j	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	p7Duo6vBrFwcpKf9TUR6n	hacksaw	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	LePharaohHS	f	abandoned	0	0	0	\N	10000	\N	1770074805820	\N	"{}"	2026-02-02 23:26:45.82	2026-02-02 23:26:45.82
b3n0r2juc34pf6r0spzfrtqz	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	p7Duo6vBrFwcpKf9TUR6n	hacksaw	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	LePharaohHS	f	abandoned	0	0	0	\N	10000	\N	1770074842949	\N	"{}"	2026-02-02 23:27:22.949	2026-02-02 23:27:22.949
ed7ba4r0jlhnp9fwyruo9psz	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	p7Duo6vBrFwcpKf9TUR6n	hacksaw	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	LePharaohHS	f	abandoned	200	0	1	\N	10000	\N	1770075718986	\N	"{}"	2026-02-02 23:41:58.986	2026-02-02 23:44:01.954
jwpxai24tyi2tr8gh6i9y5of	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	p7Duo6vBrFwcpKf9TUR6n	hacksaw	ocizukizm24yz767esg2runp	xsygS7w3rf4fCyhouse	LePharaohHS	f	abandoned	0	0	0	\N	9800	\N	1770078387323	\N	"{}"	2026-02-03 00:26:27.323	2026-02-03 00:26:27.323
\.


--
-- Data for Name: games; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.games (id, version, is_active, name, title, description, category, thumbnail_url, developer_meta, url, volatility, developer, current_rtp, target_rtp, game_status, total_bet_amount, total_won_amount, total_bets, total_wins, hit_percentage, total_seconds_played, reel_strips, distinct_players, started_at, min_bet, max_bet, is_featured, goldsvet_data, relax_data, hacksaw_data, paytable, lines_percent_config, settings, internal, created_at, updated_at) FROM stdin;
a05b2b03-5237-4401-975e-b319c3466936	1	t	MoneyCart2RG	Money Cart 2	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	368475	332626	728	264	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:38.111
e2be7b2e-69b8-43f3-9c6c-60da15d43814	1	t	SailsofFortuneRG	Sails of Fortune	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	845175	869585	801	263	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:09:16.296263
8eb32b2e-32d6-4caa-a8ab-ee3b38d8706f	1.1.56-nopixi.29	t	FolsomPrisonNLC	Folsom Prison	\N	SLOTS	\N	\N	\N	1	nolimit	0	\N	active	278570	240832	494	173	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629645
Koadq7O0pNRhArqLIyChZ	1.43.0	t	WantedDeadOrAWildHS	Wanted Dead or a Wild	\N	SLOTS	\N	\N	https://static-live.hacksawgaming.com/1067/1.43.0/index.html?language=en&channel=desktop&gameid=1067&mode=2&token=demo&lobbyurl=&env=https://rgs-demo.hacksawgaming.com/api&alwaysredirect=true	1	hacksaw	0	\N	active	247575	217329	501	169	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	"\\"1067\\""	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:09:17.827
tvCUZue5DWiorKMBbwHpN	1.35.0	t	AlphaEagleHS	Alpha Eagle	\N	SLOTS	\N	\N	https://static-live.hacksawgaming.com/1201/1.35.0/index.html?language=en&channel=desktop&gameid=1201&mode=2&token=demo&lobbyurl=&env=https://rgs-demo.hacksawgaming.com/api&alwaysredirect=true	1	hacksaw	0	\N	active	273670	220861	589	218	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	"\\"1201\\""	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:36.716
f27916a7-e25d-4f3d-bdaf-9fdfe0d16362	1.0.146	t	FireInTheHole2NLC	Fire In The Hole 2	\N	SLOTS	\N	\N	\N	1	nolimit	0	\N	active	219586	134037	523	156	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-30 16:40:00.435549
b648e76d-3f11-4d44-b031-f87736794698	1	t	MoneyCartRG	Money Cart	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	298120	249226	609	203	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:09:16.296
d0747037-79fb-4f35-9706-6ae99679e073	1	t	MidnightMarauderRG	Midnight Marauder	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	364415	294782	654	220	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:39.508
08ebd359-6a11-481a-972e-90ef69965f6c	1	t	MonstersUnchainedRTG	Monsters Unchained	\N	SLOTS	\N	\N	\N	1	redtiger	0	\N	active	375440	296965	415	150	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:35.536
d6c80456-1d49-4eea-998e-f67a2e25daa8	1.2.27	t	RockBottomNLC	Rock Bottom	\N	SLOTS	\N	\N	\N	1	nolimit	0	\N	active	378075	319569	674	237	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:36.716
4548df22-09fa-4b5d-8ba8-5a8e45b69452	1.0.268	t	SanQuentin2NLC	SanQuentin 2	\N	SLOTS	\N	\N	\N	1	nolimit	0	\N	active	317750	247719	690	223	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629645
JqlpQmvPmr07oyFSanE4H	1.55.0	t	HandOfAnubisHS	Hand of Anubis	\N	SLOTS	\N	\N	https://static-live.hacksawgaming.com/1164/1.55.0/index.html?language=en&channel=desktop&gameid=1164&mode=2&token=demo&lobbyurl=&env=https://rgs-demo.hacksawgaming.com/api&alwaysredirect=true	1	hacksaw	0	\N	active	200500	166931	417	151	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	"\\"1164\\""	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:38.111
be3ee9ac-21c7-44e6-be5f-8752480c838a	1.0.276	t	LonerNLC	Loner	\N	SLOTS	\N	\N	\N	1	nolimit	0	\N	active	250875	235009	584	220	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629645
Ik9EGWcK6qP8vvCvGHGw9	1.33.1	t	RipCityHS	Rip City	\N	SLOTS	\N	\N	https://static-live.hacksawgaming.com/1233/1.0.0/index.html?language=en&channel=desktop&gameid=1233&mode=2&token=demo&lobbyurl=&env=https://rgs-demo.hacksawgaming.com/api&alwaysredirect=true	1	hacksaw	0	\N	active	467720	547872	644	228	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	"\\"1233\\""	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:35.536
b3ca818a-b0cc-4af7-b71f-95aa40eeee51	1	t	AirCombatKA	Air Combat 1942	\N	SLOTS	\N	\N	\N	1	kickass	0	\N	active	295465	416351	583	217	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:38.111
5b783d94-e299-43c1-8a47-965ed162a499	1	t	MoneyTrainRG	Money Train	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	385100	328042	687	238	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:39.508
92ca757d-02cb-47b9-98ec-2c9b87535f73	1	t	RamsesRevengeRG	Ramses Revenge	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	108965	90759	407	145	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:34.22
c608ad3f-a011-40db-afa1-37562008b3a9	1	t	HellcatrazRG	Hellcatraz	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	265675	272817	276	99	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629645
9b3103e1-da0f-48f3-aa27-3d83d30aece4	1	f	Lobby	Lobby	\N	SLOTS	\N	\N	\N	1	house	0	\N	active	596470	507255	634	231	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-02-02 23:44:03.948795
3726b491-b231-4653-a998-fe0de849d2c9	1	t	BeastModeRG	Beast Mode	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	767715	770343	823	298	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:09:17.211
280f1487-6562-4873-9a88-7ca8f71d01c1	1	t	VolatileVikingsRG	Volatile Vikings	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	171895	125964	545	174	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:35.536
5d7bba70-3c9c-4dc1-be47-5d7bc5551661	1	t	SpaceMinersRG	Space Miners	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	261450	249496	412	135	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:38.111
926c2313-0829-4c39-a0df-663a3f5205ba	1	t	HexRG	Hex	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	193365	213545	549	199	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629645
X1NHlPQQbdSI3lmfptgnH	1.3.0	t	HappyScratchHS	Happy Scratch	\N	SLOTS	\N	\N	https://static-live.hacksawgaming.com/1014/1.3.0/index.html?language=en&channel=desktop&gameid=1014&mode=2&token=demo&lobbyurl=&env=https://rgs-demo.hacksawgaming.com/api&alwaysredirect=true	1	hacksaw	0	\N	active	289125	393928	701	250	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:39.508
d80557fa-65d4-48d0-abc5-b738e2cf8b12	1	t	AncientDiscoRTG	Ancient Disco	\N	SLOTS	\N	\N	\N	4	redtiger	0	\N	active	236145	244938	391	140	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:39.508
e2d7c083-c438-492e-b1d6-f903b5221f79	1.4.8	t	GaelicGoldNLC	Gaelic Gold	\N	SLOTS	\N	\N	\N	1	nolimit	0	\N	active	482065	341308	783	270	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:39.508
693f7c86-8869-4d94-8910-e821504285ef	1.0.205	t	KillEmAllNLC	Kill Em All	\N	SLOTS	\N	\N	\N	1	nolimit	0	\N	active	240530	183864	570	205	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629645
ca062ce1-57d5-4049-9aab-3f7422793f58	1.0.90	t	MunchiesNLC	Munchies	\N	SLOTS	\N	\N	\N	1	nolimit	0	\N	active	296200	254914	662	241	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:36.716
5dd7b6c0-8821-4b90-8833-e57f675d487a	1.2.24	t	NineToFiveNLC	Nine To Five	\N	SLOTS	\N	\N	\N	1	nolimit	0	\N	active	399165	460432	679	245	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629645
1c510a0b-8834-4278-a96a-bc11571d0264	1.2.84	t	SanQuentinNLC	San Quentin	\N	SLOTS	\N	\N	\N	1	nolimit	0	\N	active	335075	306216	539	180	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:12:56.344521
2107a5aa-8f1c-4b63-888e-91431d7fdc1f	1.2.56	t	SerialNLC	Serial	\N	SLOTS	\N	\N	\N	1	nolimit	0	\N	active	381715	494254	556	199	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629645
957dd396-db1c-4a7d-97d5-2cbea2ce56f3	1	t	CashOrNothingRTG	Cash Or Nothing	\N	SLOTS	\N	\N	\N	2	redtiger	0	\N	active	287774	379793	426	140	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-30 20:52:08.482306
31dab407-ff0e-4506-9194-a8fa5cd3ae2d	1.0.201	t	TheCryptNLC	The Crypt	\N	SLOTS	\N	\N	\N	1	nolimit	0	\N	active	219045	227840	455	175	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:39.508
98c1a8cd-1960-43aa-a768-f3f45ed7f0a1	1.2.14	t	TheRaveNLC	The Rave	\N	SLOTS	\N	\N	\N	1	nolimit	0	\N	active	188725	180633	597	235	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:35.536
ovoCZ25IQt52cwsArngUz	1.31.1	t	ChaosCrew3HS	Chaos Crew 3	\N	SLOTS	\N	\N	https://static-live.hacksawgaming.com/1867/1.0.0/index.html?language=en&channel=desktop&gameid=1867&mode=2&token=demo&lobbyurl=&env=https://rgs-demo.hacksawgaming.com/api&alwaysredirect=true	1	hacksaw	0	\N	active	406345	337745	614	218	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	"\\"1867\\""	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:35.536
9c7d0cb7-cd65-445a-af48-cfc84ef40e3d	1	t	WildChapoRG	Wild Chapo	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	447760	440384	327	120	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629645
0b5fafe8-59c4-4b58-8bd4-7cab65dc73ce	1.1.32	t	WalkofShameNLC	Walk of Shame	\N	SLOTS	\N	\N	\N	1	nolimit	0	\N	active	181905	211270	647	225	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629645
MyQ9JXe2KI83EL1hoxppgDhP0eZSgo2E	1	t	ConquerBabylonRG	Conquer Babylon	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	297930	178350	719	241	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:09:13.994823
6534e65a-8268-4ae5-b1d4-0928c7cdb966	1	t	ChipSpinRG	Chip Spin	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	294835	260651	599	218	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:09:17.827349
8b9a8f61-6941-4452-bb51-20532d55a753	1	t	HeliosFuryRG	Helios Fury	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	145305	198728	646	213	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629645
1cba55c7-e6fb-4626-8bcb-25709496041f	1	t	AttilaTheHunRG	Attila The Hun	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	308690	407252	729	285	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:39.508
3eddc8b4-bbc8-414e-838e-64b92ca862fc	1	t	SpaceCatKA	Space Cat	\N	FISH	\N	\N	\N	1	kickass	0	\N	active	712075	709537	978	340	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	"{\\"bet\\":\\"0.01, 0.02, 0.05, 0.10, 0.20\\",\\"bids\\":\\"299\\",\\"shopId\\":\\"1\\",\\"statIn\\":59.8,\\"statOut\\":47.4,\\"gamebank\\":\\"fish\\",\\"vipLevel\\":\\"5\\",\\"createdAt\\":\\"2021-09-08 03:00:25\\",\\"rtpStatIn\\":\\"\\",\\"updatedAt\\":\\"2021-09-08 03:00:25\\",\\"currentRtp\\":\\"\\",\\"originalId\\":\\"1053\\",\\"popularity\\":\\"9\\",\\"rtpStatOut\\":\\"\\",\\"denomination\\":\\"1.00\\"}"	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:35.536
dcaee4d4-1542-4a37-b6a4-7b527b727e30	1	t	FlyCatsRG	Fly Cats	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	266175	198307	531	172	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:39.508
0a85d90f-8d97-42ce-94be-c99e7cad0d4b	1	t	BassBossRTG	Bass Boss	\N	SLOTS	\N	\N	\N	1	redtiger	0	\N	active	161060	212506	439	165	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:39.508
p7Duo6vBrFwcpKf9TUR6n	1.42.2	t	LePharaohHS	Le Pharaoh	\N	SLOTS	\N	\N	https://static-live.hacksawgaming.com/1562/1.0.0/index.html?language=en&channel=desktop&gameid=1562&mode=2&token=demo&lobbyurl=&env=https://rgs-demo.hacksawgaming.com/api&alwaysredirect=true	1	hacksaw	0	\N	active	440855	334817	539	200	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	"\\"1562\\""	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629
24af10d0-f32d-4535-8a96-894849205483	1	t	IronBankRG	Iron Bank	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	289995	500856	603	186	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629645
XdGEgtQmOuN3bsUR1c7qf	1.34.0	t	TheBoweryBoysHS	The Bowery Boys	\N	SLOTS	\N	\N	https://static-live.hacksawgaming.com/1135/1.34.0/index.html?language=en&channel=desktop&gameid=1135&mode=2&token=demo&lobbyurl=&env=https://rgs-demo.hacksawgaming.com/api&alwaysredirect=true	1	hacksaw	0	\N	active	143970	130886	583	208	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	"\\"1135\\""	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629645
ebcf9a0d-f534-43a6-b942-174f3968c0f6	1	t	BlazingClustersRTG	Blazing Clusters	\N	SLOTS	\N	\N	\N	5	redtiger	0	\N	active	302895	281192	504	165	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:39.508
0677780f-f81c-42c5-8633-f48a7c83b326	1	t	Bookof99RG	Book of 99	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	248395	256532	632	244	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629645
ryeKN4Z6qr8Np0lFqWz2o	1.36.0	t	DorkUnitHS	Dork Unit	\N	SLOTS	\N	\N	https://static-live.hacksawgaming.com/1172/1.36.0/index.html?language=en&channel=desktop&gameid=1172&mode=2&token=demo&lobbyurl=&env=https://rgs-demo.hacksawgaming.com/api&alwaysredirect=true	1	hacksaw	0	\N	active	232610	233767	507	186	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	"\\"1172\\""	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:39.508
n0UvDACYI3qiFuIVJJaZo	1.19.1	t	LeBanditHS	Le Bandit	\N	SLOTS	\N	\N	https://static-live.hacksawgaming.com/1309/1.0.0/index.html?language=en&channel=desktop&gameid=1309&mode=2&token=demo&lobbyurl=&env=https://rgs-demo.hacksawgaming.com/api&alwaysredirect=true	1	hacksaw	0	\N	active	165075	105710	445	145	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	"\\"1309\\""	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:38.111
21e6df43-4bc7-47a3-945c-135f6e73f642	1	t	777StrikeRTG	777 Strike	\N	SLOTS	\N	\N	\N	1	redtiger	0	\N	active	527335	350565	992	334	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:39.508
2H7AH5c9AcKvm5IJWMiJN	1.32.0	t	GladiatorLegendsHS	Gladiator Legends	\N	SLOTS	\N	\N	https://static-live.hacksawgaming.com/1160/1.32.0/index.html?language=en&channel=desktop&gameid=1160&mode=2&token=demo&lobbyurl=&env=https://rgs-demo.hacksawgaming.com/api&alwaysredirect=true	1	hacksaw	0	\N	active	368275	330080	676	234	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	"\\"1160\\""	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629645
d9384df6-ed32-4ac8-adeb-3e2908c34c0b	1	t	MoneyTrain2RG	Money Train 2	\N	SLOTS	\N	\N	\N	1	relaxg	0	\N	active	286855	187527	594	191	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629645
ce20e0b2-9177-438b-8c5f-2c2e2388903c	1	t	MegaPyramidRTG	Mega Pyramid	\N	SLOTS	\N	\N	\N	3	redtiger	0	\N	active	280615	188446	568	186	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629645
1uGO8c0d7rKj0O26SIVtL	1.29.1	t	ZeZeusHS	Ze Zeus	\N	SLOTS	\N	\N	https://static-live.hacksawgaming.com/1508/1.0.0/index.html?language=en&channel=desktop&gameid=1508&mode=2&token=demo&lobbyurl=&env=https://rgs-demo.hacksawgaming.com/api&alwaysredirect=true	1	hacksaw	0	\N	active	200385	152024	453	142	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	"\\"1508\\""	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:40.629645
ea085226-0abb-4a2f-968a-e7d7c0fdb812	1	t	BugsysBarRTG	Bugsys Bar	\N	SLOTS	\N	\N	\N	3	redtiger	0	\N	active	383310	356159	531	179	0	0	"{\\"base\\":{}}"	{""}	2026-01-23 14:11:01.865	100	100000	f	\N	\N	\N	\N	\N	\N	f	2026-01-23 14:11:01.865	2026-01-28 19:13:35.536
\.


--
-- Data for Name: operator_daily_stats; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.operator_daily_stats (operator_id, date, total_turnover_credits, total_payout_credits, ggr_gross_credits, ggr_real_credits, ggr_bonus_credits, beginning_bank_balance, ending_bank_balance, total_fiat_cash_in_cents, total_bets, created_at, updated_at) FROM stdin;
xsygS7w3rf4fCyhouse	2026-01-30 00:00:00	0	0	0	0	0	999574575	999574575	0	3	2026-01-30 20:51:48.791304	2026-01-30 20:52:08.482306
xsygS7w3rf4fCyhouse	2026-02-02 00:00:00	200	0	200	200	0	999574575	999574775	0	2	2026-02-02 23:11:15.187058	2026-02-02 23:44:03.948795
\.


--
-- Data for Name: operators; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.operators (id, name, slug, ggr_share_percent, loyalty_contribution_percent, weekly_turnover_credits, weekly_payout_credits, weekly_net_ggr_credits, weekly_ggr_bonus_credits, weekly_ggr_real_credits, total_loyalty_contribution_cents, current_bank_credit_balance, total_credits_issued_from_bank, lifetime_gross_cash_in_cents, total_discounts_granted_cents, current_player_liability_credits, emergency_stop, price_level, prestige, balance, is_active, city, created_at, updated_at) FROM stdin;
xsygS7w3rf4fCyhouse	House	house	15.00	5.00	19185681	17874816	1310865	6056	1304809	0	999574775	1736090	1292200	0	425225	f	0	0	0	t	\N	2026-01-23 14:01:19.026544	2026-02-02 23:44:03.948795
\.


--
-- Data for Name: permissions; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.permissions (id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.products (id, title, price_in_cents, amount_to_receive_in_credits, bonus_total_in_credits, total_discount_in_cents, bonus_spins, best_value, url, is_active, created_at, updated_at, operator_id) FROM stdin;
7RcbkUYRyH4uNbwCqzyPJ	Package One	200	250	50	50	1	f	/images/games/coins_buyitem_1.png	t	2026-01-07 16:08:34.799	2026-01-16 17:22:55.714	xsygS7w3rf4fCyhouse
BEw5DI7cCkJR8NGUtXHMv	Package Three	1000	1200	200	200	3	f	/images/games/coins_buyitem_2.png	t	2026-01-07 16:08:34.799	2026-01-16 17:22:55.794	xsygS7w3rf4fCyhouse
Vvw8CUb9vBNG2wUlMWQMl	Package Two	500	600	100	100	2	f	/images/games/coins_buyitem_3.png	t	2026-01-07 16:08:34.799	2026-01-16 17:22:55.836	xsygS7w3rf4fCyhouse
wSwIMiyaeleSv6uW0TJ3P	Package Four	4000	5000	0	1000	0	t	/images/games/coins_buyitem_3.png	t	2026-01-07 16:08:34.799	2026-01-16 17:22:55.878	xsygS7w3rf4fCyhouse
\.


--
-- Data for Name: redtiger_settings; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.redtiger_settings (id, game_id, game_name, success, raw_data, user_id, user_token, user_session_id, user_can_gamble, user_country, user_casino, user_currency_code, user_currency_symbol, user_server_time, user_balance_cash, user_balance_free_bets, user_balance_bonus, user_stakes_default_index, user_stakes_last_index, game_cols, game_rows, game_pays_type, game_version, game_volatility_index, game_rtp_default, game_has_gamble, game_has_feature_buy, launcher_version, user_bonuses, user_autoplay, game_lines, game_tiles, game_features, game_multiplier_sequence, created_at, response) FROM stdin;
\.


--
-- Data for Name: sessions; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.sessions (id, expires_at, token, created_at, updated_at, ip_address, user_agent, operator_id, user_id) FROM stdin;
hGdMyRHxsPxSapPTvBPCmtwsZa7UEGrz	2026-02-06 19:45:27.996	4OAIa4DewXyxljiPuoQwDwDz1ALUg4qI	2026-01-30 19:45:27.996	2026-01-30 19:45:27.996		Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	\N	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4
TYcwGNG1ebeSzd84HjBXoiWp6mkhfDFf	2026-02-09 01:21:32.639	JVHaQlGQzO9YEfxJ56W50dYrg2graxE9	2026-02-02 01:21:32.639	2026-02-02 01:21:32.639		Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	\N	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4
frcIydmWKRO1A2aKpb6hOo788F92sI2R	2026-02-09 11:46:20.316	e90qLROOSFEAZYZcQmgoFZc9U2GiEhP2	2026-02-02 11:46:20.316	2026-02-02 11:46:20.316		Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	\N	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4
B794EFX7R6k4bQU5TZ8ZBBkv9FIj8rjN	2026-02-09 17:02:37.585	R1veyHUKN62zkRbFisMWjRL6QUtzsUHU	2026-02-02 17:02:37.585	2026-02-02 17:02:37.585		Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	\N	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4
QgjlfbyUzR2YmBZYcECKIRWteEUH5B1A	2026-02-09 17:12:14.594	uXL26NLPhzR8qItjUW9v7rauVZe79AhE	2026-02-02 17:12:14.594	2026-02-02 17:12:14.594		Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36	\N	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4
\.


--
-- Data for Name: spin_logs; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.spin_logs (id, game_id, provider, bet_amount, win_amount, multiplier, user_id, response, created_at, updated_at, game_name) FROM stdin;
md9i28dlceo4z6x00pympmyc	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	230.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"wfwpc\\",\\"jackpotWin\\":null,\\"roundId\\":\\"27552083\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"230\\",\\"wc\\":\\"0\\",\\"awa\\":\\"230\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"30\\",\\"symbol\\":\\"7\\",\\"mask\\":\\"000010001100011000000000000000\\",\\"count\\":\\"5\\"}},{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"200\\",\\"symbol\\":\\"9\\",\\"mask\\":\\"000000100001100011100010000000\\",\\"count\\":\\"7\\"}},{\\"at\\":\\"orbValues\\",\\"data\\":{\\"red\\":\\"12\\",\\"blue\\":\\"2\\"}},{\\"at\\":\\"remove\\",\\"data\\":{\\"mask\\":\\"000010101101111011100010000000\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"23\\",\\"13\\",\\"35\\",\\"10\\",\\"12\\"],\\"grid\\":\\"-.20)-/)1+//-11//-111)-+121,+).*\\"}},{\\"et\\":2,\\"etn\\":\\"collapse\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"230\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"grid\\":\\"-.2*2*,)+0),-0)),-0)-)-++21,+).*\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499900\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T02:20:49Z\\"}"	2026-01-30 02:20:51.223719	2026-01-30 02:20:51.223719	Lobby
r4lgm6drjb4itiae1nx53hqp	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"27615970\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"58\\",\\"15\\",\\"30\\",\\"2\\",\\"28\\"],\\"grid\\":\\"-.111-021,-))+2,.)+0,.)+)//-))*1\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499900\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T02:24:24Z\\"}"	2026-01-30 02:24:26.35541	2026-01-30 02:24:26.35541	Lobby
izc3f0bhrk1ekyg0a92zf64l	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	90.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"wfwpc\\",\\"jackpotWin\\":null,\\"roundId\\":\\"29320602\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"80\\",\\"wc\\":\\"0\\",\\"awa\\":\\"80\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"30\\",\\"symbol\\":\\"1\\",\\"mask\\":\\"000000100001100011000011000000\\",\\"count\\":\\"7\\"}},{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"50\\",\\"symbol\\":\\"9\\",\\"mask\\":\\"000000000000000000010001100011\\",\\"count\\":\\"5\\"}},{\\"at\\":\\"orbValues\\",\\"data\\":{\\"red\\":\\"12\\",\\"blue\\":\\"2\\"}},{\\"at\\":\\"remove\\",\\"data\\":{\\"mask\\":\\"000000100001100011010010100011\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"25\\",\\"30\\",\\"38\\",\\"34\\",\\"39\\"],\\"grid\\":\\"-.-,1,--)102-))02,)),1,1)31,-.11\\"}},{\\"et\\":2,\\"etn\\":\\"collapse\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"10\\",\\"wc\\":\\"0\\",\\"awa\\":\\"90\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"10\\",\\"symbol\\":\\"4\\",\\"mask\\":\\"000000000001000110001000010000\\",\\"count\\":\\"5\\"}},{\\"at\\":\\"orbValues\\",\\"data\\":{\\"red\\":\\"17\\",\\"blue\\":\\"3\\"}},{\\"at\\":\\"remove\\",\\"data\\":{\\"mask\\":\\"000000000001000110001000010000\\"}}],\\"reelSet\\":\\"default\\",\\"grid\\":\\"-.-2)0*-/+,*-,10-,,10-,11,2,-.32\\"}},{\\"et\\":2,\\"etn\\":\\"collapse\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"90\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"grid\\":\\"-.21)0*22+,*)210--/10--11,2--.32\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499900\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T04:13:16Z\\"}"	2026-01-30 04:13:18.744479	2026-01-30 04:13:18.744479	Lobby
e0gfjkneyrnm1pixi7p3bmgw	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"30515807\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"48\\",\\"10\\",\\"37\\",\\"9\\",\\"28\\"],\\"grid\\":\\"-.1*1)01+1-))01/.*0)/.+1)1/,1)21\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499800\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T05:37:49Z\\"}"	2026-01-30 05:37:51.550736	2026-01-30 05:37:51.550736	Lobby
i8dr1fjctojixngbxgzb9woj	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"30996127\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"51\\",\\"10\\",\\"55\\",\\"28\\",\\"18\\"],\\"grid\\":\\"-.**+2*++,0.,0-*,-0.-2.1/-2/1002\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499800\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:08:57Z\\"}"	2026-01-30 06:09:10.093108	2026-01-30 06:09:10.093108	Lobby
zvumt60i5y3a829hfk9qbjqn	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"30997150\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"31\\",\\"25\\",\\"60\\",\\"27\\",\\"13\\"],\\"grid\\":\\"-.*10-/*212/0220))//*1,,0-*,,0-*\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499600\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:09:01Z\\"}"	2026-01-30 06:09:10.093108	2026-01-30 06:09:10.093108	Lobby
zca9r9x1fza49u29yfnc3w2f	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31551562\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"211\\",\\"193\\",\\"157\\",\\"2\\",\\"111\\",\\"65\\"],\\"grid\\":\\".-+)---0+,4*/*1*)*)-).)+2-,*.1).\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499800\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:44:17Z\\"}"	2026-01-30 06:44:48.956544	2026-01-30 06:44:48.956544	Lobby
us5pop17qbhuj825e1d66tks	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31560003\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"203\\",\\"74\\",\\"151\\",\\"46\\",\\"8\\",\\"214\\"],\\"grid\\":\\".-,/)/12(/-,.1+/2*.1+*)400/1)00(\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499600\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:44:48Z\\"}"	2026-01-30 06:44:48.956544	2026-01-30 06:44:48.956544	Lobby
cmztkfcqg2vc2nb9066jl5p9	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31585901\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"213\\",\\"13\\",\\"103\\",\\"107\\",\\"54\\",\\"32\\"],\\"grid\\":\\".-1.-++.))---,,*3*,/)12,00+,2.)+\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499400\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:46:18Z\\"}"	2026-01-30 06:46:48.701424	2026-01-30 06:46:48.701424	Lobby
i0gcsp1ijsllnfi79p1py7ly	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31602529\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"188\\",\\"68\\",\\"128\\",\\"171\\",\\"22\\",\\"153\\"],\\"grid\\":\\".-+./-*--*-..,(*+*0+,11-210,-,**\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499800\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:47:15Z\\"}"	2026-01-30 06:47:18.708615	2026-01-30 06:47:18.708615	Lobby
g4n54lfkftz8uyn2l8x0m0ft	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31603427\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"214\\",\\"142\\",\\"91\\",\\"181\\",\\"159\\",\\"85\\"],\\"grid\\":\\".-)2/.,1,1).*1)**.*,+..*/+0,0/-1\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499600\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:47:18Z\\"}"	2026-01-30 06:47:48.710814	2026-01-30 06:47:48.710814	Lobby
xmemrbkelal32qk54tfov67a	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	280.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"wfwpc\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31605270\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"highlight\\",\\"data\\":{\\"mask\\":\\"000000111000000000000000000000\\"}},{\\"at\\":\\"stick\\",\\"data\\":{\\"mask\\":\\"000000111000000000000000000000\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"207\\",\\"139\\",\\"42\\",\\"68\\",\\"48\\",\\"183\\"],\\"grid\\":\\".-/1*/,2***-1,,-2*1.02+*-++1*0)1\\"}},{\\"et\\":2,\\"etn\\":\\"respin\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"highlight\\",\\"data\\":{\\"mask\\":\\"000000000000000000010000101000\\"}},{\\"at\\":\\"stick\\",\\"data\\":{\\"mask\\":\\"000000000000000000010000101000\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"210\\",\\"90\\",\\"71\\",\\"126\\",\\"142\\",\\"172\\"],\\"grid\\":\\".-0.-+0/***0+2+1+++,1)/-/,)+).-0\\"}},{\\"et\\":2,\\"etn\\":\\"respin\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"highlight\\",\\"data\\":{\\"mask\\":\\"010000000000001100000000000000\\"}},{\\"at\\":\\"stick\\",\\"data\\":{\\"mask\\":\\"010000000000001100000000000000\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"174\\",\\"103\\",\\"178\\",\\"50\\",\\"185\\",\\"183\\"],\\"grid\\":\\".-)*-0)2***+2,0,()..-))1/+)*)*-1\\"}},{\\"et\\":2,\\"etn\\":\\"respin\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"highlight\\",\\"data\\":{\\"mask\\":\\"000100000000000000000000000000\\"}},{\\"at\\":\\"stick\\",\\"data\\":{\\"mask\\":\\"000100000000000000000000000000\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"14\\",\\"91\\",\\"53\\",\\"124\\",\\"29\\",\\"212\\"],\\"grid\\":\\".-0*,*20***..20)(),2))-0,1).)+01\\"}},{\\"et\\":2,\\"etn\\":\\"respin\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"highlight\\",\\"data\\":{\\"mask\\":\\"000000000000010000000000010110\\"}},{\\"at\\":\\"stick\\",\\"data\\":{\\"mask\\":\\"000000000000010000000000010110\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"49\\",\\"89\\",\\"117\\",\\"40\\",\\"222\\",\\"33\\"],\\"grid\\":\\".-)*(*2,***/2/-*()(00)-*.+)))))-\\"}},{\\"et\\":2,\\"etn\\":\\"respin\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"highlight\\",\\"data\\":{\\"mask\\":\\"100000000000000000000110000000\\"}},{\\"at\\":\\"stick\\",\\"data\\":{\\"mask\\":\\"100000000000000000000110000000\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"27\\",\\"156\\",\\"176\\",\\"14\\",\\"211\\",\\"70\\"],\\"grid\\":\\".-**)*-)***+.),*()00-)-))+)))))/\\"}},{\\"et\\":2,\\"etn\\":\\"respin\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"280\\",\\"wc\\":\\"0\\",\\"awa\\":\\"280\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"20\\",\\"symbol\\":\\"2\\",\\"mask\\":\\"000000111000000000000000000000\\",\\"count\\":\\"3\\"}},{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"60\\",\\"symbol\\":\\"1\\",\\"mask\\":\\"000000000000000000000000111110\\",\\"count\\":\\"5\\"}},{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"20\\",\\"symbol\\":\\"2\\",\\"mask\\":\\"000000101000010000000000000000\\",\\"count\\":\\"3\\"}},{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"40\\",\\"symbol\\":\\"2\\",\\"mask\\":\\"010100101000000000000000000000\\",\\"count\\":\\"4\\"}},{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"60\\",\\"symbol\\":\\"1\\",\\"mask\\":\\"000000000000000000010100101010\\",\\"count\\":\\"5\\"}},{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"20\\",\\"symbol\\":\\"2\\",\\"mask\\":\\"100000010000001000000000000000\\",\\"count\\":\\"3\\"}},{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"60\\",\\"symbol\\":\\"1\\",\\"mask\\":\\"000000000000001100010010100000\\",\\"count\\":\\"5\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"32\\",\\"224\\",\\"61\\",\\"126\\",\\"56\\",\\"111\\"],\\"grid\\":\\".-**4*,2***0020*()),,)))),)))))0\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499400\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:47:25Z\\"}"	2026-01-30 06:47:48.710814	2026-01-30 06:47:48.710814	Lobby
qcv4hv8i520f0sc2hfcnz9to	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31682983\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"74\\",\\"75\\",\\"34\\",\\"157\\",\\"209\\",\\"70\\"],\\"grid\\":\\".-+/*)1)0/-./))*3--0)12,.+,,*.0/\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499800\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:52:11Z\\"}"	2026-01-30 06:52:13.738755	2026-01-30 06:52:13.738755	Lobby
mce98zoakffbbbxnnbu858hg	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	460.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"wfwpc\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31683875\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"highlight\\",\\"data\\":{\\"mask\\":\\"000000000000001000010000101000\\"}},{\\"at\\":\\"stick\\",\\"data\\":{\\"mask\\":\\"000010000000001000010000101000\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"122\\",\\"207\\",\\"178\\",\\"48\\",\\"12\\",\\"150\\"],\\"grid\\":\\".-,+-*3+(1-+,++*(012+-)+1--)-),,\\"}},{\\"et\\":2,\\"etn\\":\\"respin\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"highlight\\",\\"data\\":{\\"mask\\":\\"000000000000100100000000000000\\"}},{\\"at\\":\\"stick\\",\\"data\\":{\\"mask\\":\\"000000000000100100000000000000\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"49\\",\\"104\\",\\"97\\",\\"127\\",\\"112\\",\\"94\\"],\\"grid\\":\\".-),+031+,1+),-1(-200-*.))-)-*+2\\"}},{\\"et\\":2,\\"etn\\":\\"respin\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"highlight\\",\\"data\\":{\\"mask\\":\\"000000000000000000000000000100\\"}},{\\"at\\":\\"stick\\",\\"data\\":{\\"mask\\":\\"000000000000000000000000000100\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"173\\",\\"166\\",\\"33\\",\\"62\\",\\"16\\",\\"165\\"],\\"grid\\":\\".-*,))32)2*2,--+(--*0-*)0/-1--/0\\"}},{\\"et\\":2,\\"etn\\":\\"respin\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"460\\",\\"wc\\":\\"0\\",\\"awa\\":\\"460\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"20\\",\\"symbol\\":\\"5\\",\\"mask\\":\\"000000000000101000010000000000\\",\\"count\\":\\"3\\"}},{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"20\\",\\"symbol\\":\\"5\\",\\"mask\\":\\"000000000000000000010000101000\\",\\"count\\":\\"3\\"}},{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"40\\",\\"symbol\\":\\"5\\",\\"mask\\":\\"000000000000100000010000001100\\",\\"count\\":\\"4\\"}},{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"40\\",\\"symbol\\":\\"5\\",\\"mask\\":\\"000000000000001100010000100000\\",\\"count\\":\\"4\\"}},{\\"at\\":\\"activator\\",\\"data\\":{\\"p\\":\\"4\\"}},{\\"at\\":\\"replace\\",\\"data\\":{\\"g\\":\\".-**1*3,0.+).0<,;;00);0/)1;*;;/2\\"}},{\\"at\\":\\"cashWin\\",\\"data\\":{\\"w\\":\\"340\\",\\"h\\":\\"000000000000101100010000101100\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"162\\",\\"144\\",\\"225\\",\\"113\\",\\"211\\",\\"55\\"],\\"grid\\":\\".-**1*3,0.+).0-,(-00)-0/)1-*--/2\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499600\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:52:14Z\\"}"	2026-01-30 06:52:16.970497	2026-01-30 06:52:16.970497	Lobby
dogq4zzjgqsps6n2uh5sixkx	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31690612\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"166\\",\\"142\\",\\"213\\",\\"61\\",\\"65\\",\\"72\\"],\\"grid\\":\\".-421),0.1+3++0*+2//2.2*.-1,-),,\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499860\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:52:39Z\\"}"	2026-01-30 06:52:41.117678	2026-01-30 06:52:41.117678	Lobby
e8cyzhhz54qtv1eapxyycdf8	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	220.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"wfwpc\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31691362\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"highlight\\",\\"data\\":{\\"mask\\":\\"000000000000010000111000101000\\"}},{\\"at\\":\\"stick\\",\\"data\\":{\\"mask\\":\\"000000000000010000111000101000\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"227\\",\\"78\\",\\"170\\",\\"128\\",\\"40\\",\\"134\\"],\\"grid\\":\\".-)1++*)0,--0,,,-.)/,2,*)/2+2**1\\"}},{\\"et\\":2,\\"etn\\":\\"respin\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"220\\",\\"wc\\":\\"0\\",\\"awa\\":\\"220\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"20\\",\\"symbol\\":\\"4\\",\\"mask\\":\\"000000000000010000101000000000\\",\\"count\\":\\"3\\"}},{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"200\\",\\"symbol\\":\\"10\\",\\"mask\\":\\"000000000000000000010000101000\\",\\"count\\":\\"3\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"63\\",\\"184\\",\\"226\\",\\"96\\",\\"137\\",\\"179\\"],\\"grid\\":\\".-0/+2/2+*+2-,+,00-0,2,+0*2.2+02\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499660\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:52:41Z\\"}"	2026-01-30 06:52:43.758726	2026-01-30 06:52:43.758726	Lobby
zwd7tamcqldr9pdvvgl5q8x6	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31693837\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"63\\",\\"40\\",\\"16\\",\\"105\\",\\"58\\",\\"136\\"],\\"grid\\":\\".-0+),)/+*)00/+1(+,1/,--*)-*+*//\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499680\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:52:50Z\\"}"	2026-01-30 06:52:52.403749	2026-01-30 06:52:52.403749	Lobby
zyll61zfdes7g8zjmfuhfaxi	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	100.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"wfwpc\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31694321\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"highlight\\",\\"data\\":{\\"mask\\":\\"000000000000100000010000001000\\"}},{\\"at\\":\\"stick\\",\\"data\\":{\\"mask\\":\\"000000000000100000010000001000\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"103\\",\\"112\\",\\"42\\",\\"17\\",\\"54\\",\\"153\\"],\\"grid\\":\\".-/-*)+-,0*--,*+2,,+0(++01)**/)*\\"}},{\\"et\\":2,\\"etn\\":\\"respin\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"highlight\\",\\"data\\":{\\"mask\\":\\"000000100000011000001000000000\\"}},{\\"at\\":\\"stick\\",\\"data\\":{\\"mask\\":\\"000000100000011000001000000000\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"37\\",\\"99\\",\\"181\\",\\"88\\",\\"118\\",\\"144\\"],\\"grid\\":\\".--*).--/+-*)-*/*)10*(/1+//**,-,\\"}},{\\"et\\":2,\\"etn\\":\\"respin\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"100\\",\\"wc\\":\\"0\\",\\"awa\\":\\"100\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"20\\",\\"symbol\\":\\"2\\",\\"mask\\":\\"000000000000101000010000000000\\",\\"count\\":\\"3\\"}},{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"60\\",\\"symbol\\":\\"7\\",\\"mask\\":\\"000000100000010000001000000000\\",\\"count\\":\\"3\\"}},{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"20\\",\\"symbol\\":\\"2\\",\\"mask\\":\\"000000000000100000010000001000\\",\\"count\\":\\"3\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"216\\",\\"37\\",\\"103\\",\\"167\\",\\"136\\",\\"148\\"],\\"grid\\":\\".-).-*,,/+-0/0*/*+-+,(/0-+/**-02\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499480\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:52:52Z\\"}"	2026-01-30 06:52:52.403749	2026-01-30 06:52:52.403749	Lobby
to8oitmdpgqpdopv8piexx86	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31696373\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"217\\",\\"226\\",\\"213\\",\\"96\\",\\"195\\",\\"85\\"],\\"grid\\":\\".-+,12010.+221,-+0-,/,2+.+++-+01\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499380\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:52:58Z\\"}"	2026-01-30 06:53:00.875009	2026-01-30 06:53:00.875009	Lobby
wpns84sdfvv9t2qr11oh2b6x	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31696886\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"195\\",\\"6\\",\\"108\\",\\"164\\",\\"205\\",\\"25\\"],\\"grid\\":\\".--/+1/+2*/,/10*.),/,1)*01+,-311\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499180\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:53:00Z\\"}"	2026-01-30 06:53:00.875009	2026-01-30 06:53:00.875009	Lobby
yk1ha6q794o0wjvlw21gsji2	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	120.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"wfwpc\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31697409\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"highlight\\",\\"data\\":{\\"mask\\":\\"000000000000000000000000111000\\"}},{\\"at\\":\\"stick\\",\\"data\\":{\\"mask\\":\\"000000000000000000000000111000\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"79\\",\\"14\\",\\"184\\",\\"61\\",\\"27\\",\\"199\\"],\\"grid\\":\\".-/)/)+-**-)-,*1-220/,)*.,-(-),-\\"}},{\\"et\\":2,\\"etn\\":\\"respin\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"highlight\\",\\"data\\":{\\"mask\\":\\"000000000000000000101000000000\\"}},{\\"at\\":\\"stick\\",\\"data\\":{\\"mask\\":\\"000000000000000000101000000000\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"92\\",\\"135\\",\\"48\\",\\"109\\",\\"1\\",\\"125\\"],\\"grid\\":\\".-**-*..+.-,)1-,-.,+0+0,11-(-*)1\\"}},{\\"et\\":2,\\"etn\\":\\"respin\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"120\\",\\"wc\\":\\"0\\",\\"awa\\":\\"120\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"20\\",\\"symbol\\":\\"5\\",\\"mask\\":\\"000000000000000000000000111000\\",\\"count\\":\\"3\\"}},{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"100\\",\\"symbol\\":\\"8\\",\\"mask\\":\\"000000000000000000101000010000\\",\\"count\\":\\"3\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"137\\",\\"34\\",\\"158\\",\\"165\\",\\"26\\",\\"211\\"],\\"grid\\":\\".-+,/,*,/2))+0--)*-20.0022-(-+.1\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"498980\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:53:02Z\\"}"	2026-01-30 06:53:04.2985	2026-01-30 06:53:04.2985	Lobby
mcf8h68ksr1cegzyr4lb9aqw	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31699355\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"136\\",\\"148\\",\\"29\\",\\"133\\",\\"112\\",\\"41\\"],\\"grid\\":\\".-,*+//,+/0*)//*0-21-10/)1-1)/+.\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"498900\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:53:08Z\\"}"	2026-01-30 06:53:11.044929	2026-01-30 06:53:11.044929	Lobby
h5biijpb5p3zonnlvkyu63ka	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31699895\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"7\\",\\"77\\",\\"211\\",\\"96\\",\\"32\\",\\"181\\"],\\"grid\\":\\".-)*)2,0,1-20*0,1002),++/,,2++).\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"498700\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:53:10Z\\"}"	2026-01-30 06:53:11.044929	2026-01-30 06:53:11.044929	Lobby
mxonwt2v6qdeso20o8y25f3e	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31700365\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"31\\",\\"222\\",\\"108\\",\\"172\\",\\"208\\",\\"45\\"],\\"grid\\":\\".-(,+.0..,/*1,,+.-/001),-1,,-0.,\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"498500\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:53:12Z\\"}"	2026-01-30 06:53:14.427306	2026-01-30 06:53:14.427306	Lobby
xc3cj9m2sl74fcugtut03xc7	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	20.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"wfwpc\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31700934\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"highlight\\",\\"data\\":{\\"mask\\":\\"000000000000001000010000100000\\"}},{\\"at\\":\\"stick\\",\\"data\\":{\\"mask\\":\\"000000000000001000010000100000\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"195\\",\\"56\\",\\"71\\",\\"119\\",\\"59\\",\\"187\\"],\\"grid\\":\\".--*-+012.+0,,0,+0*1,+/)/2+1)1*2\\"}},{\\"et\\":2,\\"etn\\":\\"respin\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"20\\",\\"wc\\":\\"0\\",\\"awa\\":\\"20\\",\\"awc\\":\\"0\\",\\"c\\":{\\"actions\\":[{\\"at\\":\\"gridwin\\",\\"data\\":{\\"winAmount\\":\\"20\\",\\"symbol\\":\\"3\\",\\"mask\\":\\"000000000000001000010000100000\\",\\"count\\":\\"3\\"}}],\\"reelSet\\":\\"default\\",\\"stops\\":[\\"50\\",\\"97\\",\\"37\\",\\"152\\",\\"62\\",\\"67\\"],\\"grid\\":\\".-+)2+/--,*.*-0*+*,.,+-+,)+/-/+)\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"498300\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:53:14Z\\"}"	2026-01-30 06:53:14.427306	2026-01-30 06:53:14.427306	Lobby
karx4bie1x4w3zge3xwkjw8u	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"31702247\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"199\\",\\"201\\",\\"131\\",\\"133\\",\\"28\\",\\"132\\"],\\"grid\\":\\".-+(1/-**.-*21..)-.)**//,,,1*/,/\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"498120\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-01-30T06:53:18Z\\"}"	2026-01-30 06:53:20.485123	2026-01-30 06:53:20.485123	Lobby
cwcs0zml7eiw37tlqyagst4g	MonstersUnchainedRTG	redtiger	0.20	0.04	1	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"success\\":true,\\"result\\":{\\"transactions\\":{\\"roundId\\":273143855},\\"user\\":{\\"balance\\":{\\"cash\\":{\\"atStart\\":\\"100.00\\",\\"afterBet\\":\\"99.80\\",\\"atEnd\\":\\"99.84\\"},\\"freeBets\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"},\\"bonus\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"},\\"sessionCash\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"},\\"sessionFreeBets\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"}},\\"canGamble\\":false,\\"userId\\":16413213,\\"sessionId\\":\\"0\\",\\"sessionNetPosition\\":\\"-0.16\\",\\"token\\":\\"fbb8210322cb7042bc22dc4d15248c72c4985f521096667434ba45f61167f47bdce8d89eef12dfd9f603114218e7b09baabcc3313253b56786bdce9b17aed7e9\\",\\"bonuses\\":[],\\"tournaments\\":[],\\"vouchers\\":[],\\"messages\\":[],\\"limits\\":{\\"betThresholdTime\\":913},\\"serverTime\\":\\"2026-01-30 07:38:01\\"},\\"game\\":{\\"win\\":{\\"lines\\":\\"0.04\\",\\"total\\":\\"0.04\\"},\\"winsMultipliers\\":{\\"lines\\":\\"0.20\\",\\"total\\":\\"0.20\\"},\\"stake\\":\\"0.20\\",\\"multiplier\\":1,\\"winLines\\":[{\\"index\\":0,\\"start\\":0,\\"length\\":4,\\"tiles\\":[[1,0,0,0,0],[1,0,0,0,0],[0,0,1,0,0],[1,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0]],\\"tile\\":2,\\"multiplier\\":1,\\"amount\\":\\"0.04\\",\\"multipliedAmount\\":\\"0.04\\",\\"ways\\":1}],\\"spinMode\\":\\"Normal\\",\\"progress\\":{\\"spin\\":1,\\"monsters\\":[0,0,0]},\\"screenMask\\":[[1,1,1,0,0],[1,1,1,0,0],[1,1,1,0,0],[1,1,1,0,0],[1,1,1,0,0],[0,0,0,0,0]],\\"scatters\\":[],\\"reelsBuffer\\":[[[1,8,7],[2,3,7,3,2],[6,1,9]],[[9,4,1],[2,3,6,3,3],[4,6,6]],[[1,1,6],[6,4,2,4,8],[1,6,2]],[[1,1,3],[2,8,4,2,4],[3,2,6]],[[6,9,8],[9,3,3,7,6],[4,6,5]],[[5,5,6],[7,2,8,1,3],[7,4,1]]],\\"features\\":[],\\"gameMode\\":0,\\"rngResults\\":[9676179,191,86,105,105,22,29,9517,9728],\\"hasState\\":true},\\"jackpots\\":null,\\"bonusChance\\":null}}"	2026-01-30 07:38:03.253312	2026-01-30 07:38:03.253312	MonstersUnchainedRTG
fmp55k0kcn48q7qv1zjay7ty	f27916a7-e25d-4f3d-bdaf-9fdfe0d16362	nolimit	1.00	0.00	0	qoV6gIIOUtBnRLlXr80IDtzx5ugAWJBR	"{\\"messages\\":[],\\"game\\":{\\"reels\\":[[\\"M5\\",\\"M3\\",\\"L5\\",\\"BA\\",\\"BA\\",\\"BA\\"],[\\"L5\\",\\"M5\\",\\"L5\\",\\"D\\",\\"D\\",\\"DX\\"],[\\"L3\\",\\"L2\\",\\"D\\",\\"D\\",\\"D\\",\\"D\\"],[\\"L5\\",\\"M3\\",\\"L4\\",\\"BA\\",\\"BA\\",\\"BA\\"],[\\"M4\\",\\"L2\\",\\"L1\\",\\"D\\",\\"D\\",\\"D\\"],[\\"L3\\",\\"M3\\",\\"D\\",\\"D\\",\\"D\\",\\"D\\"]],\\"evaluatedArea\\":[[\\"M5\\",\\"M3\\",\\"L5\\",\\"BA\\",\\"BA\\",\\"BA\\"],[\\"L5\\",\\"M5\\",\\"L5\\",\\"D\\",\\"D\\",\\"DX\\"],[\\"L3\\",\\"L2\\",\\"D\\",\\"D\\",\\"D\\",\\"D\\"],[\\"L5\\",\\"M3\\",\\"L4\\",\\"BA\\",\\"BA\\",\\"BA\\"],[\\"M4\\",\\"L2\\",\\"L1\\",\\"D\\",\\"D\\",\\"D\\"],[\\"L3\\",\\"M3\\",\\"D\\",\\"D\\",\\"D\\",\\"D\\"]],\\"betWayWins\\":[],\\"totalSpinWinnings\\":0,\\"accumulatedRoundWin\\":0,\\"playedBetValue\\":1,\\"mode\\":\\"NORMAL\\",\\"nextMode\\":\\"NORMAL\\",\\"wasFeatureBuy\\":false,\\"brokeTheBank\\":false,\\"freespinsTriggeredThisSpin\\":false,\\"freespinsPlayed\\":0,\\"freespinsLeft\\":0,\\"boostedBet\\":false,\\"serverTestInfo\\":{},\\"totalSpinsPlayed\\":1,\\"symbolSizes\\":[[1,1,1,1,1,1],[1,1,1,1,1,1],[1,1,1,1,1,1],[1,1,1,1,1,1],[1,1,1,1,1,1],[1,1,1,1,1,1]],\\"removedSymbols\\":[[\\"M5\\",\\"M3\\",\\"L5\\",\\"BA\\",\\"BA\\",\\"BA\\"],[\\"L5\\",\\"M5\\",\\"L5\\",\\"D\\",\\"D\\",\\"DX\\"],[\\"L3\\",\\"L2\\",\\"D\\",\\"D\\",\\"D\\",\\"D\\"],[\\"L5\\",\\"M3\\",\\"L4\\",\\"BA\\",\\"BA\\",\\"BA\\"],[\\"M4\\",\\"L2\\",\\"L1\\",\\"D\\",\\"D\\",\\"D\\"],[\\"L3\\",\\"M3\\",\\"D\\",\\"D\\",\\"D\\",\\"D\\"]],\\"multiplier\\":1,\\"coinValuesPreviousSpin\\":[[0,0,0,0,0,0],[0,0,0,0,0,0],[0,0,0,0,0,0],[0,0,0,0,0,0],[0,0,0,0,0,0],[0,0,0,0,0,0]],\\"coinValues\\":[[0,0,0,0,0,0],[0,0,0,0,0,0],[0,0,0,0,0,0],[0,0,0,0,0,0],[0,0,0,0,0,0],[0,0,0,0,0,0]],\\"upgradeColumn\\":[false,false,false,false],\\"accumulatedFSRoundWin\\":0,\\"dynamiteHitCoordinates\\":[],\\"necromancerHitCoordinates\\":[],\\"waysWonTotalRound\\":0,\\"beforeFreespinsArea\\":[],\\"scatterCount\\":0,\\"reelsAfterCollapse\\":[],\\"wildMiningTriggered\\":false},\\"features\\":{\\"available\\":[]},\\"remainingFreeSpins\\":0,\\"balances\\":{\\"TOTAL_BALANCE\\":\\"6489\\"},\\"balance\\":\\"6489\\",\\"realityCheck\\":{\\"winnings\\":0},\\"id\\":\\"n044rywffb-1\\",\\"extPlayerKey\\":\\"a4f77fac3f3d193949141360b15a9a5d204225f2fad7a3da970189a8ab2e8ef3b0\\"}"	2026-01-30 16:40:00.435549	2026-01-30 16:40:00.435549	FireInTheHole2NLC
dl9pxr6qtfkbpijq2gw5mra8	CashOrNothingRTG	redtiger	0.20	0.00	1	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	"{\\"success\\":true,\\"result\\":{\\"transactions\\":{\\"roundId\\":273171355},\\"user\\":{\\"balance\\":{\\"cash\\":{\\"atStart\\":\\"100.00\\",\\"afterBet\\":\\"99.80\\",\\"atEnd\\":\\"99.80\\"},\\"freeBets\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"},\\"bonus\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"},\\"sessionCash\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"},\\"sessionFreeBets\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"}},\\"canGamble\\":false,\\"userId\\":16416099,\\"sessionId\\":\\"ceozXSO0eQKtJeDO91JQ1BKq4RzcjK4S\\",\\"sessionNetPosition\\":\\"-0.20\\",\\"token\\":\\"dbb328a0e73e3ad5d3ba3759b1b9d5160fce734577f136a967e0c21910137dde413530f58d6f9ff333998e9a60fd7097be2e0e49b5d562c4f1a4a4fe6c3308c3\\",\\"bonuses\\":[],\\"tournaments\\":[],\\"vouchers\\":[],\\"messages\\":[],\\"limits\\":{\\"betThresholdTime\\":931},\\"serverTime\\":\\"2026-01-30 20:51:46\\"},\\"game\\":{\\"win\\":{\\"lines\\":\\"0.00\\",\\"total\\":\\"0.00\\"},\\"winsMultipliers\\":{\\"lines\\":\\"0.00\\",\\"total\\":\\"0.00\\"},\\"stake\\":\\"0.20\\",\\"multiplier\\":1,\\"winLines\\":[],\\"spinMode\\":\\"Normal\\",\\"scatters\\":[],\\"reelsBuffer\\":[[[1,4,1],[6,4,1],[6,1,1]],[[10,5,8],[5,5,8],[2,8,8]],[[3,1,6],[1,6,1],[3,6,1]],[[8,1,1],[6,2,6],[2,10,7]],[[7,10,2],[7,2,7],[3,4,7]]],\\"features\\":[],\\"gameMode\\":0,\\"rngResults\\":[7651751,10,26,64,3,61,4447,6215250,14150,1770777,2253455,0,1,0,1,1,0,0,0,0,0,0,0,54733,1610616,4824809,7322640,6498],\\"hasState\\":false},\\"jackpots\\":null,\\"bonusChance\\":null}}"	2026-01-30 20:51:48.791304	2026-01-30 20:51:48.791304	CashOrNothingRTG
u3331jpkhur2rxvfv8lg6fuy	CashOrNothingRTG	redtiger	0.20	0.48	1	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	"{\\"success\\":true,\\"result\\":{\\"transactions\\":{\\"roundId\\":273171360},\\"user\\":{\\"balance\\":{\\"cash\\":{\\"atStart\\":\\"99.80\\",\\"afterBet\\":\\"99.60\\",\\"atEnd\\":\\"100.08\\"},\\"freeBets\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"},\\"bonus\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"},\\"sessionCash\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"},\\"sessionFreeBets\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"}},\\"canGamble\\":false,\\"userId\\":16416099,\\"sessionId\\":\\"ceozXSO0eQKtJeDO91JQ1BKq4RzcjK4S\\",\\"sessionNetPosition\\":\\"0.08\\",\\"token\\":\\"dbb328a0e73e3ad5d3ba3759b1b9d5160fce734577f136a967e0c21910137dde413530f58d6f9ff333998e9a60fd7097be2e0e49b5d562c4f1a4a4fe6c3308c3\\",\\"bonuses\\":[],\\"tournaments\\":[],\\"vouchers\\":[],\\"messages\\":[],\\"limits\\":{\\"betThresholdTime\\":938},\\"serverTime\\":\\"2026-01-30 20:51:50\\"},\\"game\\":{\\"win\\":{\\"lines\\":\\"0.48\\",\\"total\\":\\"0.48\\"},\\"winsMultipliers\\":{\\"lines\\":\\"2.40\\",\\"total\\":\\"2.40\\"},\\"stake\\":\\"0.20\\",\\"multiplier\\":1,\\"winLines\\":[{\\"index\\":1,\\"start\\":0,\\"length\\":3,\\"tiles\\":[1,1,1,0,0],\\"tile\\":7,\\"multiplier\\":1,\\"amount\\":\\"0.24\\",\\"multipliedAmount\\":\\"0.24\\"},{\\"index\\":5,\\"start\\":0,\\"length\\":3,\\"tiles\\":[1,1,1,0,0],\\"tile\\":7,\\"multiplier\\":1,\\"amount\\":\\"0.24\\",\\"multipliedAmount\\":\\"0.24\\"}],\\"spinMode\\":\\"Normal\\",\\"scatters\\":[{\\"reel\\":2,\\"index\\":0,\\"tileId\\":10}],\\"cashTiles\\":[{\\"reel\\":2,\\"index\\":0,\\"tileId\\":10,\\"multiplier\\":7,\\"amount\\":\\"1.40\\"}],\\"reelsBuffer\\":[[[1,1,7],[1,7,5],[7,4,7]],[[4,7,1],[6,7,7],[5,4,10]],[[1,4,10],[10,7,1],[5,1,1]],[[5,1,7],[4,4,6],[5,10,10]],[[4,1,5],[4,6,4],[10,10,6]]],\\"features\\":[],\\"gameMode\\":0,\\"rngResults\\":[613211,47,11,20,56,46,7776,9254081,3305541,658793,7441911,8430356,1,0,1,1,1,0,0,1,0,0,0,0,0,2,0,0,6686274,4476268,8286558,4854269,4067433,5733587,146529,3855,3324614,1872701,0,1,1,0,3721633,4012509,8329986],\\"hasState\\":false},\\"jackpots\\":null,\\"bonusChance\\":null}}"	2026-01-30 20:51:52.444547	2026-01-30 20:51:52.444547	CashOrNothingRTG
jvvjc36xpmpnnes5a0cip9hd	CashOrNothingRTG	redtiger	0.20	0.00	1	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	"{\\"success\\":true,\\"result\\":{\\"transactions\\":{\\"roundId\\":273171383},\\"user\\":{\\"balance\\":{\\"cash\\":{\\"atStart\\":\\"100.08\\",\\"afterBet\\":\\"99.88\\",\\"atEnd\\":\\"99.88\\"},\\"freeBets\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"},\\"bonus\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"},\\"sessionCash\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"},\\"sessionFreeBets\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"}},\\"canGamble\\":false,\\"userId\\":16416099,\\"sessionId\\":\\"ceozXSO0eQKtJeDO91JQ1BKq4RzcjK4S\\",\\"sessionNetPosition\\":\\"-0.12\\",\\"token\\":\\"dbb328a0e73e3ad5d3ba3759b1b9d5160fce734577f136a967e0c21910137dde413530f58d6f9ff333998e9a60fd7097be2e0e49b5d562c4f1a4a4fe6c3308c3\\",\\"bonuses\\":[],\\"tournaments\\":[],\\"vouchers\\":[],\\"messages\\":[],\\"limits\\":{\\"betThresholdTime\\":939},\\"serverTime\\":\\"2026-01-30 20:52:06\\"},\\"game\\":{\\"win\\":{\\"lines\\":\\"0.00\\",\\"total\\":\\"0.00\\"},\\"winsMultipliers\\":{\\"lines\\":\\"0.00\\",\\"total\\":\\"0.00\\"},\\"stake\\":\\"0.20\\",\\"multiplier\\":1,\\"winLines\\":[],\\"spinMode\\":\\"Normal\\",\\"scatters\\":[],\\"reelsBuffer\\":[[[6,5,6],[7,5,1],[5,7,10]],[[6,10,10],[5,6,3],[5,1,1]],[[7,3,1],[7,1,1],[3,7,3]],[[10,10,7],[1,3,7],[1,6,5]],[[8,10,3],[1,1,6],[3,1,3]]],\\"features\\":[],\\"gameMode\\":0,\\"rngResults\\":[3698280,69,7,18,13,40,9034,8258163,3549348,7849717,6244171,3927204,1,0,0,0,0,1,0,0,1,0,2,1,0,0,0,0,4993941,666693,1587111,9774733,3799107,4788281,779728,6644],\\"hasState\\":false},\\"jackpots\\":null,\\"bonusChance\\":null}}"	2026-01-30 20:52:08.482306	2026-01-30 20:52:08.482306	CashOrNothingRTG
f5wxjh0nylhunbqk6cd442d6	BlazingClustersRTG	redtiger	0.20	0.00	1	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	"{\\"success\\":true,\\"result\\":{\\"transactions\\":{\\"roundId\\":273304150},\\"user\\":{\\"balance\\":{\\"cash\\":{\\"atStart\\":\\"100.00\\",\\"afterBet\\":\\"99.80\\",\\"atEnd\\":\\"99.80\\"},\\"freeBets\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"},\\"bonus\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"},\\"sessionCash\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"},\\"sessionFreeBets\\":{\\"atStart\\":\\"0.00\\",\\"afterBet\\":\\"0.00\\",\\"atEnd\\":\\"0.00\\"}},\\"canGamble\\":false,\\"userId\\":16429353,\\"sessionId\\":\\"uXL26NLPhzR8qItjUW9v7rauVZe79AhE\\",\\"sessionNetPosition\\":\\"-0.20\\",\\"token\\":\\"1d36be743cd4ff0e2393ee7e1fade6336dbcc302e33d1d403842ac2bacf9acc4097f5d906ae22285266bda99c402cda004df6bd45154d32a08d3b57664ae565c\\",\\"bonuses\\":[],\\"tournaments\\":[],\\"vouchers\\":[],\\"messages\\":[],\\"limits\\":{\\"betThresholdTime\\":929},\\"serverTime\\":\\"2026-02-02 23:11:13\\"},\\"game\\":{\\"win\\":{\\"lines\\":\\"0.00\\",\\"total\\":\\"0.00\\"},\\"winsMultipliers\\":{\\"lines\\":\\"0.00\\",\\"total\\":\\"0.00\\"},\\"stake\\":\\"0.20\\",\\"multiplier\\":1,\\"winLines\\":[],\\"spinMode\\":\\"Normal\\",\\"scatters\\":[],\\"reelsBuffer\\":[[[1],[1,3,3,5,5,4,4],[8]],[[4],[8,8,6,6,4,4,2],[2]],[[9],[5,5,2,2,7,7,9],[9]],[[7],[1,1,5,5,7,7,3],[3]],[[9],[4,4,8,8,9,9,2],[2]],[[5],[7,7,9,9,2,2,9],[9]],[[1],[7,7,8,8,1,1,7],[7]]],\\"features\\":[],\\"gameMode\\":0,\\"rngResults\\":[113421,516,803,731,745,434,1082,78,5288032,62,47,131,167,131,5,81,9715,3502],\\"hasState\\":false},\\"jackpots\\":null,\\"bonusChance\\":null}}"	2026-02-02 23:11:15.187058	2026-02-02 23:11:15.187058	BlazingClustersRTG
lqbz4db2avnup0q53b4okfhz	9b3103e1-da0f-48f3-aa27-3d83d30aece4	hacksaw	0.00	0.00	0	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	"{\\"round\\":{\\"status\\":\\"completed\\",\\"jackpotWin\\":null,\\"roundId\\":\\"34029568\\",\\"possibleActions\\":[],\\"events\\":[{\\"et\\":2,\\"etn\\":\\"reveal\\",\\"en\\":\\"0\\",\\"ba\\":\\"0\\",\\"bc\\":\\"0\\",\\"wa\\":\\"0\\",\\"wc\\":\\"0\\",\\"awa\\":\\"0\\",\\"awc\\":\\"0\\",\\"c\\":{\\"reelSet\\":\\"default\\",\\"stops\\":[\\"181\\",\\"173\\",\\"85\\",\\"140\\",\\"136\\",\\"31\\"],\\"grid\\":\\".--,+-,-212./.+1).-,//)--/-20100\\"}}]},\\"promotionNoLongerAvailable\\":false,\\"promotionWin\\":null,\\"offer\\":null,\\"freeRoundOffer\\":null,\\"statusCode\\":0,\\"statusMessage\\":\\"\\",\\"accountBalance\\":{\\"currencyCode\\":\\"USD\\",\\"balance\\":\\"499800\\",\\"realBalance\\":null,\\"bonusBalance\\":null},\\"statusData\\":null,\\"dialog\\":null,\\"customData\\":null,\\"serverTime\\":\\"2026-02-02T23:44:01Z\\"}"	2026-02-02 23:44:03.948795	2026-02-02 23:44:03.948795	Lobby
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.users (id, created_at, updated_at, is_online, type, is_active, gender, name, surname, caption, username, display_username, email, email_verified, avatar, category, active_wallet_id, last_activity, age, location, xp, vip_level, active_operator_id, status, active_game_session_id, is_bot, is_agent, is_super_agent, parent_agent_id, total_customers, net_customers, net_deposited, total_commission, roles, phone, avatar_url, focused_task_id, prospective_points, permissions, notifications, referral_code) FROM stdin;
CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	2026-01-30 19:45:27.917	2026-02-03 00:26:27.31	f	player	t	unknown	asdf			asdf	asdf	asdf@cashflowcasino.com	t	https://gameui.cashflowcasino.com/public/avatars/avatar-7.webp	\N	ocizukizm24yz767esg2runp	2026-02-03 01:17:52.517	18	Earth, MiddleNowhere	0	140	xsygS7w3rf4fCyhouse	offline	\N	f	f	f	\N	0	0	0	0	{player}	\N	https://gameui.cashflowcasino.com/public/avatars/avatar-7.webp	\N	0	"[]"	"[]"	\N
\.


--
-- Data for Name: verifications; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.verifications (id, identifier, value, expires_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: vip_ranks; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.vip_ranks (id, operator_id, name, icon, min_xp, max_bet, daily_cashback_max, vip_spin_max_amount, levels, created_at, updated_at) FROM stdin;
kuQhI6suH3QmoTgOrxDZd	xsygS7wl82MSXdkyH4N9OOiZzCyhouse	Bronze	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/bronze.png	0	100	2000	500	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Bronze I\\\\\\",\\\\\\"xp\\\\\\":0,\\\\\\"dailyBonusMultiplier\\\\\\":1,\\\\\\"maxBetUnlock\\\\\\":1000,\\\\\\"levelNumber\\\\\\":1},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze II\\\\\\",\\\\\\"xp\\\\\\":200,\\\\\\"dailyBonusMultiplier\\\\\\":1,\\\\\\"maxBetUnlock\\\\\\":1050,\\\\\\"levelNumber\\\\\\":2},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze III\\\\\\",\\\\\\"xp\\\\\\":500,\\\\\\"dailyBonusMultiplier\\\\\\":1,\\\\\\"maxBetUnlock\\\\\\":1100,\\\\\\"levelNumber\\\\\\":3},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze IV\\\\\\",\\\\\\"xp\\\\\\":850,\\\\\\"dailyBonusMultiplier\\\\\\":1,\\\\\\"maxBetUnlock\\\\\\":1150,\\\\\\"levelNumber\\\\\\":4},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze V\\\\\\",\\\\\\"xp\\\\\\":1000,\\\\\\"dailyBonusMultiplier\\\\\\":1,\\\\\\"maxBetUnlock\\\\\\":1200,\\\\\\"levelNumber\\\\\\":5},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze VI\\\\\\",\\\\\\"xp\\\\\\":2000,\\\\\\"dailyBonusMultiplier\\\\\\":1.05,\\\\\\"maxBetUnlock\\\\\\":1250,\\\\\\"levelNumber\\\\\\":6},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze VII\\\\\\",\\\\\\"xp\\\\\\":3000,\\\\\\"dailyBonusMultiplier\\\\\\":1.05,\\\\\\"maxBetUnlock\\\\\\":1300,\\\\\\"levelNumber\\\\\\":7},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze VIII\\\\\\",\\\\\\"xp\\\\\\":3500,\\\\\\"dailyBonusMultiplier\\\\\\":1.05,\\\\\\"maxBetUnlock\\\\\\":1350,\\\\\\"levelNumber\\\\\\":8},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze IX\\\\\\",\\\\\\"xp\\\\\\":4000,\\\\\\"dailyBonusMultiplier\\\\\\":1.05,\\\\\\"maxBetUnlock\\\\\\":1400,\\\\\\"levelNumber\\\\\\":9},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze X\\\\\\",\\\\\\"xp\\\\\\":5000,\\\\\\"dailyBonusMultiplier\\\\\\":1.05,\\\\\\"maxBetUnlock\\\\\\":1450,\\\\\\"levelNumber\\\\\\":10}]\\""	2026-01-16 00:57:45.524	2026-01-16 00:57:45.524
QXCHustEClsfKtOs5Zdi0	xsygS7wl82MSXdkyH4N9OOiZzCyhouse	Silver	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/silver.png	7000	100	5000	1500	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Silver I\\\\\\",\\\\\\"xp\\\\\\":7000,\\\\\\"dailyBonusMultiplier\\\\\\":1.1,\\\\\\"maxBetUnlock\\\\\\":1550,\\\\\\"levelNumber\\\\\\":11},{\\\\\\"levelName\\\\\\":\\\\\\"Silver II\\\\\\",\\\\\\"xp\\\\\\":15000,\\\\\\"dailyBonusMultiplier\\\\\\":1.1,\\\\\\"maxBetUnlock\\\\\\":1650,\\\\\\"levelNumber\\\\\\":12},{\\\\\\"levelName\\\\\\":\\\\\\"Silver III\\\\\\",\\\\\\"xp\\\\\\":25000,\\\\\\"dailyBonusMultiplier\\\\\\":1.1,\\\\\\"maxBetUnlock\\\\\\":1750,\\\\\\"levelNumber\\\\\\":13},{\\\\\\"levelName\\\\\\":\\\\\\"Silver IV\\\\\\",\\\\\\"xp\\\\\\":36000,\\\\\\"dailyBonusMultiplier\\\\\\":1.1,\\\\\\"maxBetUnlock\\\\\\":1850,\\\\\\"levelNumber\\\\\\":14},{\\\\\\"levelName\\\\\\":\\\\\\"Silver V\\\\\\",\\\\\\"xp\\\\\\":48000,\\\\\\"dailyBonusMultiplier\\\\\\":1.1,\\\\\\"maxBetUnlock\\\\\\":1950,\\\\\\"levelNumber\\\\\\":15},{\\\\\\"levelName\\\\\\":\\\\\\"Silver VI\\\\\\",\\\\\\"xp\\\\\\":62000,\\\\\\"dailyBonusMultiplier\\\\\\":1.15,\\\\\\"maxBetUnlock\\\\\\":2050,\\\\\\"levelNumber\\\\\\":16},{\\\\\\"levelName\\\\\\":\\\\\\"Silver VII\\\\\\",\\\\\\"xp\\\\\\":78000,\\\\\\"dailyBonusMultiplier\\\\\\":1.15,\\\\\\"maxBetUnlock\\\\\\":2150,\\\\\\"levelNumber\\\\\\":17},{\\\\\\"levelName\\\\\\":\\\\\\"Silver VIII\\\\\\",\\\\\\"xp\\\\\\":94000,\\\\\\"dailyBonusMultiplier\\\\\\":1.15,\\\\\\"maxBetUnlock\\\\\\":2250,\\\\\\"levelNumber\\\\\\":18},{\\\\\\"levelName\\\\\\":\\\\\\"Silver IX\\\\\\",\\\\\\"xp\\\\\\":112000,\\\\\\"dailyBonusMultiplier\\\\\\":1.15,\\\\\\"maxBetUnlock\\\\\\":2350,\\\\\\"levelNumber\\\\\\":19},{\\\\\\"levelName\\\\\\":\\\\\\"Silver X\\\\\\",\\\\\\"xp\\\\\\":134000,\\\\\\"dailyBonusMultiplier\\\\\\":1.15,\\\\\\"maxBetUnlock\\\\\\":2450,\\\\\\"levelNumber\\\\\\":20}]\\""	2026-01-16 00:57:45.607	2026-01-16 00:57:45.607
ewU2Qei39bULbgH4QGkjX	xsygS7wl82MSXdkyH4N9OOiZzCyhouse	Gold	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/gold.png	158000	100	7500	2000	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Gold I\\\\\\",\\\\\\"xp\\\\\\":158000,\\\\\\"dailyBonusMultiplier\\\\\\":1.25,\\\\\\"maxBetUnlock\\\\\\":2600,\\\\\\"levelNumber\\\\\\":21},{\\\\\\"levelName\\\\\\":\\\\\\"Gold II\\\\\\",\\\\\\"xp\\\\\\":248000,\\\\\\"dailyBonusMultiplier\\\\\\":1.25,\\\\\\"maxBetUnlock\\\\\\":2750,\\\\\\"levelNumber\\\\\\":22},{\\\\\\"levelName\\\\\\":\\\\\\"Gold III\\\\\\",\\\\\\"xp\\\\\\":358000,\\\\\\"dailyBonusMultiplier\\\\\\":1.25,\\\\\\"maxBetUnlock\\\\\\":2900,\\\\\\"levelNumber\\\\\\":23},{\\\\\\"levelName\\\\\\":\\\\\\"Gold IV\\\\\\",\\\\\\"xp\\\\\\":483000,\\\\\\"dailyBonusMultiplier\\\\\\":1.25,\\\\\\"maxBetUnlock\\\\\\":3050,\\\\\\"levelNumber\\\\\\":24},{\\\\\\"levelName\\\\\\":\\\\\\"Gold V\\\\\\",\\\\\\"xp\\\\\\":623000,\\\\\\"dailyBonusMultiplier\\\\\\":1.25,\\\\\\"maxBetUnlock\\\\\\":3200,\\\\\\"levelNumber\\\\\\":25},{\\\\\\"levelName\\\\\\":\\\\\\"Gold VI\\\\\\",\\\\\\"xp\\\\\\":773000,\\\\\\"dailyBonusMultiplier\\\\\\":1.3,\\\\\\"maxBetUnlock\\\\\\":3350,\\\\\\"levelNumber\\\\\\":26},{\\\\\\"levelName\\\\\\":\\\\\\"Gold VII\\\\\\",\\\\\\"xp\\\\\\":943000,\\\\\\"dailyBonusMultiplier\\\\\\":1.3,\\\\\\"maxBetUnlock\\\\\\":3500,\\\\\\"levelNumber\\\\\\":27},{\\\\\\"levelName\\\\\\":\\\\\\"Gold VIII\\\\\\",\\\\\\"xp\\\\\\":1000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.3,\\\\\\"maxBetUnlock\\\\\\":3650,\\\\\\"levelNumber\\\\\\":28},{\\\\\\"levelName\\\\\\":\\\\\\"Gold IX\\\\\\",\\\\\\"xp\\\\\\":1330000,\\\\\\"dailyBonusMultiplier\\\\\\":1.3,\\\\\\"maxBetUnlock\\\\\\":3800,\\\\\\"levelNumber\\\\\\":29},{\\\\\\"levelName\\\\\\":\\\\\\"Gold X\\\\\\",\\\\\\"xp\\\\\\":1660000,\\\\\\"dailyBonusMultiplier\\\\\\":1.3,\\\\\\"maxBetUnlock\\\\\\":3950,\\\\\\"levelNumber\\\\\\":30}]\\""	2026-01-16 00:57:45.687	2026-01-16 00:57:45.687
ma2DarPoHkF1GQ3UpVDsg	xsygS7wl82MSXdkyH4N9OOiZzCyhouse	Platinum	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/platinum.png	2000000	100	10000	3000	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Platinum I\\\\\\",\\\\\\"xp\\\\\\":2000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.5,\\\\\\"maxBetUnlock\\\\\\":4150,\\\\\\"levelNumber\\\\\\":31},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum II\\\\\\",\\\\\\"xp\\\\\\":2500000,\\\\\\"dailyBonusMultiplier\\\\\\":1.5,\\\\\\"maxBetUnlock\\\\\\":4350,\\\\\\"levelNumber\\\\\\":32},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum III\\\\\\",\\\\\\"xp\\\\\\":3000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.5,\\\\\\"maxBetUnlock\\\\\\":4550,\\\\\\"levelNumber\\\\\\":33},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum IV\\\\\\",\\\\\\"xp\\\\\\":3500000,\\\\\\"dailyBonusMultiplier\\\\\\":1.5,\\\\\\"maxBetUnlock\\\\\\":4750,\\\\\\"levelNumber\\\\\\":34},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum V\\\\\\",\\\\\\"xp\\\\\\":4000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.5,\\\\\\"maxBetUnlock\\\\\\":4950,\\\\\\"levelNumber\\\\\\":35},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum VI\\\\\\",\\\\\\"xp\\\\\\":5000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.55,\\\\\\"maxBetUnlock\\\\\\":5150,\\\\\\"levelNumber\\\\\\":36},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum VII\\\\\\",\\\\\\"xp\\\\\\":5500000,\\\\\\"dailyBonusMultiplier\\\\\\":1.55,\\\\\\"maxBetUnlock\\\\\\":5350,\\\\\\"levelNumber\\\\\\":37},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum VIII\\\\\\",\\\\\\"xp\\\\\\":6000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.55,\\\\\\"maxBetUnlock\\\\\\":5550,\\\\\\"levelNumber\\\\\\":38},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum IX\\\\\\",\\\\\\"xp\\\\\\":7000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.55,\\\\\\"maxBetUnlock\\\\\\":5750,\\\\\\"levelNumber\\\\\\":39},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum X\\\\\\",\\\\\\"xp\\\\\\":8000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.55,\\\\\\"maxBetUnlock\\\\\\":5950,\\\\\\"levelNumber\\\\\\":40}]\\""	2026-01-16 00:57:45.769	2026-01-16 00:57:45.769
JojrIIDX6a9zUOdeaV6uq	xsygS7wl82MSXdkyH4N9OOiZzCyhouse	Sapphire	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/sapphire.png	10000000	100	12500	4000	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire I\\\\\\",\\\\\\"xp\\\\\\":10000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.8,\\\\\\"maxBetUnlock\\\\\\":6200,\\\\\\"levelNumber\\\\\\":41},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire II\\\\\\",\\\\\\"xp\\\\\\":11000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.8,\\\\\\"maxBetUnlock\\\\\\":6450,\\\\\\"levelNumber\\\\\\":42},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire III\\\\\\",\\\\\\"xp\\\\\\":14000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.8,\\\\\\"maxBetUnlock\\\\\\":6700,\\\\\\"levelNumber\\\\\\":43},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire IV\\\\\\",\\\\\\"xp\\\\\\":16000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.8,\\\\\\"maxBetUnlock\\\\\\":6950,\\\\\\"levelNumber\\\\\\":44},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire V\\\\\\",\\\\\\"xp\\\\\\":19000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.8,\\\\\\"maxBetUnlock\\\\\\":7200,\\\\\\"levelNumber\\\\\\":45},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire VI\\\\\\",\\\\\\"xp\\\\\\":23000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.85,\\\\\\"maxBetUnlock\\\\\\":7450,\\\\\\"levelNumber\\\\\\":46},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire VII\\\\\\",\\\\\\"xp\\\\\\":26000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.85,\\\\\\"maxBetUnlock\\\\\\":7700,\\\\\\"levelNumber\\\\\\":47},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire VIII\\\\\\",\\\\\\"xp\\\\\\":31000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.85,\\\\\\"maxBetUnlock\\\\\\":7950,\\\\\\"levelNumber\\\\\\":48},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire IX\\\\\\",\\\\\\"xp\\\\\\":35000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.85,\\\\\\"maxBetUnlock\\\\\\":8200,\\\\\\"levelNumber\\\\\\":49},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire X\\\\\\",\\\\\\"xp\\\\\\":41000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.85,\\\\\\"maxBetUnlock\\\\\\":8450,\\\\\\"levelNumber\\\\\\":50}]\\""	2026-01-16 00:57:45.855	2026-01-16 00:57:45.855
QJIshqub7lV8sL91lVYGH	xsygS7wl82MSXdkyH4N9OOiZzCyhouse	Diamond	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/diamond.png	47000000	100	15000	5000	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Diamond I\\\\\\",\\\\\\"xp\\\\\\":47000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.1,\\\\\\"maxBetUnlock\\\\\\":8950,\\\\\\"levelNumber\\\\\\":51},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond II\\\\\\",\\\\\\"xp\\\\\\":55000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.1,\\\\\\"maxBetUnlock\\\\\\":9450,\\\\\\"levelNumber\\\\\\":52},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond III\\\\\\",\\\\\\"xp\\\\\\":64000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.1,\\\\\\"maxBetUnlock\\\\\\":9950,\\\\\\"levelNumber\\\\\\":53},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond IV\\\\\\",\\\\\\"xp\\\\\\":74000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.1,\\\\\\"maxBetUnlock\\\\\\":10450,\\\\\\"levelNumber\\\\\\":54},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond V\\\\\\",\\\\\\"xp\\\\\\":86000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.1,\\\\\\"maxBetUnlock\\\\\\":10950,\\\\\\"levelNumber\\\\\\":55},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond VI\\\\\\",\\\\\\"xp\\\\\\":100000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.15,\\\\\\"maxBetUnlock\\\\\\":11450,\\\\\\"levelNumber\\\\\\":56},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond VII\\\\\\",\\\\\\"xp\\\\\\":115000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.15,\\\\\\"maxBetUnlock\\\\\\":11950,\\\\\\"levelNumber\\\\\\":57},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond VIII\\\\\\",\\\\\\"xp\\\\\\":131000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.15,\\\\\\"maxBetUnlock\\\\\\":12450,\\\\\\"levelNumber\\\\\\":58},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond IX\\\\\\",\\\\\\"xp\\\\\\":151000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.15,\\\\\\"maxBetUnlock\\\\\\":12950,\\\\\\"levelNumber\\\\\\":59},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond X\\\\\\",\\\\\\"xp\\\\\\":173000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.15,\\\\\\"maxBetUnlock\\\\\\":13450,\\\\\\"levelNumber\\\\\\":60}]\\""	2026-01-16 00:57:45.942	2026-01-16 00:57:45.942
6JKL1GUL0VJKv3jcUcUDe	xsygS7wl82MSXdkyH4N9OOiZzCyhouse	Obsidian	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/obsidian.png	197000000	100	20000	10000	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian I\\\\\\",\\\\\\"xp\\\\\\":197000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.6,\\\\\\"maxBetUnlock\\\\\\":14450,\\\\\\"levelNumber\\\\\\":61},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian II\\\\\\",\\\\\\"xp\\\\\\":227000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.6,\\\\\\"maxBetUnlock\\\\\\":15450,\\\\\\"levelNumber\\\\\\":62},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian III\\\\\\",\\\\\\"xp\\\\\\":263000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.6,\\\\\\"maxBetUnlock\\\\\\":16450,\\\\\\"levelNumber\\\\\\":63},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian IV\\\\\\",\\\\\\"xp\\\\\\":305000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.6,\\\\\\"maxBetUnlock\\\\\\":17450,\\\\\\"levelNumber\\\\\\":64},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian V\\\\\\",\\\\\\"xp\\\\\\":353000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.6,\\\\\\"maxBetUnlock\\\\\\":18450,\\\\\\"levelNumber\\\\\\":65},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian VI\\\\\\",\\\\\\"xp\\\\\\":407000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.65,\\\\\\"maxBetUnlock\\\\\\":19450,\\\\\\"levelNumber\\\\\\":66},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian VII\\\\\\",\\\\\\"xp\\\\\\":467000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.65,\\\\\\"maxBetUnlock\\\\\\":20450,\\\\\\"levelNumber\\\\\\":67},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian VIII\\\\\\",\\\\\\"xp\\\\\\":533000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.65,\\\\\\"maxBetUnlock\\\\\\":21450,\\\\\\"levelNumber\\\\\\":68},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian IX\\\\\\",\\\\\\"xp\\\\\\":613000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.65,\\\\\\"maxBetUnlock\\\\\\":22450,\\\\\\"levelNumber\\\\\\":69},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian X\\\\\\",\\\\\\"xp\\\\\\":703000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.65,\\\\\\"maxBetUnlock\\\\\\":23450,\\\\\\"levelNumber\\\\\\":70}]\\""	2026-01-16 00:57:46.025	2026-01-16 00:57:46.025
sQcdhGt2iBMG3alyW0kUE	\N	Bronze	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/bronze.png	0	100	2000	500	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Bronze I\\\\\\",\\\\\\"xp\\\\\\":0,\\\\\\"dailyBonusMultiplier\\\\\\":1,\\\\\\"maxBetUnlock\\\\\\":1000,\\\\\\"levelNumber\\\\\\":1},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze II\\\\\\",\\\\\\"xp\\\\\\":200,\\\\\\"dailyBonusMultiplier\\\\\\":1,\\\\\\"maxBetUnlock\\\\\\":1050,\\\\\\"levelNumber\\\\\\":2},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze III\\\\\\",\\\\\\"xp\\\\\\":500,\\\\\\"dailyBonusMultiplier\\\\\\":1,\\\\\\"maxBetUnlock\\\\\\":1100,\\\\\\"levelNumber\\\\\\":3},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze IV\\\\\\",\\\\\\"xp\\\\\\":850,\\\\\\"dailyBonusMultiplier\\\\\\":1,\\\\\\"maxBetUnlock\\\\\\":1150,\\\\\\"levelNumber\\\\\\":4},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze V\\\\\\",\\\\\\"xp\\\\\\":1000,\\\\\\"dailyBonusMultiplier\\\\\\":1,\\\\\\"maxBetUnlock\\\\\\":1200,\\\\\\"levelNumber\\\\\\":5},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze VI\\\\\\",\\\\\\"xp\\\\\\":2000,\\\\\\"dailyBonusMultiplier\\\\\\":1.05,\\\\\\"maxBetUnlock\\\\\\":1250,\\\\\\"levelNumber\\\\\\":6},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze VII\\\\\\",\\\\\\"xp\\\\\\":3000,\\\\\\"dailyBonusMultiplier\\\\\\":1.05,\\\\\\"maxBetUnlock\\\\\\":1300,\\\\\\"levelNumber\\\\\\":7},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze VIII\\\\\\",\\\\\\"xp\\\\\\":3500,\\\\\\"dailyBonusMultiplier\\\\\\":1.05,\\\\\\"maxBetUnlock\\\\\\":1350,\\\\\\"levelNumber\\\\\\":8},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze IX\\\\\\",\\\\\\"xp\\\\\\":4000,\\\\\\"dailyBonusMultiplier\\\\\\":1.05,\\\\\\"maxBetUnlock\\\\\\":1400,\\\\\\"levelNumber\\\\\\":9},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze X\\\\\\",\\\\\\"xp\\\\\\":5000,\\\\\\"dailyBonusMultiplier\\\\\\":1.05,\\\\\\"maxBetUnlock\\\\\\":1450,\\\\\\"levelNumber\\\\\\":10}]\\""	2026-01-16 01:49:10.277	2026-01-16 01:49:10.277
fYOj7bflyFwxXOOdr5CRK	\N	Silver	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/silver.png	7000	100	5000	1500	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Silver I\\\\\\",\\\\\\"xp\\\\\\":7000,\\\\\\"dailyBonusMultiplier\\\\\\":1.1,\\\\\\"maxBetUnlock\\\\\\":1550,\\\\\\"levelNumber\\\\\\":11},{\\\\\\"levelName\\\\\\":\\\\\\"Silver II\\\\\\",\\\\\\"xp\\\\\\":15000,\\\\\\"dailyBonusMultiplier\\\\\\":1.1,\\\\\\"maxBetUnlock\\\\\\":1650,\\\\\\"levelNumber\\\\\\":12},{\\\\\\"levelName\\\\\\":\\\\\\"Silver III\\\\\\",\\\\\\"xp\\\\\\":25000,\\\\\\"dailyBonusMultiplier\\\\\\":1.1,\\\\\\"maxBetUnlock\\\\\\":1750,\\\\\\"levelNumber\\\\\\":13},{\\\\\\"levelName\\\\\\":\\\\\\"Silver IV\\\\\\",\\\\\\"xp\\\\\\":36000,\\\\\\"dailyBonusMultiplier\\\\\\":1.1,\\\\\\"maxBetUnlock\\\\\\":1850,\\\\\\"levelNumber\\\\\\":14},{\\\\\\"levelName\\\\\\":\\\\\\"Silver V\\\\\\",\\\\\\"xp\\\\\\":48000,\\\\\\"dailyBonusMultiplier\\\\\\":1.1,\\\\\\"maxBetUnlock\\\\\\":1950,\\\\\\"levelNumber\\\\\\":15},{\\\\\\"levelName\\\\\\":\\\\\\"Silver VI\\\\\\",\\\\\\"xp\\\\\\":62000,\\\\\\"dailyBonusMultiplier\\\\\\":1.15,\\\\\\"maxBetUnlock\\\\\\":2050,\\\\\\"levelNumber\\\\\\":16},{\\\\\\"levelName\\\\\\":\\\\\\"Silver VII\\\\\\",\\\\\\"xp\\\\\\":78000,\\\\\\"dailyBonusMultiplier\\\\\\":1.15,\\\\\\"maxBetUnlock\\\\\\":2150,\\\\\\"levelNumber\\\\\\":17},{\\\\\\"levelName\\\\\\":\\\\\\"Silver VIII\\\\\\",\\\\\\"xp\\\\\\":94000,\\\\\\"dailyBonusMultiplier\\\\\\":1.15,\\\\\\"maxBetUnlock\\\\\\":2250,\\\\\\"levelNumber\\\\\\":18},{\\\\\\"levelName\\\\\\":\\\\\\"Silver IX\\\\\\",\\\\\\"xp\\\\\\":112000,\\\\\\"dailyBonusMultiplier\\\\\\":1.15,\\\\\\"maxBetUnlock\\\\\\":2350,\\\\\\"levelNumber\\\\\\":19},{\\\\\\"levelName\\\\\\":\\\\\\"Silver X\\\\\\",\\\\\\"xp\\\\\\":134000,\\\\\\"dailyBonusMultiplier\\\\\\":1.15,\\\\\\"maxBetUnlock\\\\\\":2450,\\\\\\"levelNumber\\\\\\":20}]\\""	2026-01-16 01:49:10.323	2026-01-16 01:49:10.323
E6oycHwZUjMKjKw6NB55V	\N	Gold	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/gold.png	158000	100	7500	2000	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Gold I\\\\\\",\\\\\\"xp\\\\\\":158000,\\\\\\"dailyBonusMultiplier\\\\\\":1.25,\\\\\\"maxBetUnlock\\\\\\":2600,\\\\\\"levelNumber\\\\\\":21},{\\\\\\"levelName\\\\\\":\\\\\\"Gold II\\\\\\",\\\\\\"xp\\\\\\":248000,\\\\\\"dailyBonusMultiplier\\\\\\":1.25,\\\\\\"maxBetUnlock\\\\\\":2750,\\\\\\"levelNumber\\\\\\":22},{\\\\\\"levelName\\\\\\":\\\\\\"Gold III\\\\\\",\\\\\\"xp\\\\\\":358000,\\\\\\"dailyBonusMultiplier\\\\\\":1.25,\\\\\\"maxBetUnlock\\\\\\":2900,\\\\\\"levelNumber\\\\\\":23},{\\\\\\"levelName\\\\\\":\\\\\\"Gold IV\\\\\\",\\\\\\"xp\\\\\\":483000,\\\\\\"dailyBonusMultiplier\\\\\\":1.25,\\\\\\"maxBetUnlock\\\\\\":3050,\\\\\\"levelNumber\\\\\\":24},{\\\\\\"levelName\\\\\\":\\\\\\"Gold V\\\\\\",\\\\\\"xp\\\\\\":623000,\\\\\\"dailyBonusMultiplier\\\\\\":1.25,\\\\\\"maxBetUnlock\\\\\\":3200,\\\\\\"levelNumber\\\\\\":25},{\\\\\\"levelName\\\\\\":\\\\\\"Gold VI\\\\\\",\\\\\\"xp\\\\\\":773000,\\\\\\"dailyBonusMultiplier\\\\\\":1.3,\\\\\\"maxBetUnlock\\\\\\":3350,\\\\\\"levelNumber\\\\\\":26},{\\\\\\"levelName\\\\\\":\\\\\\"Gold VII\\\\\\",\\\\\\"xp\\\\\\":943000,\\\\\\"dailyBonusMultiplier\\\\\\":1.3,\\\\\\"maxBetUnlock\\\\\\":3500,\\\\\\"levelNumber\\\\\\":27},{\\\\\\"levelName\\\\\\":\\\\\\"Gold VIII\\\\\\",\\\\\\"xp\\\\\\":1000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.3,\\\\\\"maxBetUnlock\\\\\\":3650,\\\\\\"levelNumber\\\\\\":28},{\\\\\\"levelName\\\\\\":\\\\\\"Gold IX\\\\\\",\\\\\\"xp\\\\\\":1330000,\\\\\\"dailyBonusMultiplier\\\\\\":1.3,\\\\\\"maxBetUnlock\\\\\\":3800,\\\\\\"levelNumber\\\\\\":29},{\\\\\\"levelName\\\\\\":\\\\\\"Gold X\\\\\\",\\\\\\"xp\\\\\\":1660000,\\\\\\"dailyBonusMultiplier\\\\\\":1.3,\\\\\\"maxBetUnlock\\\\\\":3950,\\\\\\"levelNumber\\\\\\":30}]\\""	2026-01-16 01:49:10.364	2026-01-16 01:49:10.364
miSqpSYk1XFhamhXSKZxw	\N	Platinum	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/platinum.png	2000000	100	10000	3000	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Platinum I\\\\\\",\\\\\\"xp\\\\\\":2000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.5,\\\\\\"maxBetUnlock\\\\\\":4150,\\\\\\"levelNumber\\\\\\":31},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum II\\\\\\",\\\\\\"xp\\\\\\":2500000,\\\\\\"dailyBonusMultiplier\\\\\\":1.5,\\\\\\"maxBetUnlock\\\\\\":4350,\\\\\\"levelNumber\\\\\\":32},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum III\\\\\\",\\\\\\"xp\\\\\\":3000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.5,\\\\\\"maxBetUnlock\\\\\\":4550,\\\\\\"levelNumber\\\\\\":33},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum IV\\\\\\",\\\\\\"xp\\\\\\":3500000,\\\\\\"dailyBonusMultiplier\\\\\\":1.5,\\\\\\"maxBetUnlock\\\\\\":4750,\\\\\\"levelNumber\\\\\\":34},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum V\\\\\\",\\\\\\"xp\\\\\\":4000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.5,\\\\\\"maxBetUnlock\\\\\\":4950,\\\\\\"levelNumber\\\\\\":35},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum VI\\\\\\",\\\\\\"xp\\\\\\":5000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.55,\\\\\\"maxBetUnlock\\\\\\":5150,\\\\\\"levelNumber\\\\\\":36},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum VII\\\\\\",\\\\\\"xp\\\\\\":5500000,\\\\\\"dailyBonusMultiplier\\\\\\":1.55,\\\\\\"maxBetUnlock\\\\\\":5350,\\\\\\"levelNumber\\\\\\":37},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum VIII\\\\\\",\\\\\\"xp\\\\\\":6000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.55,\\\\\\"maxBetUnlock\\\\\\":5550,\\\\\\"levelNumber\\\\\\":38},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum IX\\\\\\",\\\\\\"xp\\\\\\":7000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.55,\\\\\\"maxBetUnlock\\\\\\":5750,\\\\\\"levelNumber\\\\\\":39},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum X\\\\\\",\\\\\\"xp\\\\\\":8000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.55,\\\\\\"maxBetUnlock\\\\\\":5950,\\\\\\"levelNumber\\\\\\":40}]\\""	2026-01-16 01:49:10.406	2026-01-16 01:49:10.406
FwOnzknxgMI5HzV5Z5yDz	\N	Sapphire	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/sapphire.png	10000000	100	12500	4000	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire I\\\\\\",\\\\\\"xp\\\\\\":10000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.8,\\\\\\"maxBetUnlock\\\\\\":6200,\\\\\\"levelNumber\\\\\\":41},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire II\\\\\\",\\\\\\"xp\\\\\\":11000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.8,\\\\\\"maxBetUnlock\\\\\\":6450,\\\\\\"levelNumber\\\\\\":42},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire III\\\\\\",\\\\\\"xp\\\\\\":14000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.8,\\\\\\"maxBetUnlock\\\\\\":6700,\\\\\\"levelNumber\\\\\\":43},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire IV\\\\\\",\\\\\\"xp\\\\\\":16000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.8,\\\\\\"maxBetUnlock\\\\\\":6950,\\\\\\"levelNumber\\\\\\":44},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire V\\\\\\",\\\\\\"xp\\\\\\":19000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.8,\\\\\\"maxBetUnlock\\\\\\":7200,\\\\\\"levelNumber\\\\\\":45},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire VI\\\\\\",\\\\\\"xp\\\\\\":23000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.85,\\\\\\"maxBetUnlock\\\\\\":7450,\\\\\\"levelNumber\\\\\\":46},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire VII\\\\\\",\\\\\\"xp\\\\\\":26000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.85,\\\\\\"maxBetUnlock\\\\\\":7700,\\\\\\"levelNumber\\\\\\":47},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire VIII\\\\\\",\\\\\\"xp\\\\\\":31000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.85,\\\\\\"maxBetUnlock\\\\\\":7950,\\\\\\"levelNumber\\\\\\":48},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire IX\\\\\\",\\\\\\"xp\\\\\\":35000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.85,\\\\\\"maxBetUnlock\\\\\\":8200,\\\\\\"levelNumber\\\\\\":49},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire X\\\\\\",\\\\\\"xp\\\\\\":41000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.85,\\\\\\"maxBetUnlock\\\\\\":8450,\\\\\\"levelNumber\\\\\\":50}]\\""	2026-01-16 01:49:10.448	2026-01-16 01:49:10.448
DPYdbsbiMqmaRuFyO2ADY	\N	Diamond	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/diamond.png	47000000	100	15000	5000	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Diamond I\\\\\\",\\\\\\"xp\\\\\\":47000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.1,\\\\\\"maxBetUnlock\\\\\\":8950,\\\\\\"levelNumber\\\\\\":51},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond II\\\\\\",\\\\\\"xp\\\\\\":55000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.1,\\\\\\"maxBetUnlock\\\\\\":9450,\\\\\\"levelNumber\\\\\\":52},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond III\\\\\\",\\\\\\"xp\\\\\\":64000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.1,\\\\\\"maxBetUnlock\\\\\\":9950,\\\\\\"levelNumber\\\\\\":53},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond IV\\\\\\",\\\\\\"xp\\\\\\":74000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.1,\\\\\\"maxBetUnlock\\\\\\":10450,\\\\\\"levelNumber\\\\\\":54},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond V\\\\\\",\\\\\\"xp\\\\\\":86000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.1,\\\\\\"maxBetUnlock\\\\\\":10950,\\\\\\"levelNumber\\\\\\":55},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond VI\\\\\\",\\\\\\"xp\\\\\\":100000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.15,\\\\\\"maxBetUnlock\\\\\\":11450,\\\\\\"levelNumber\\\\\\":56},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond VII\\\\\\",\\\\\\"xp\\\\\\":115000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.15,\\\\\\"maxBetUnlock\\\\\\":11950,\\\\\\"levelNumber\\\\\\":57},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond VIII\\\\\\",\\\\\\"xp\\\\\\":131000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.15,\\\\\\"maxBetUnlock\\\\\\":12450,\\\\\\"levelNumber\\\\\\":58},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond IX\\\\\\",\\\\\\"xp\\\\\\":151000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.15,\\\\\\"maxBetUnlock\\\\\\":12950,\\\\\\"levelNumber\\\\\\":59},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond X\\\\\\",\\\\\\"xp\\\\\\":173000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.15,\\\\\\"maxBetUnlock\\\\\\":13450,\\\\\\"levelNumber\\\\\\":60}]\\""	2026-01-16 01:49:10.493	2026-01-16 01:49:10.493
JENEEqnjs8efCDRwQIHzR	\N	Obsidian	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/obsidian.png	197000000	100	20000	10000	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian I\\\\\\",\\\\\\"xp\\\\\\":197000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.6,\\\\\\"maxBetUnlock\\\\\\":14450,\\\\\\"levelNumber\\\\\\":61},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian II\\\\\\",\\\\\\"xp\\\\\\":227000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.6,\\\\\\"maxBetUnlock\\\\\\":15450,\\\\\\"levelNumber\\\\\\":62},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian III\\\\\\",\\\\\\"xp\\\\\\":263000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.6,\\\\\\"maxBetUnlock\\\\\\":16450,\\\\\\"levelNumber\\\\\\":63},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian IV\\\\\\",\\\\\\"xp\\\\\\":305000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.6,\\\\\\"maxBetUnlock\\\\\\":17450,\\\\\\"levelNumber\\\\\\":64},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian V\\\\\\",\\\\\\"xp\\\\\\":353000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.6,\\\\\\"maxBetUnlock\\\\\\":18450,\\\\\\"levelNumber\\\\\\":65},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian VI\\\\\\",\\\\\\"xp\\\\\\":407000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.65,\\\\\\"maxBetUnlock\\\\\\":19450,\\\\\\"levelNumber\\\\\\":66},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian VII\\\\\\",\\\\\\"xp\\\\\\":467000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.65,\\\\\\"maxBetUnlock\\\\\\":20450,\\\\\\"levelNumber\\\\\\":67},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian VIII\\\\\\",\\\\\\"xp\\\\\\":533000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.65,\\\\\\"maxBetUnlock\\\\\\":21450,\\\\\\"levelNumber\\\\\\":68},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian IX\\\\\\",\\\\\\"xp\\\\\\":613000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.65,\\\\\\"maxBetUnlock\\\\\\":22450,\\\\\\"levelNumber\\\\\\":69},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian X\\\\\\",\\\\\\"xp\\\\\\":703000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.65,\\\\\\"maxBetUnlock\\\\\\":23450,\\\\\\"levelNumber\\\\\\":70}]\\""	2026-01-16 01:49:10.536	2026-01-16 01:49:10.536
nafrIK4CpL6RU9UV5j9OJ	\N	Bronze	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/bronze.png	0	100	2000	500	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Bronze I\\\\\\",\\\\\\"xp\\\\\\":0,\\\\\\"dailyBonusMultiplier\\\\\\":1,\\\\\\"maxBetUnlock\\\\\\":1000,\\\\\\"levelNumber\\\\\\":1},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze II\\\\\\",\\\\\\"xp\\\\\\":200,\\\\\\"dailyBonusMultiplier\\\\\\":1,\\\\\\"maxBetUnlock\\\\\\":1050,\\\\\\"levelNumber\\\\\\":2},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze III\\\\\\",\\\\\\"xp\\\\\\":500,\\\\\\"dailyBonusMultiplier\\\\\\":1,\\\\\\"maxBetUnlock\\\\\\":1100,\\\\\\"levelNumber\\\\\\":3},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze IV\\\\\\",\\\\\\"xp\\\\\\":850,\\\\\\"dailyBonusMultiplier\\\\\\":1,\\\\\\"maxBetUnlock\\\\\\":1150,\\\\\\"levelNumber\\\\\\":4},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze V\\\\\\",\\\\\\"xp\\\\\\":1000,\\\\\\"dailyBonusMultiplier\\\\\\":1,\\\\\\"maxBetUnlock\\\\\\":1200,\\\\\\"levelNumber\\\\\\":5},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze VI\\\\\\",\\\\\\"xp\\\\\\":2000,\\\\\\"dailyBonusMultiplier\\\\\\":1.05,\\\\\\"maxBetUnlock\\\\\\":1250,\\\\\\"levelNumber\\\\\\":6},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze VII\\\\\\",\\\\\\"xp\\\\\\":3000,\\\\\\"dailyBonusMultiplier\\\\\\":1.05,\\\\\\"maxBetUnlock\\\\\\":1300,\\\\\\"levelNumber\\\\\\":7},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze VIII\\\\\\",\\\\\\"xp\\\\\\":3500,\\\\\\"dailyBonusMultiplier\\\\\\":1.05,\\\\\\"maxBetUnlock\\\\\\":1350,\\\\\\"levelNumber\\\\\\":8},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze IX\\\\\\",\\\\\\"xp\\\\\\":4000,\\\\\\"dailyBonusMultiplier\\\\\\":1.05,\\\\\\"maxBetUnlock\\\\\\":1400,\\\\\\"levelNumber\\\\\\":9},{\\\\\\"levelName\\\\\\":\\\\\\"Bronze X\\\\\\",\\\\\\"xp\\\\\\":5000,\\\\\\"dailyBonusMultiplier\\\\\\":1.05,\\\\\\"maxBetUnlock\\\\\\":1450,\\\\\\"levelNumber\\\\\\":10}]\\""	2026-01-16 17:22:55.982	2026-01-16 17:22:55.982
I5Av1QU3ZBScuwQkUPbYd	\N	Silver	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/silver.png	7000	100	5000	1500	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Silver I\\\\\\",\\\\\\"xp\\\\\\":7000,\\\\\\"dailyBonusMultiplier\\\\\\":1.1,\\\\\\"maxBetUnlock\\\\\\":1550,\\\\\\"levelNumber\\\\\\":11},{\\\\\\"levelName\\\\\\":\\\\\\"Silver II\\\\\\",\\\\\\"xp\\\\\\":15000,\\\\\\"dailyBonusMultiplier\\\\\\":1.1,\\\\\\"maxBetUnlock\\\\\\":1650,\\\\\\"levelNumber\\\\\\":12},{\\\\\\"levelName\\\\\\":\\\\\\"Silver III\\\\\\",\\\\\\"xp\\\\\\":25000,\\\\\\"dailyBonusMultiplier\\\\\\":1.1,\\\\\\"maxBetUnlock\\\\\\":1750,\\\\\\"levelNumber\\\\\\":13},{\\\\\\"levelName\\\\\\":\\\\\\"Silver IV\\\\\\",\\\\\\"xp\\\\\\":36000,\\\\\\"dailyBonusMultiplier\\\\\\":1.1,\\\\\\"maxBetUnlock\\\\\\":1850,\\\\\\"levelNumber\\\\\\":14},{\\\\\\"levelName\\\\\\":\\\\\\"Silver V\\\\\\",\\\\\\"xp\\\\\\":48000,\\\\\\"dailyBonusMultiplier\\\\\\":1.1,\\\\\\"maxBetUnlock\\\\\\":1950,\\\\\\"levelNumber\\\\\\":15},{\\\\\\"levelName\\\\\\":\\\\\\"Silver VI\\\\\\",\\\\\\"xp\\\\\\":62000,\\\\\\"dailyBonusMultiplier\\\\\\":1.15,\\\\\\"maxBetUnlock\\\\\\":2050,\\\\\\"levelNumber\\\\\\":16},{\\\\\\"levelName\\\\\\":\\\\\\"Silver VII\\\\\\",\\\\\\"xp\\\\\\":78000,\\\\\\"dailyBonusMultiplier\\\\\\":1.15,\\\\\\"maxBetUnlock\\\\\\":2150,\\\\\\"levelNumber\\\\\\":17},{\\\\\\"levelName\\\\\\":\\\\\\"Silver VIII\\\\\\",\\\\\\"xp\\\\\\":94000,\\\\\\"dailyBonusMultiplier\\\\\\":1.15,\\\\\\"maxBetUnlock\\\\\\":2250,\\\\\\"levelNumber\\\\\\":18},{\\\\\\"levelName\\\\\\":\\\\\\"Silver IX\\\\\\",\\\\\\"xp\\\\\\":112000,\\\\\\"dailyBonusMultiplier\\\\\\":1.15,\\\\\\"maxBetUnlock\\\\\\":2350,\\\\\\"levelNumber\\\\\\":19},{\\\\\\"levelName\\\\\\":\\\\\\"Silver X\\\\\\",\\\\\\"xp\\\\\\":134000,\\\\\\"dailyBonusMultiplier\\\\\\":1.15,\\\\\\"maxBetUnlock\\\\\\":2450,\\\\\\"levelNumber\\\\\\":20}]\\""	2026-01-16 17:22:56.03	2026-01-16 17:22:56.03
sKq28AbVSMSxVbVMadhrA	\N	Gold	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/gold.png	158000	100	7500	2000	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Gold I\\\\\\",\\\\\\"xp\\\\\\":158000,\\\\\\"dailyBonusMultiplier\\\\\\":1.25,\\\\\\"maxBetUnlock\\\\\\":2600,\\\\\\"levelNumber\\\\\\":21},{\\\\\\"levelName\\\\\\":\\\\\\"Gold II\\\\\\",\\\\\\"xp\\\\\\":248000,\\\\\\"dailyBonusMultiplier\\\\\\":1.25,\\\\\\"maxBetUnlock\\\\\\":2750,\\\\\\"levelNumber\\\\\\":22},{\\\\\\"levelName\\\\\\":\\\\\\"Gold III\\\\\\",\\\\\\"xp\\\\\\":358000,\\\\\\"dailyBonusMultiplier\\\\\\":1.25,\\\\\\"maxBetUnlock\\\\\\":2900,\\\\\\"levelNumber\\\\\\":23},{\\\\\\"levelName\\\\\\":\\\\\\"Gold IV\\\\\\",\\\\\\"xp\\\\\\":483000,\\\\\\"dailyBonusMultiplier\\\\\\":1.25,\\\\\\"maxBetUnlock\\\\\\":3050,\\\\\\"levelNumber\\\\\\":24},{\\\\\\"levelName\\\\\\":\\\\\\"Gold V\\\\\\",\\\\\\"xp\\\\\\":623000,\\\\\\"dailyBonusMultiplier\\\\\\":1.25,\\\\\\"maxBetUnlock\\\\\\":3200,\\\\\\"levelNumber\\\\\\":25},{\\\\\\"levelName\\\\\\":\\\\\\"Gold VI\\\\\\",\\\\\\"xp\\\\\\":773000,\\\\\\"dailyBonusMultiplier\\\\\\":1.3,\\\\\\"maxBetUnlock\\\\\\":3350,\\\\\\"levelNumber\\\\\\":26},{\\\\\\"levelName\\\\\\":\\\\\\"Gold VII\\\\\\",\\\\\\"xp\\\\\\":943000,\\\\\\"dailyBonusMultiplier\\\\\\":1.3,\\\\\\"maxBetUnlock\\\\\\":3500,\\\\\\"levelNumber\\\\\\":27},{\\\\\\"levelName\\\\\\":\\\\\\"Gold VIII\\\\\\",\\\\\\"xp\\\\\\":1000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.3,\\\\\\"maxBetUnlock\\\\\\":3650,\\\\\\"levelNumber\\\\\\":28},{\\\\\\"levelName\\\\\\":\\\\\\"Gold IX\\\\\\",\\\\\\"xp\\\\\\":1330000,\\\\\\"dailyBonusMultiplier\\\\\\":1.3,\\\\\\"maxBetUnlock\\\\\\":3800,\\\\\\"levelNumber\\\\\\":29},{\\\\\\"levelName\\\\\\":\\\\\\"Gold X\\\\\\",\\\\\\"xp\\\\\\":1660000,\\\\\\"dailyBonusMultiplier\\\\\\":1.3,\\\\\\"maxBetUnlock\\\\\\":3950,\\\\\\"levelNumber\\\\\\":30}]\\""	2026-01-16 17:22:56.075	2026-01-16 17:22:56.075
okhOtyLBa3X6cmTedTTJ2	\N	Platinum	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/platinum.png	2000000	100	10000	3000	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Platinum I\\\\\\",\\\\\\"xp\\\\\\":2000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.5,\\\\\\"maxBetUnlock\\\\\\":4150,\\\\\\"levelNumber\\\\\\":31},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum II\\\\\\",\\\\\\"xp\\\\\\":2500000,\\\\\\"dailyBonusMultiplier\\\\\\":1.5,\\\\\\"maxBetUnlock\\\\\\":4350,\\\\\\"levelNumber\\\\\\":32},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum III\\\\\\",\\\\\\"xp\\\\\\":3000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.5,\\\\\\"maxBetUnlock\\\\\\":4550,\\\\\\"levelNumber\\\\\\":33},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum IV\\\\\\",\\\\\\"xp\\\\\\":3500000,\\\\\\"dailyBonusMultiplier\\\\\\":1.5,\\\\\\"maxBetUnlock\\\\\\":4750,\\\\\\"levelNumber\\\\\\":34},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum V\\\\\\",\\\\\\"xp\\\\\\":4000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.5,\\\\\\"maxBetUnlock\\\\\\":4950,\\\\\\"levelNumber\\\\\\":35},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum VI\\\\\\",\\\\\\"xp\\\\\\":5000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.55,\\\\\\"maxBetUnlock\\\\\\":5150,\\\\\\"levelNumber\\\\\\":36},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum VII\\\\\\",\\\\\\"xp\\\\\\":5500000,\\\\\\"dailyBonusMultiplier\\\\\\":1.55,\\\\\\"maxBetUnlock\\\\\\":5350,\\\\\\"levelNumber\\\\\\":37},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum VIII\\\\\\",\\\\\\"xp\\\\\\":6000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.55,\\\\\\"maxBetUnlock\\\\\\":5550,\\\\\\"levelNumber\\\\\\":38},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum IX\\\\\\",\\\\\\"xp\\\\\\":7000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.55,\\\\\\"maxBetUnlock\\\\\\":5750,\\\\\\"levelNumber\\\\\\":39},{\\\\\\"levelName\\\\\\":\\\\\\"Platinum X\\\\\\",\\\\\\"xp\\\\\\":8000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.55,\\\\\\"maxBetUnlock\\\\\\":5950,\\\\\\"levelNumber\\\\\\":40}]\\""	2026-01-16 17:22:56.121	2026-01-16 17:22:56.121
ZB4CluoXXAedNIcQf333d	\N	Sapphire	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/sapphire.png	10000000	100	12500	4000	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire I\\\\\\",\\\\\\"xp\\\\\\":10000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.8,\\\\\\"maxBetUnlock\\\\\\":6200,\\\\\\"levelNumber\\\\\\":41},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire II\\\\\\",\\\\\\"xp\\\\\\":11000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.8,\\\\\\"maxBetUnlock\\\\\\":6450,\\\\\\"levelNumber\\\\\\":42},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire III\\\\\\",\\\\\\"xp\\\\\\":14000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.8,\\\\\\"maxBetUnlock\\\\\\":6700,\\\\\\"levelNumber\\\\\\":43},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire IV\\\\\\",\\\\\\"xp\\\\\\":16000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.8,\\\\\\"maxBetUnlock\\\\\\":6950,\\\\\\"levelNumber\\\\\\":44},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire V\\\\\\",\\\\\\"xp\\\\\\":19000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.8,\\\\\\"maxBetUnlock\\\\\\":7200,\\\\\\"levelNumber\\\\\\":45},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire VI\\\\\\",\\\\\\"xp\\\\\\":23000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.85,\\\\\\"maxBetUnlock\\\\\\":7450,\\\\\\"levelNumber\\\\\\":46},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire VII\\\\\\",\\\\\\"xp\\\\\\":26000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.85,\\\\\\"maxBetUnlock\\\\\\":7700,\\\\\\"levelNumber\\\\\\":47},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire VIII\\\\\\",\\\\\\"xp\\\\\\":31000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.85,\\\\\\"maxBetUnlock\\\\\\":7950,\\\\\\"levelNumber\\\\\\":48},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire IX\\\\\\",\\\\\\"xp\\\\\\":35000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.85,\\\\\\"maxBetUnlock\\\\\\":8200,\\\\\\"levelNumber\\\\\\":49},{\\\\\\"levelName\\\\\\":\\\\\\"Sapphire X\\\\\\",\\\\\\"xp\\\\\\":41000000,\\\\\\"dailyBonusMultiplier\\\\\\":1.85,\\\\\\"maxBetUnlock\\\\\\":8450,\\\\\\"levelNumber\\\\\\":50}]\\""	2026-01-16 17:22:56.166	2026-01-16 17:22:56.166
dtYhhMyDHpxgBMB81oH4B	\N	Diamond	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/diamond.png	47000000	100	15000	5000	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Diamond I\\\\\\",\\\\\\"xp\\\\\\":47000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.1,\\\\\\"maxBetUnlock\\\\\\":8950,\\\\\\"levelNumber\\\\\\":51},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond II\\\\\\",\\\\\\"xp\\\\\\":55000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.1,\\\\\\"maxBetUnlock\\\\\\":9450,\\\\\\"levelNumber\\\\\\":52},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond III\\\\\\",\\\\\\"xp\\\\\\":64000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.1,\\\\\\"maxBetUnlock\\\\\\":9950,\\\\\\"levelNumber\\\\\\":53},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond IV\\\\\\",\\\\\\"xp\\\\\\":74000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.1,\\\\\\"maxBetUnlock\\\\\\":10450,\\\\\\"levelNumber\\\\\\":54},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond V\\\\\\",\\\\\\"xp\\\\\\":86000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.1,\\\\\\"maxBetUnlock\\\\\\":10950,\\\\\\"levelNumber\\\\\\":55},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond VI\\\\\\",\\\\\\"xp\\\\\\":100000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.15,\\\\\\"maxBetUnlock\\\\\\":11450,\\\\\\"levelNumber\\\\\\":56},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond VII\\\\\\",\\\\\\"xp\\\\\\":115000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.15,\\\\\\"maxBetUnlock\\\\\\":11950,\\\\\\"levelNumber\\\\\\":57},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond VIII\\\\\\",\\\\\\"xp\\\\\\":131000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.15,\\\\\\"maxBetUnlock\\\\\\":12450,\\\\\\"levelNumber\\\\\\":58},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond IX\\\\\\",\\\\\\"xp\\\\\\":151000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.15,\\\\\\"maxBetUnlock\\\\\\":12950,\\\\\\"levelNumber\\\\\\":59},{\\\\\\"levelName\\\\\\":\\\\\\"Diamond X\\\\\\",\\\\\\"xp\\\\\\":173000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.15,\\\\\\"maxBetUnlock\\\\\\":13450,\\\\\\"levelNumber\\\\\\":60}]\\""	2026-01-16 17:22:56.211	2026-01-16 17:22:56.211
iiib84G4wG4DZLOu6GzWt	\N	Obsidian	https://pub-4569e4e5d557441e896fc4ed5f96de53.r2.dev/vip-icons/obsidian.png	197000000	100	20000	10000	"\\"[{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian I\\\\\\",\\\\\\"xp\\\\\\":197000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.6,\\\\\\"maxBetUnlock\\\\\\":14450,\\\\\\"levelNumber\\\\\\":61},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian II\\\\\\",\\\\\\"xp\\\\\\":227000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.6,\\\\\\"maxBetUnlock\\\\\\":15450,\\\\\\"levelNumber\\\\\\":62},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian III\\\\\\",\\\\\\"xp\\\\\\":263000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.6,\\\\\\"maxBetUnlock\\\\\\":16450,\\\\\\"levelNumber\\\\\\":63},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian IV\\\\\\",\\\\\\"xp\\\\\\":305000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.6,\\\\\\"maxBetUnlock\\\\\\":17450,\\\\\\"levelNumber\\\\\\":64},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian V\\\\\\",\\\\\\"xp\\\\\\":353000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.6,\\\\\\"maxBetUnlock\\\\\\":18450,\\\\\\"levelNumber\\\\\\":65},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian VI\\\\\\",\\\\\\"xp\\\\\\":407000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.65,\\\\\\"maxBetUnlock\\\\\\":19450,\\\\\\"levelNumber\\\\\\":66},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian VII\\\\\\",\\\\\\"xp\\\\\\":467000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.65,\\\\\\"maxBetUnlock\\\\\\":20450,\\\\\\"levelNumber\\\\\\":67},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian VIII\\\\\\",\\\\\\"xp\\\\\\":533000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.65,\\\\\\"maxBetUnlock\\\\\\":21450,\\\\\\"levelNumber\\\\\\":68},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian IX\\\\\\",\\\\\\"xp\\\\\\":613000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.65,\\\\\\"maxBetUnlock\\\\\\":22450,\\\\\\"levelNumber\\\\\\":69},{\\\\\\"levelName\\\\\\":\\\\\\"Obsidian X\\\\\\",\\\\\\"xp\\\\\\":703000000,\\\\\\"dailyBonusMultiplier\\\\\\":2.65,\\\\\\"maxBetUnlock\\\\\\":23450,\\\\\\"levelNumber\\\\\\":70}]\\""	2026-01-16 17:22:56.256	2026-01-16 17:22:56.256
\.


--
-- Data for Name: vip_reward_logs; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.vip_reward_logs (id, user_id, type, amount, currency, claimed, metadata, created_at, updated_at) FROM stdin;
y9r8om4vu3xpirz1z7lnmy2c	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	level_up	0	USD	f	"{\\"rankName\\":\\"Bronze\\",\\"levelName\\":\\"Bronze II\\",\\"oldLevel\\":140,\\"newLevel\\":141}"	2026-02-02 23:44:01.955642	2026-02-02 23:44:01.955642
\.


--
-- Data for Name: wallets; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.wallets (id, user_id, operator_id, fiat_balance_cents, credit_balance, bonus_balance, total_credits_bet, total_credits_won, total_credits_socialized, total_fiat_deposited, total_fiat_cashed_out, bet_count, status, created_at, updated_at, wager_remaining_in_cents, wager_requirement_in_cents) FROM stdin;
ocizukizm24yz767esg2runp	CqnsBhF1fCGB5Ijpa8agVxVflKkuwjF4	xsygS7w3rf4fCyhouse	10000	9800	0	-1	0	0	0	0	-1	active	2026-01-30 19:45:27.941	2026-02-02 23:44:01.953	0	0
\.


--
-- Data for Name: withdrawal_logs; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.withdrawal_logs (id, user_id, amount_cents, status, method, destination, admin_note, processed_by, processed_at, created_at, updated_at, operator_id, wallet_id) FROM stdin;
fbyd9opguiodxzsrtzn3d3t3	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	233257	pending	DEPOSIT_INSTORE_CARD	BH68IDLT906588501YEQ19	\N	\N	\N	2026-01-07 10:08:42.74	2026-01-28 10:03:45.836607	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
wo1ajf09n6bzvjb8o0yi3o0s	GwAChK8Pfb2lxq1yiXKJ08OAcnxu3Bnw	326044	pending	DEPOSIT_INSTORE_CARD	AT676300256008025077	\N	\N	\N	2026-01-12 10:05:59.495	2026-01-28 10:03:49.021908	xsygS7w3rf4fCyhouse	sgdj1ys7417h8v9eb4riwqas
owy5m934iy897d1id08u3dxs	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956911543	pending	DEPOSIT_INSTORE_CASH	PS26QZQG385061006173008875074	\N	\N	\N	2026-01-12 10:07:02.714	2026-01-28 10:03:49.13444	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
y74dmswd1x10v6265ftllndq	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956912717	pending	DEPOSIT_CASHAPP	CZ3630109001587070670089	\N	\N	\N	2026-01-12 15:21:58.3	2026-01-28 10:03:49.228332	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
nfe61stnvu0vinh9bjodizxl	GwAChK8Pfb2lxq1yiXKJ08OAcnxu3Bnw	5203090	pending	DEPOSIT_CASHAPP	VG03VEGE7203203101091436	\N	\N	\N	2026-01-12 22:37:28.521	2026-01-28 10:03:49.60404	xsygS7w3rf4fCyhouse	sgdj1ys7417h8v9eb4riwqas
bkcbws41bt29puac9d17jfrt	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956912128	pending	DEPOSIT_INSTORE_CASH	SK1205090077539841120669	\N	\N	\N	2026-01-16 23:34:21.872	2026-01-28 10:03:56.516647	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
uaiegf3gp08sanijb7ytl10z	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	812339669	pending	DEPOSIT_INSTORE_CASH	KW92GGMO421G25744J63RIO16W6513	\N	\N	\N	2026-01-16 23:35:33.453	2026-01-28 10:03:56.620772	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
fa573bpdm4rep86sc8v366rm	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	812340945	pending	DEPOSIT_CASHAPP	GE64MD5600139651022094	\N	\N	\N	2026-01-22 15:48:00.683	2026-01-28 10:04:03.672909	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
x5xmcm344iz4cguobrb74m4s	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956913255	pending	DEPOSIT_INSTORE_CASH	CZ5928689782670649203001	\N	\N	\N	2026-01-26 10:08:15.237	2026-01-28 10:04:08.927189	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
ayda5o0d7sms6c26utr5v41l	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	6120	pending	DEPOSIT_CASHAPP	LU58846832829O77E15N	\N	\N	\N	2026-01-07 16:38:05.555	2026-01-28 10:03:46.411963	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
f1fqriwta4qbsi13tn7hsx33	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	270778334	pending	DEPOSIT_INSTORE_CARD	FR110620306794204424O385429	\N	\N	\N	2026-01-13 21:52:14.301	2026-01-28 10:03:51.964954	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
nke24vf8j3455go80l3ud7zr	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956913647	pending	DEPOSIT_CASHAPP	AE757640027050100399947	\N	\N	\N	2026-01-13 21:53:26.268	2026-01-28 10:03:52.11467	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
ro64z2n5stsgzsnrxl4h3vb0	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956913991	pending	DEPOSIT_INSTORE_CASH	LV37RZBI578406643T8TR	\N	\N	\N	2026-01-14 02:33:56.79	2026-01-28 10:03:52.542635	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
ty7gm9jwtpxtftg0z94zcbvc	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	812340622	pending	DEPOSIT_INSTORE_CARD	AD39818770265078M32659J5	\N	\N	\N	2026-01-19 21:35:20.798	2026-01-28 10:04:00.230909	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
iukded4fqcyjbbgc2pi8sozt	GwAChK8Pfb2lxq1yiXKJ08OAcnxu3Bnw	1331832824	pending	DEPOSIT_CASHAPP	AT430152201006061584	\N	\N	\N	2026-01-20 03:42:38.859	2026-01-28 10:04:00.326575	xsygS7w3rf4fCyhouse	sgdj1ys7417h8v9eb4riwqas
faklm0rit70urjyz3rosqnzy	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	812340261	pending	DEPOSIT_CASHAPP	JO89VLCH9006424001006320053724	\N	\N	\N	2026-01-20 03:43:52.552	2026-01-28 10:04:00.424737	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
ale4y42rmnsuxkq6c7psi0hz	GwAChK8Pfb2lxq1yiXKJ08OAcnxu3Bnw	7429	pending	DEPOSIT_INSTORE_CASH	HU13712590619065546305539809	\N	\N	\N	2026-01-07 23:07:25.817	2026-01-28 10:03:47.049428	xsygS7w3rf4fCyhouse	sgdj1ys7417h8v9eb4riwqas
nmgut7le3pley0r9i3v97xiu	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	916425	pending	DEPOSIT_INSTORE_CASH	CY2269030035R56N26689D280266	\N	\N	\N	2026-01-07 23:08:33.099	2026-01-28 10:03:47.184536	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
u2ex0k53tcancyhk02qkjq0e	GwAChK8Pfb2lxq1yiXKJ08OAcnxu3Bnw	22458	pending	DEPOSIT_INSTORE_CARD	DO91YAEA68690909903204010490	\N	\N	\N	2026-01-08 10:04:52.153	2026-01-28 10:03:47.305882	xsygS7w3rf4fCyhouse	sgdj1ys7417h8v9eb4riwqas
ty1s8hj4o387cyf4p2o2rnco	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956914013	pending	DEPOSIT_CASHAPP	HR7449409220590751278	\N	\N	\N	2026-01-14 22:56:43.337	2026-01-28 10:03:54.283349	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
xgo8iu3c8oyd56v1c15a7lzv	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956915962	pending	DEPOSIT_INSTORE_CARD	BR9501380026052800099118082C9	\N	\N	\N	2026-01-15 10:08:22.772	2026-01-28 10:03:54.695836	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
lkq1uso7uzrw4lkk93bqyngn	GwAChK8Pfb2lxq1yiXKJ08OAcnxu3Bnw	1331833126	pending	DEPOSIT_CASHAPP	GE59GM2506189030134018	\N	\N	\N	2026-01-15 10:09:32.65	2026-01-28 10:03:54.785325	xsygS7w3rf4fCyhouse	sgdj1ys7417h8v9eb4riwqas
r3ydvk23gvt8x37d4cqeg6bo	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956912776	pending	DEPOSIT_INSTORE_CASH	BE89079007120364	\N	\N	\N	2026-01-22 10:08:10.884	2026-01-28 10:04:03.027182	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
yx24xh9dfc3loq4sfec0psa7	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	812341433	pending	DEPOSIT_CASHAPP	VG53NIGG3402440080020873	\N	\N	\N	2026-01-24 17:52:38.54	2026-01-28 10:04:06.017233	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
uh98chu3x1kyr09513jxy4p2	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	812342900	pending	DEPOSIT_INSTORE_CASH	RS05651387930010040092	\N	\N	\N	2026-01-25 01:45:53.118	2026-01-28 10:04:06.544971	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
sxoildfx22jq1pj7k7maskum	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	14674410	pending	DEPOSIT_INSTORE_CASH	VG39THUW5006005321700680	\N	\N	\N	2026-01-10 10:04:50.895	2026-01-28 10:03:48.088959	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
f451f0vx6n4kkt0eut5mk8dl	GwAChK8Pfb2lxq1yiXKJ08OAcnxu3Bnw	1331832922	pending	DEPOSIT_INSTORE_CARD	GL5300256040060050	\N	\N	\N	2026-01-15 17:45:44.432	2026-01-28 10:03:55.221229	xsygS7w3rf4fCyhouse	sgdj1ys7417h8v9eb4riwqas
eaew8g1j2bgdkc1h0wi4hj3r	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956914346	pending	DEPOSIT_CASHAPP	CY5601985927104I47175926O6T6	\N	\N	\N	2026-01-25 01:47:03.891	2026-01-28 10:04:06.710618	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
ppsyvlj93iekk0ld1ovrulay	5FRZ3cWEwxd8X1oCxgZ1EpgFck66ygg6	66592	pending	DEPOSIT_CASHAPP	RS10009707613681004037	\N	\N	\N	2026-01-25 01:48:08.764	2026-01-28 10:04:06.824664	xsygS7w3rf4fCyhouse	o14oelfw99lcbenqqr6kmc03
jzehtkwb7wh4tb71i69275fk	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	812340282	pending	DEPOSIT_INSTORE_CARD	FR13030024544073730798CU615	\N	\N	\N	2026-01-25 07:11:41.987	2026-01-28 10:04:07.347802	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
szbe84o9qhuztcfpyg9zwlqr	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956912391	pending	DEPOSIT_INSTORE_CASH	PT96460050096001886569173	\N	\N	\N	2026-01-25 07:12:48.98	2026-01-28 10:04:07.480594	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
qikuvq7ylfyco3xohjh7r62y	5FRZ3cWEwxd8X1oCxgZ1EpgFck66ygg6	1045725	pending	DEPOSIT_INSTORE_CASH	BG44RQJW00726894V55750	\N	\N	\N	2026-01-25 07:13:54.918	2026-01-28 10:04:07.643792	xsygS7w3rf4fCyhouse	o14oelfw99lcbenqqr6kmc03
aj22q7ei04adgdouijz1nks4	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956913821	pending	DEPOSIT_INSTORE_CASH	LB2291111Q0K0662010M120859Q3	\N	\N	\N	2026-01-25 10:08:04.98	2026-01-28 10:04:08.193626	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
qvnzfr4basps1y7w3iq688yr	5FRZ3cWEwxd8X1oCxgZ1EpgFck66ygg6	16736429	pending	DEPOSIT_INSTORE_CASH	SM07S3300870064E61L81506904	\N	\N	\N	2026-01-25 10:09:11.951	2026-01-28 10:04:08.301692	xsygS7w3rf4fCyhouse	o14oelfw99lcbenqqr6kmc03
y18733pebwpxfzwpx5oeaukd	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	812340648	pending	DEPOSIT_CASHAPP	AT395357300242550790	\N	\N	\N	2026-01-25 10:10:16.068	2026-01-28 10:04:08.407499	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
tf75e5tczlksz3xx4xdcchjr	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	112770	pending	DEPOSIT_INSTORE_CASH	GB51FCGH86090700502008	\N	\N	\N	2026-01-12 10:04:49.024	2026-01-28 10:03:48.871744	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
yqpqaqqinz6w8g05i0b57xlp	GwAChK8Pfb2lxq1yiXKJ08OAcnxu3Bnw	1331833984	pending	DEPOSIT_INSTORE_CASH	SM90H1370090036JN553C522NID	\N	\N	\N	2026-01-16 17:55:40.773	2026-01-28 10:03:56.069961	xsygS7w3rf4fCyhouse	sgdj1ys7417h8v9eb4riwqas
rtvzvz4b6vhd9mor1qa06v6p	GwAChK8Pfb2lxq1yiXKJ08OAcnxu3Bnw	83239425	pending	DEPOSIT_INSTORE_CARD	HU92004300444008819098809388	\N	\N	\N	2026-01-13 05:35:47.565	2026-01-28 10:03:50.045827	xsygS7w3rf4fCyhouse	sgdj1ys7417h8v9eb4riwqas
a3rk8azvxvj98cm8c1o3w5gv	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956912779	pending	DEPOSIT_CASHAPP	GB79NOYO26949001686778	\N	\N	\N	2026-01-13 05:36:55.448	2026-01-28 10:03:50.154164	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
sv2vm22thzb9ngo51gnto6vv	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956912816	pending	DEPOSIT_CASHAPP	MC9840070069887936T3724K317	\N	\N	\N	2026-01-17 10:08:20.679	2026-01-28 10:03:57.406249	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
fe1895rihzvrah0bid7rj5of	GwAChK8Pfb2lxq1yiXKJ08OAcnxu3Bnw	1331833075	pending	DEPOSIT_INSTORE_CARD	AT920039416001250170	\N	\N	\N	2026-01-18 10:04:44.707	2026-01-28 10:03:57.505621	xsygS7w3rf4fCyhouse	sgdj1ys7417h8v9eb4riwqas
s5xyrxswx4ain27gpprcoost	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956912724	pending	DEPOSIT_CASHAPP	SK9607200200206430076075	\N	\N	\N	2026-01-18 10:05:46.781	2026-01-28 10:03:57.612957	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
mo4cx0hxq5lmccw19dduoy3p	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956911621	pending	DEPOSIT_CASHAPP	CY540020334428362567S3735799	\N	\N	\N	2026-01-26 15:23:28.768	2026-01-28 10:04:09.491216	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
um5fauol4mikjs5lyciax9aw	5FRZ3cWEwxd8X1oCxgZ1EpgFck66ygg6	159855818	pending	DEPOSIT_INSTORE_CASH	XK560461178800337351	\N	\N	\N	2026-01-26 15:24:33.414	2026-01-28 10:04:09.60798	xsygS7w3rf4fCyhouse	o14oelfw99lcbenqqr6kmc03
mlqju99udkj91thjrtftyivj	GwAChK8Pfb2lxq1yiXKJ08OAcnxu3Bnw	1331832744	pending	DEPOSIT_INSTORE_CASH	PL14707660049006392093058175	\N	\N	\N	2026-01-26 15:25:38.398	2026-01-28 10:04:09.702932	xsygS7w3rf4fCyhouse	sgdj1ys7417h8v9eb4riwqas
x9bkplcaxrlgeb16rgvp4iw9	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	1813095	pending	DEPOSIT_CASHAPP	BE87148080458008	\N	\N	\N	2026-01-13 10:08:18.016	2026-01-28 10:03:50.92201	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
o3cudgv0txeiakvb841b70n6	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	812342853	pending	DEPOSIT_INSTORE_CARD	QA24LAXS9X4378OR18264892232IM	\N	\N	\N	2026-01-18 10:10:24.317	2026-01-28 10:03:58.107235	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
lbp0vvgovgq5bitnj35nuot3	GwAChK8Pfb2lxq1yiXKJ08OAcnxu3Bnw	1331832837	pending	DEPOSIT_INSTORE_CASH	IS070060203978189155413753	\N	\N	\N	2026-01-18 17:02:00.912	2026-01-28 10:03:58.213361	xsygS7w3rf4fCyhouse	sgdj1ys7417h8v9eb4riwqas
h7vz3chvme5fr6gfgt37r6n9	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956912393	pending	DEPOSIT_INSTORE_CARD	GT33F2800Y6689YW0S890478V75G	\N	\N	\N	2026-01-18 17:03:01.702	2026-01-28 10:03:58.334439	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
u04ksku7uvnkr1zidy31kha9	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	812340318	pending	DEPOSIT_CASHAPP	CH2990064083014307836	\N	\N	\N	2026-01-22 20:57:42.952	2026-01-28 10:04:04.22161	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
rq934wkstmxg6yyvt04svcim	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956913985	pending	DEPOSIT_CASHAPP	AT532725494900860603	\N	\N	\N	2026-01-23 10:08:15.973	2026-01-28 10:04:04.711682	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
pbwfbvlm1hpabwpfqcgov0ci	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	270777690	pending	DEPOSIT_CASHAPP	AT460900390466005381	\N	\N	\N	2026-01-13 16:39:43.232	2026-01-28 10:03:51.394512	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
nmk9jsa5xfylbt78p5253qj0	GwAChK8Pfb2lxq1yiXKJ08OAcnxu3Bnw	1331833422	pending	DEPOSIT_CASHAPP	MT69AQWK090818I4729213266H14I8K	\N	\N	\N	2026-01-13 21:51:04.072	2026-01-28 10:03:51.788815	xsygS7w3rf4fCyhouse	sgdj1ys7417h8v9eb4riwqas
wkybj4ipthii81vpji0jfk9w	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956912882	pending	DEPOSIT_INSTORE_CASH	CZ3142950030060645005007	\N	\N	\N	2026-01-19 16:22:11.922	2026-01-28 10:03:59.397025	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
ll31y3a3z9skzy635mj00n32	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956912910	pending	DEPOSIT_INSTORE_CARD	BG34CIXJ4836407860L370	\N	\N	\N	2026-01-24 10:08:20.391	2026-01-28 10:04:05.217415	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
uyz8yipga1kkrw7pydboc5rf	GwAChK8Pfb2lxq1yiXKJ08OAcnxu3Bnw	1331845762	pending	DEPOSIT_INSTORE_CARD	XK155259431180092068	\N	\N	\N	2026-01-24 10:09:30.474	2026-01-28 10:04:05.323003	xsygS7w3rf4fCyhouse	sgdj1ys7417h8v9eb4riwqas
zit8wekkut1q4uw5oyf68uz8	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956914418	pending	DEPOSIT_CASHAPP	TL302556426006060010023	\N	\N	\N	2026-01-14 10:08:17.498	2026-01-28 10:03:52.985696	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
v50ik7ti4oq9rl4j2odtockk	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	270779949	pending	DEPOSIT_INSTORE_CARD	ES7602811093780065070093	\N	\N	\N	2026-01-14 10:09:20.766	2026-01-28 10:03:53.094774	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
ler3sbgn400jj65u86jf4z7g	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	812342132	pending	DEPOSIT_CASHAPP	GB37GZFZ00200721002795	\N	\N	\N	2026-01-20 10:08:08.805	2026-01-28 10:04:00.922482	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
va5cf5nxjlb4tt0q8mamream	xunuVm6ZT2kJwyq2zYBKiLJtUhYUmtCo	956912247	pending	DEPOSIT_INSTORE_CASH	MT89OSII490030D9523AHO057E66622	\N	\N	\N	2026-01-14 17:18:50.33	2026-01-28 10:03:53.571748	xsygS7w3rf4fCyhouse	jf7pkgpb3e909ow73t8bbdzb
t1pvoin9rkmgfn255whoop8y	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	812344454	pending	DEPOSIT_INSTORE_CARD	ES9505330585052006508034	\N	\N	\N	2026-01-14 17:19:53.729	2026-01-28 10:03:53.706394	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
e2e8153z00wpbek6zr5tz1lm	GwAChK8Pfb2lxq1yiXKJ08OAcnxu3Bnw	1331834791	pending	DEPOSIT_INSTORE_CARD	RS77217580092324065295	\N	\N	\N	2026-01-14 22:52:13.219	2026-01-28 10:03:53.816669	xsygS7w3rf4fCyhouse	sgdj1ys7417h8v9eb4riwqas
kx4nkrsyafhp5f2ue4huqwwb	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	812340173	pending	DEPOSIT_INSTORE_CARD	HR0328540088028730044	\N	\N	\N	2026-01-20 23:52:05.586	2026-01-28 10:04:01.880947	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
y7g0kdpak0hq1t3odtjxlztl	GwAChK8Pfb2lxq1yiXKJ08OAcnxu3Bnw	1331833382	pending	DEPOSIT_INSTORE_CARD	SI54005550511509035	\N	\N	\N	2026-01-21 04:12:23.905	2026-01-28 10:04:01.978501	xsygS7w3rf4fCyhouse	sgdj1ys7417h8v9eb4riwqas
fdz76tf2wib31cb1mjzllqit	ZK3QwVkgG1GGRTy6WGB6Q0NBmWI6Re1s	812340937	pending	DEPOSIT_INSTORE_CARD	BR7813009028093820025661004T3	\N	\N	\N	2026-01-21 10:04:52.956	2026-01-28 10:04:02.102704	xsygS7w3rf4fCyhouse	wjk47u1dbhgou4vb25kx0t9f
rsoac7j9lxbirzlx5g0yuxdo	GwAChK8Pfb2lxq1yiXKJ08OAcnxu3Bnw	1331832409	pending	DEPOSIT_INSTORE_CARD	BA666180893290110163	\N	\N	\N	2026-01-27 10:08:23.119	2026-01-28 10:04:10.21355	xsygS7w3rf4fCyhouse	sgdj1ys7417h8v9eb4riwqas
\.


--
-- Name: __drizzle_migrations_id_seq; Type: SEQUENCE SET; Schema: drizzle; Owner: neondb_owner
--

SELECT pg_catalog.setval('drizzle.__drizzle_migrations_id_seq', 1, false);


--
-- Name: __drizzle_migrations __drizzle_migrations_pkey; Type: CONSTRAINT; Schema: drizzle; Owner: neondb_owner
--

ALTER TABLE ONLY drizzle.__drizzle_migrations
    ADD CONSTRAINT __drizzle_migrations_pkey PRIMARY KEY (id);


--
-- Name: accounts accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT accounts_pkey PRIMARY KEY (id);


--
-- Name: activities activities_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.activities
    ADD CONSTRAINT activities_pkey PRIMARY KEY (id);


--
-- Name: affiliate_withdrawals affiliate_withdrawals_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.affiliate_withdrawals
    ADD CONSTRAINT affiliate_withdrawals_pkey PRIMARY KEY (id);


--
-- Name: agent_tree agent_tree_ancestor_id_descendant_id_pk; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.agent_tree
    ADD CONSTRAINT agent_tree_ancestor_id_descendant_id_pk PRIMARY KEY (ancestor_id, descendant_id);


--
-- Name: api_keys api_keys_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.api_keys
    ADD CONSTRAINT api_keys_pkey PRIMARY KEY (id);


--
-- Name: bet_logs bet_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.bet_logs
    ADD CONSTRAINT bet_logs_pkey PRIMARY KEY (id);


--
-- Name: blackjack_games blackjack_games_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.blackjack_games
    ADD CONSTRAINT blackjack_games_pkey PRIMARY KEY (id);


--
-- Name: blackjack_message blackjack_message_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.blackjack_message
    ADD CONSTRAINT blackjack_message_pkey PRIMARY KEY (id);


--
-- Name: client_levels client_levels_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.client_levels
    ADD CONSTRAINT client_levels_pkey PRIMARY KEY (id);


--
-- Name: deposit_logs deposit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.deposit_logs
    ADD CONSTRAINT deposit_logs_pkey PRIMARY KEY (id);


--
-- Name: game_sessions game_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.game_sessions
    ADD CONSTRAINT game_sessions_pkey PRIMARY KEY (id);


--
-- Name: games games_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.games
    ADD CONSTRAINT games_pkey PRIMARY KEY (id);


--
-- Name: operator_daily_stats operator_daily_stats_operator_id_date_pk; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.operator_daily_stats
    ADD CONSTRAINT operator_daily_stats_operator_id_date_pk PRIMARY KEY (operator_id, date);


--
-- Name: operators operators_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.operators
    ADD CONSTRAINT operators_pkey PRIMARY KEY (id);


--
-- Name: permissions permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.permissions
    ADD CONSTRAINT permissions_pkey PRIMARY KEY (id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: redtiger_settings redtiger_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.redtiger_settings
    ADD CONSTRAINT redtiger_settings_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);


--
-- Name: spin_logs spin_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.spin_logs
    ADD CONSTRAINT spin_logs_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: users users_referral_code_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_referral_code_unique UNIQUE (referral_code);


--
-- Name: verifications verifications_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.verifications
    ADD CONSTRAINT verifications_pkey PRIMARY KEY (id);


--
-- Name: vip_ranks vip_ranks_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.vip_ranks
    ADD CONSTRAINT vip_ranks_pkey PRIMARY KEY (id);


--
-- Name: vip_reward_logs vip_reward_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.vip_reward_logs
    ADD CONSTRAINT vip_reward_logs_pkey PRIMARY KEY (id);


--
-- Name: wallets wallets_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.wallets
    ADD CONSTRAINT wallets_pkey PRIMARY KEY (id);


--
-- Name: withdrawal_logs withdrawal_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.withdrawal_logs
    ADD CONSTRAINT withdrawal_logs_pkey PRIMARY KEY (id);


--
-- Name: activities_created_at_index; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX activities_created_at_index ON public.activities USING btree (created_at DESC NULLS LAST);


--
-- Name: activities_entity_id_index; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX activities_entity_id_index ON public.activities USING btree ("entityId");


--
-- Name: activities_table_name_index; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX activities_table_name_index ON public.activities USING btree ("tableName");


--
-- Name: activities_tx_id_index; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX activities_tx_id_index ON public.activities USING btree (((tx ->> 'id'::text)));


--
-- Name: activities_type_index; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX activities_type_index ON public.activities USING btree (type);


--
-- Name: activities_user_id_index; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX activities_user_id_index ON public.activities USING btree ("userId");


--
-- Name: agent_tree_depth_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX agent_tree_depth_idx ON public.agent_tree USING btree (depth);


--
-- Name: agent_tree_descendant_id_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX agent_tree_descendant_id_idx ON public.agent_tree USING btree (descendant_id);


--
-- Name: accounts accounts_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT accounts_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: activities activities_userId_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.activities
    ADD CONSTRAINT "activities_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: affiliate_withdrawals affiliate_withdrawals_agent_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.affiliate_withdrawals
    ADD CONSTRAINT affiliate_withdrawals_agent_id_users_id_fk FOREIGN KEY (agent_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: affiliate_withdrawals affiliate_withdrawals_processed_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.affiliate_withdrawals
    ADD CONSTRAINT affiliate_withdrawals_processed_by_users_id_fk FOREIGN KEY (processed_by) REFERENCES public.users(id);


--
-- Name: agent_tree agent_tree_ancestor_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.agent_tree
    ADD CONSTRAINT agent_tree_ancestor_id_users_id_fk FOREIGN KEY (ancestor_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: agent_tree agent_tree_descendant_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.agent_tree
    ADD CONSTRAINT agent_tree_descendant_id_users_id_fk FOREIGN KEY (descendant_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: api_keys api_keys_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.api_keys
    ADD CONSTRAINT api_keys_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: products products_operator_id_operators_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_operator_id_operators_id_fk FOREIGN KEY (operator_id) REFERENCES public.operators(id);


--
-- Name: sessions sessions_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: users users_active_operator_id_operators_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_active_operator_id_operators_id_fk FOREIGN KEY (active_operator_id) REFERENCES public.operators(id);


--
-- Name: users users_active_wallet_id_wallets_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_active_wallet_id_wallets_id_fk FOREIGN KEY (active_wallet_id) REFERENCES public.wallets(id);


--
-- Name: cashflow_api_pub; Type: PUBLICATION; Schema: -; Owner: neondb_owner
--

CREATE PUBLICATION cashflow_api_pub WITH (publish = 'insert, update, delete, truncate');


ALTER PUBLICATION cashflow_api_pub OWNER TO neondb_owner;

--
-- Name: cashflow_api_pub users; Type: PUBLICATION TABLE; Schema: public; Owner: neondb_owner
--

ALTER PUBLICATION cashflow_api_pub ADD TABLE ONLY public.users;


--
-- Name: cashflow_api_pub wallets; Type: PUBLICATION TABLE; Schema: public; Owner: neondb_owner
--

ALTER PUBLICATION cashflow_api_pub ADD TABLE ONLY public.wallets;


--
-- PostgreSQL database dump complete
--

\unrestrict tNqG0CMweEO4kdRFfECB3hiTeQqVFF2OHbojJSbd1mH9nBJkJBlLrvvHDaDhXka


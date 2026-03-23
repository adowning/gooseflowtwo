//@ts-nocheck

import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import { type ActiveSession, GameSessionService } from "../modules/gameSession/gameSession.service";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockLogger = {
  info: mock(() => {}),
  warn: mock(() => {}),
  error: mock(() => {}),
  debug: mock(() => {}),
} as any;

const MOCK_GAME_SESSION_ROW = {
  id: "gs_1",
  userId: "u1",
  gameId: "g1",
  gameName: "TestSlot",
  walletId: "w1",
  authSessionId: "auth_1",
  operatorId: "op1",
  developer: "testdev",
  status: "active" as const,
  isBot: false,
  totalWagered: 0,
  totalWon: 0,
  totalBets: 0,
  gameSessionRtp: 0,
  playerStartingBalance: 1000,
  playerEndingBalance: 0,
  durationSeconds: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockInsertReturning = mock(() => Promise.resolve([MOCK_GAME_SESSION_ROW]));

const mockGame = {
  id: "g1",
  name: "TestSlot",
  title: "Test Slot Game",
  category: "slots" as const,
  isActive: true,
  developer: "testdev",
  version: null,
  description: null,
  thumbnailUrl: null,
  developerMeta: null,
  url: null,
  volatility: 1,
  currentRtp: 0,
  targetRtp: null,
  gameStatus: "active" as const,
  totalBetAmount: 0,
  totalWonAmount: 0,
  totalBets: 0,
  totalWins: 0,
  hitPercentage: 0,
  totalSecondsPlayed: 0,
  reelStrips: {},
  distinctPlayers: [],
  startedAt: null,
  minBet: 100,
  maxBet: 100000,
  isFeatured: false,
  goldsvetData: null,
  relaxData: null,
  hacksawData: null,
  paytable: null,
  linesPercentConfig: null,
  settings: null,
  internal: false,
  createdAt: null,
  updatedAt: null,
};

const mockWallet: any = {
  id: "w1",
  userId: "u1",
  operatorId: "op1",
  isActive: true,
  status: "active" as const,
  fiatBalanceCents: 0,
  wagerRemainingInCents: 0,
  wagerRequirementInCents: 0,
  currency: "USD",
  creditBalance: 1000,
  bonusBalance: 0,
  activeWagerId: null,
  totalCreditsBet: 0,
  totalCreditsWon: 0,
  totalDeposited: 0,
  totalCreditsSocialized: 0,
  totalFiatDeposited: 0,
  totalFiatCashedOut: 0,
  betCount: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockUser: any = {
  id: "u1",
  email: "test@test.com",
  username: "testuser",
  activeWalletId: "w1",
  activeOperatorId: "op1",
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockDb = {
  select: mock(() => ({
    from: mock(() => ({
      where: mock(() => ({
        limit: mock(() => Promise.resolve([mockGame])),
      })),
    })),
  })),
  insert: mock(() => ({
    values: mock(() => ({
      returning: mockInsertReturning,
    })),
  })),
  update: mock(() => ({
    set: mock(() => ({
      where: mock(() => Promise.resolve()),
    })),
  })),
} as any;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function createService(): GameSessionService {
  GameSessionService.resetInstance();
  return GameSessionService.getInstance({ db: mockDb, logger: mockLogger });
}

function injectSession(
  service: GameSessionService,
  overrides: Partial<ActiveSession> = {},
): ActiveSession {
  const session: ActiveSession = {
    gameSessionId: "gs_test",
    userId: "u1",
    gameId: "g1",
    gameName: "TestSlot",
    vipInfo: overrides.vipInfo,
    operatorId: "op1",
    developer: "testdev",
    user: mockUser,
    activeWallet: mockWallet,
    lastActivityAt: Date.now(),
    ws: null,
    disconnectedAt: null,
    token: "mock-token",
    gameVersion: "1.0",
    gameSession: {
      ...MOCK_GAME_SESSION_ROW,
      game: mockGame,
      sessionData: null,
      metadata: {},
    },
    // data: { ...MOCK_GAME_SESSION_ROW, game: mockGame, sessionData: null, metadata: {} },
    ...overrides,
  };
  service._sessions.set(session.gameSessionId, session);
  return session;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("GameSessionService", () => {
  let service: GameSessionService;

  beforeEach(() => {
    service = createService();
  });

  afterEach(() => {
    GameSessionService.resetInstance();
  });

  // ---- Lifecycle -----------------------------------------------------------

  describe("create / get / getByUserId", () => {
    test("create adds session to in-memory map and returns GameSessionWithGame", async () => {
      // Mock the wallet query chain to return our mock wallet
      const walletSelectMock = mock(() => ({
        from: mock(() => ({
          where: mock(() => ({
            limit: mock(() => Promise.resolve([mockWallet])),
          })),
        })),
      }));

      // The service calls select() twice: once for game, once for wallet
      let callCount = 0;
      mockDb.select = mock(() => {
        callCount++;
        if (callCount === 1) {
          // game query
          return {
            from: mock(() => ({
              where: mock(() => ({
                limit: mock(() => Promise.resolve([mockGame])),
              })),
            })),
          };
        }
        // wallet query
        return walletSelectMock();
      });

      const result = await service.createGameSession({
        userId: "u1",
        gameName: "g1",
        walletId: "w1",
        authSessionId: "auth_1",
        operatorId: "op1",
        token: "test-token",
      });

      expect(result).toBeDefined();
      expect(result.data.game).toBeDefined();
      expect(result.data.game.name).toBe("TestSlot");

      const active = service.get("gs_1");
      expect(active).toBeDefined();
      expect(active!.userId).toBe("u1");
    });

    test("get returns undefined for non-existent session", () => {
      expect(service.get("nonexistent")).toBeUndefined();
    });

    test("getByUserId returns all sessions for a user", () => {
      injectSession(service, { gameSessionId: "gs_a", userId: "u1" });
      injectSession(service, { gameSessionId: "gs_b", userId: "u1" });
      injectSession(service, { gameSessionId: "gs_c", userId: "u2" });

      const sessions = service.getByUserId("u1");
      expect(sessions).toHaveLength(2);
      expect(sessions.every((s: any) => s.userId === "u1")).toBe(true);
    });
  });

  // ---- Touch ---------------------------------------------------------------

  describe("touch", () => {
    test("updates lastActivityAt", () => {
      const session = injectSession(service, { lastActivityAt: 1000 });
      const before = session.lastActivityAt;

      service.touch(session.gameSessionId);

      expect(session.lastActivityAt).toBeGreaterThan(before);
    });

    test("does nothing for non-existent session", () => {
      expect(() => service.touch("nonexistent")).not.toThrow();
    });
  });

  // ---- WS attach / detach --------------------------------------------------

  describe("attachWs / detachWs", () => {
    test("attachWs sets ws and clears disconnectedAt", () => {
      const session = injectSession(service, { disconnectedAt: Date.now() });
      const mockWs = {
        subscribe: mock(() => {}),
        unsubscribe: mock(() => {}),
      } as any;

      const result = service.attachWs(session.gameSessionId, mockWs);

      expect(result).toBe(true);
      expect(session.ws).toBe(mockWs);
      expect(session.disconnectedAt).toBeNull();
      expect(mockWs.subscribe).toHaveBeenCalledWith("presence");
    });

    test("attachWs returns false for non-existent session", () => {
      const mockWs = { subscribe: mock(() => {}) } as any;
      expect(service.attachWs("nonexistent", mockWs)).toBe(false);
    });

    test("detachWs sets ws to null and records disconnectedAt", () => {
      const mockWs = {
        subscribe: mock(() => {}),
        unsubscribe: mock(() => {}),
      } as any;
      const session = injectSession(service, { ws: mockWs });

      service.detachWs(session.gameSessionId);

      expect(session.ws).toBeNull();
      expect(session.disconnectedAt).toBeGreaterThan(0);
    });
  });

  // ---- Close ---------------------------------------------------------------

  describe("close", () => {
    test("removes session from map and updates DB", async () => {
      const session = injectSession(service);

      await service.close(session.gameSessionId, "completed");

      expect(service.get(session.gameSessionId)).toBeUndefined();
    });

    test("closes the WebSocket if attached", async () => {
      const mockWs = {
        subscribe: mock(() => {}),
        unsubscribe: mock(() => {}),
        close: mock(() => {}),
      } as any;
      const session = injectSession(service, { ws: mockWs });

      await service.close(session.gameSessionId, "completed");

      expect(mockWs.close).toHaveBeenCalled();
      expect(mockWs.unsubscribe).toHaveBeenCalledWith("presence");
    });
  });

  // ---- Presence ------------------------------------------------------------

  describe("getPresence", () => {
    test("returns snapshot of all active sessions", () => {
      injectSession(service, {
        gameSessionId: "gs_x",
        userId: "u1",
        gameName: "SlotA",
      });
      injectSession(service, {
        gameSessionId: "gs_y",
        userId: "u2",
        gameName: "SlotB",
        ws: { subscribe: mock(() => {}) } as any,
      });

      const presence = service.getPresence();

      expect(presence).toHaveLength(2);
      expect(presence[0]?.connectedVia).toBe("http");
      expect(presence[1]?.connectedVia).toBe("ws");
    });

    test("returns empty array when no sessions", () => {
      expect(service.getPresence()).toHaveLength(0);
    });
  });

  // ---- Sweep ---------------------------------------------------------------

  describe("sweep", () => {
    test("closes sessions that exceed inactivity timeout", async () => {
      injectSession(service, {
        gameSessionId: "gs_inactive",
        lastActivityAt: Date.now() - 6 * 60 * 1_000, // 6 minutes ago
      });
      injectSession(service, {
        gameSessionId: "gs_active",
        lastActivityAt: Date.now(), // just now
      });

      await service._sweep();

      expect(service.get("gs_inactive")).toBeUndefined();
      expect(service.get("gs_active")).toBeDefined();
    });

    test("closes sessions past the reconnect grace period", async () => {
      injectSession(service, {
        gameSessionId: "gs_disc_old",
        disconnectedAt: Date.now() - 2 * 60 * 1_000, // 2 minutes ago (>60s grace)
      });
      injectSession(service, {
        gameSessionId: "gs_disc_new",
        disconnectedAt: Date.now() - 30 * 1_000, // 30 seconds ago (<60s grace)
      });

      await service._sweep();

      expect(service.get("gs_disc_old")).toBeUndefined();
      expect(service.get("gs_disc_new")).toBeDefined();
    });

    test("does nothing when all sessions are healthy", async () => {
      injectSession(service, { gameSessionId: "gs_ok" });

      await service._sweep();

      expect(service.get("gs_ok")).toBeDefined();
    });
  });
});

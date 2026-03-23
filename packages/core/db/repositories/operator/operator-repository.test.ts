/**
 * @file repositories/operator/operator-repository.test.ts
 * @description Unit tests for operator repository caching features.
 * Tests write-back caching, read-through, and cache invalidation.
 */

import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import type { OperatorWithProducts } from "../../tables/types";
import { OperatorPersistenceAdapter } from "./operator-persistence";
import { OperatorRepository, type OperatorRepositoryConfig } from "./operator-repository";

// ---------------------------------------------------------------------------
// Mock Redis (inline for package isolation)
// ---------------------------------------------------------------------------

interface MockRedis {
  store: Map<string, { value: string; ttl?: number; expiry?: number }>;
  listStore: Map<string, string[]>;
  keys: (pattern: string) => string[];
  get: (key: string) => Promise<string | null>;
  set: (
    key: string,
    value: string,
    mode?: "EX" | "PX" | "EXAT" | "PXAT" | "KEEPTTL",
    ttlOrExpiry?: number,
  ) => Promise<"OK">;
  del: (...keys: string[]) => Promise<number>;
  exists: (...keys: string[]) => Promise<number>;
  expire: (key: string, seconds: number) => Promise<number>;
  ttl: (key: string) => Promise<number>;
  rpush: (key: string, ...values: string[]) => Promise<number>;
  lpop: (key: string) => Promise<string | null>;
  lrange: (key: string, start: number, stop: number) => Promise<string[]>;
  close: () => Promise<void>;
  clear: () => void;
}

function createMockRedis(): MockRedis {
  const store = new Map<string, { value: string; ttl?: number; expiry?: number }>();
  const listStore = new Map<string, string[]>();

  const matchesPattern = (key: string, pattern: string): boolean => {
    const regex = new RegExp("^" + pattern.replace(/\*/g, ".*") + "$");
    return regex.test(key);
  };

  return {
    store,
    listStore,

    keys(pattern: string): string[] {
      const keys: string[] = [];
      for (const key of this.store.keys()) {
        if (matchesPattern(key, pattern)) {
          keys.push(key);
        }
      }
      return keys;
    },

    async get(key: string): Promise<string | null> {
      const entry = this.store.get(key);
      if (!entry) return null;

      if (entry.expiry && entry.expiry < Date.now()) {
        this.store.delete(key);
        return null;
      }

      return entry.value;
    },

    async set(
      key: string,
      value: string,
      mode?: "EX" | "PX" | "EXAT" | "PXAT" | "KEEPTTL",
      ttlOrExpiry?: number,
    ): Promise<"OK"> {
      let expiry: number | undefined;

      if (mode === "EX" && ttlOrExpiry) {
        expiry = Date.now() + ttlOrExpiry * 1000;
      } else if (mode === "PX" && ttlOrExpiry) {
        expiry = Date.now() + ttlOrExpiry;
      }

      this.store.set(key, { value, ttl: ttlOrExpiry, expiry });
      return "OK";
    },

    async del(...keys: string[]): Promise<number> {
      let count = 0;
      for (const key of keys) {
        if (this.store.delete(key)) {
          count++;
        }
      }
      return count;
    },

    async exists(...keys: string[]): Promise<number> {
      let count = 0;
      for (const key of keys) {
        if (this.store.has(key)) {
          count++;
        }
      }
      return count;
    },

    async expire(key: string, seconds: number): Promise<number> {
      const entry = this.store.get(key);
      if (!entry) return 0;

      entry.ttl = seconds;
      entry.expiry = Date.now() + seconds * 1000;
      return 1;
    },

    async ttl(key: string): Promise<number> {
      const entry = this.store.get(key);
      if (!entry) return -2;

      if (!entry.expiry) return -1;

      const remaining = Math.floor((entry.expiry - Date.now()) / 1000);
      return remaining > 0 ? remaining : -2;
    },

    async rpush(key: string, ...values: string[]): Promise<number> {
      const list = this.listStore.get(key) || [];
      list.push(...values);
      this.listStore.set(key, list);
      return list.length;
    },

    async lpop(key: string): Promise<string | null> {
      const list = this.listStore.get(key);
      if (!list || list.length === 0) return null;
      return list.shift() || null;
    },

    async lrange(key: string, start: number, stop: number): Promise<string[]> {
      const list = this.listStore.get(key) || [];
      // Redis lrange is inclusive
      const end = stop < 0 ? list.length + stop + 1 : stop + 1;
      return list.slice(start, end);
    },

    async close(): Promise<void> {
      return Promise.resolve();
    },

    clear(): void {
      this.store.clear();
      this.listStore.clear();
    },
  };
}

// ---------------------------------------------------------------------------
// Test Fixtures
// ---------------------------------------------------------------------------

const TEST_OPERATOR_ID = "op_test_123";
const TEST_OPERATOR_SLUG = "test-operator";

function createTestOperator(overrides?: Partial<OperatorWithProducts>): OperatorWithProducts {
  const now = new Date();
  return {
    id: TEST_OPERATOR_ID,
    name: "Test Operator",
    slug: TEST_OPERATOR_SLUG,
    ggrSharePercent: "15",
    loyaltyContributionPercent: "5",
    weeklyTurnoverCredits: 0,
    weeklyPayoutCredits: 0,
    weeklyNetGgrCredits: 0,
    weeklyGgrBonusCredits: 0,
    weeklyGgrRealCredits: 0,
    wagerMultiplier: 10,
    totalLoyaltyContributionCents: 0,
    currentBankCreditBalance: 10000,
    totalCreditsIssuedFromBank: 0,
    lifetimeGrossCashInCents: 0,
    totalDiscountsGrantedCents: 0,
    currentPlayerLiabilityCredits: 0,
    emergencyStop: false,
    priceLevel: 0,
    prestige: 0,
    balance: "0",
    isActive: true,
    city: null,
    createdAt: now,
    updatedAt: now,
    products: [],
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("OperatorRepository Caching", () => {
  let mockRedis: MockRedis;
  let operatorRepository: OperatorRepository;

  beforeEach(async () => {
    mockRedis = createMockRedis();

    operatorRepository = new OperatorRepository({
      redis: mockRedis as unknown as any,
      ttl: 60,
      debug: false,
    } as OperatorRepositoryConfig);
  });

  afterEach(() => {
    mockRedis.clear();
  });

  describe("Insert New Operator", () => {
    test("should insert new operator with write-back caching", async () => {
      // Arrange
      const newOperator = createTestOperator({
        id: "new_operator_id",
        name: "New Operator",
        slug: "new-operator",
      });

      // Act
      const result = await operatorRepository.save(newOperator);

      // Assert: Should be cached in Redis immediately
      expect(result.id).toBe("new_operator_id");
      expect(result.name).toBe("New Operator");

      const cached = await mockRedis.get(`operator:new_operator_id`);
      expect(cached).not.toBeNull();

      const cachedOperator = JSON.parse(cached!);
      expect(cachedOperator.name).toBe("New Operator");
    });
  });

  describe("Cache Operations", () => {
    test("should write to Redis immediately on save", async () => {
      // Arrange
      const operator = createTestOperator();

      // Act
      await operatorRepository.save(operator);

      // Assert: Should be in Redis immediately
      const cached = await mockRedis.get(`operator:${operator.id}`);
      expect(cached).not.toBeNull();

      const cachedOperator = JSON.parse(cached!);
      expect(cachedOperator.id).toBe(operator.id);
    });

    test("should cache by slug on save", async () => {
      // Arrange
      const operator = createTestOperator();

      // Act
      await operatorRepository.save(operator);

      // Assert
      const slugCached = await mockRedis.get(`operator:slug:${operator.slug}`);
      expect(slugCached).not.toBeNull();
      expect(slugCached).toBe(JSON.stringify(operator.id));
    });

    test("should serialize numeric fields for Redis", async () => {
      // Arrange
      const operator = createTestOperator({
        ggrSharePercent: "25.5",
        balance: "9999.99",
      });

      // Act
      await operatorRepository.save(operator);

      // Assert
      const cached = await mockRedis.get(`operator:${operator.id}`);
      const cachedOperator = JSON.parse(cached!);

      // Should be stored as strings (Drizzle numeric type)
      expect(cachedOperator.ggrSharePercent).toBe("25.5");
      expect(cachedOperator.balance).toBe("9999.99");
      expect(typeof cachedOperator.ggrSharePercent).toBe("string");
      expect(typeof cachedOperator.balance).toBe("string");
    });

    test("should invalidate cache on delete", async () => {
      // Arrange
      const operator = createTestOperator();
      await mockRedis.set(`operator:${operator.id}`, JSON.stringify(operator), "EX", 60);

      // Pre-check
      let cached = await mockRedis.get(`operator:${operator.id}`);
      expect(cached).not.toBeNull();

      // Act
      await operatorRepository.delete(operator.id);

      // Assert
      cached = await mockRedis.get(`operator:${operator.id}`);
      expect(cached).toBeNull();
    });

    test("should invalidate cache by pattern", async () => {
      // Arrange
      await mockRedis.set("operator:slug:abc", "data1", "EX", 60);
      await mockRedis.set("operator:slug:def", "data2", "EX", 60);
      await mockRedis.set("operator:op:123", "data3", "EX", 60);

      // Act
      await operatorRepository.invalidatePattern("slug:*");

      // Assert
      const slugKeys = await mockRedis.keys("operator:slug:*");
      expect(slugKeys.length).toBe(0);

      // Other keys should remain
      const opKeys = await mockRedis.keys("operator:op:*");
      expect(opKeys.length).toBe(1);
    });
  });

  describe("Business Operations", () => {
    test("should update weekly stats", async () => {
      // Arrange
      const operator = createTestOperator();
      await operatorRepository.save(operator);

      // Act
      const result = await operatorRepository.updateWeeklyStats(operator.id, {
        weeklyTurnoverCredits: 1000,
        weeklyPayoutCredits: 800,
      });

      // Assert
      expect(result.weeklyTurnoverCredits).toBe(1000);
      expect(result.weeklyPayoutCredits).toBe(800);
    });

    test("should update bank balance", async () => {
      // Arrange
      const operator = createTestOperator({ currentBankCreditBalance: 1000 });
      await operatorRepository.save(operator);

      // Act
      const result = await operatorRepository.updateBankBalance(operator.id, 500);

      // Assert
      expect(result.currentBankCreditBalance).toBe(1500);
    });

    test("should issue credits from bank", async () => {
      // Arrange
      const operator = createTestOperator({ currentBankCreditBalance: 1000 });
      await operatorRepository.save(operator);

      // Act
      const result = await operatorRepository.issueCreditsFromBank(operator.id, 300);

      // Assert
      expect(result.currentBankCreditBalance).toBe(700);
      expect(result.totalCreditsIssuedFromBank).toBe(300);
    });

    test("should throw on insufficient bank balance", async () => {
      // Arrange
      const operator = createTestOperator({ currentBankCreditBalance: 100 });
      await operatorRepository.save(operator);

      // Act & Assert
      expect(operatorRepository.issueCreditsFromBank(operator.id, 500)).rejects.toThrow(
        "Insufficient bank balance",
      );
    });

    test("should update loyalty contribution", async () => {
      // Arrange
      const operator = createTestOperator();
      await operatorRepository.save(operator);

      // Act
      const result = await operatorRepository.updateLoyaltyContribution(operator.id, 1000);

      // Assert
      expect(result.totalLoyaltyContributionCents).toBe(1000);
    });

    test("should set emergency stop", async () => {
      // Arrange
      const operator = createTestOperator({ emergencyStop: false });
      await operatorRepository.save(operator);

      // Act
      const result = await operatorRepository.setEmergencyStop(operator.id, true);

      // Assert
      expect(result.emergencyStop).toBe(true);
    });

    test("should reset weekly stats", async () => {
      // Arrange
      const operator = createTestOperator({
        weeklyTurnoverCredits: 1000,
        weeklyPayoutCredits: 800,
        weeklyNetGgrCredits: 200,
      });
      await operatorRepository.save(operator);

      // Act
      const result = await operatorRepository.resetWeeklyStats(operator.id);

      // Assert
      expect(result.weeklyTurnoverCredits).toBe(0);
      expect(result.weeklyPayoutCredits).toBe(0);
      expect(result.weeklyNetGgrCredits).toBe(0);
    });
  });

  describe("Statistics", () => {
    test("should handle stop without error", async () => {
      // Arrange
      const operator = createTestOperator();
      await operatorRepository.save(operator);

      // Act & Assert: Should not throw
      operatorRepository.stop();
      expect(true).toBe(true);
    });
  });

  describe("Edge Cases", () => {
    test("should handle large numeric values", async () => {
      // Arrange
      const largeBalance = "999999999999";
      const operator = createTestOperator({ balance: largeBalance });

      // Act
      await operatorRepository.save(operator);

      // Assert
      const result = await operatorRepository.findById(operator.id);
      expect(Number(result?.balance)).toBe(Number(largeBalance));
    });

    test("should handle zero values", async () => {
      // Arrange
      const operator = createTestOperator({ balance: "0" });

      // Act
      await operatorRepository.save(operator);

      // Assert
      const result = await operatorRepository.findById(operator.id);
      expect(Number(result?.balance)).toBe(0);
    });
  });
});

describe("OperatorPersistenceAdapter", () => {
  let mockDb: any;
  let adapter: OperatorPersistenceAdapter;

  beforeEach(() => {
    mockDb = {
      insert: mock(() => ({
        values: mock(() => Promise.resolve()),
      })),
      update: mock(() => ({
        set: mock(() => ({
          where: mock(() => Promise.resolve()),
        })),
      })),
      delete: mock(() => ({
        where: mock(() => Promise.resolve()),
      })),
      query: {
        operators: {
          findFirst: mock(() => Promise.resolve(null)),
        },
      },
    };

    adapter = new OperatorPersistenceAdapter(mockDb as any);
  });

  test("should handle flush set (insert/update)", async () => {
    // Arrange
    const operator = createTestOperator({ balance: "5000" });

    // Mock findFirst to return the operator so it triggers an update
    mockDb.query.operators.findFirst = mock(() => Promise.resolve(operator));

    // Mock insert to fail with duplicate key (as a safety, though findFirst should skip it)
    mockDb.insert = mock(() => ({
      values: mock(() => Promise.reject(new Error("duplicate key value"))),
    }));

    // Mock update to succeed
    mockDb.update = mock(() => ({
      set: mock(() => ({
        where: mock(() => Promise.resolve()),
      })),
    }));

    // Act & Assert - should call update because findFirst returned existing
    await adapter.flush([
      {
        key: operator.id,
        value: operator,
        operation: "set",
        timestamp: Date.now(),
      },
    ]);

    expect(mockDb.update).toHaveBeenCalled();
  });

  test("should handle flush delete", async () => {
    // Act
    await adapter.flush([
      {
        key: "test_operator",
        value: null,
        operation: "delete",
        timestamp: Date.now(),
      },
    ]);

    // Assert
    expect(mockDb.delete).toHaveBeenCalled();
  });
});

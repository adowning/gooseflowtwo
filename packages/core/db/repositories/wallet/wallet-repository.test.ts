/**
 * @file repositories/wallet/wallet-repository.test.ts
 * @description Unit tests for wallet repository caching features.
 * Tests write-back caching, read-through, and cache invalidation.
 */

import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import type { Wallet } from "../../tables/types";
import { WalletPersistenceAdapter } from "./wallet-persistence";
import { WalletRepository, type WalletRepositoryConfig } from "./wallet-repository";

// ---------------------------------------------------------------------------
// Mock Redis (inline for package isolation)
// ---------------------------------------------------------------------------

interface MockRedis {
  store: Map<string, { value: string; ttl?: number; expiry?: number }>;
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
  rpush: (key: string, value: string) => Promise<number>;
  lrange: (key: string, start: number, stop: number) => Promise<string[]>;
  ltrim: (key: string, start: number, stop: number) => Promise<"OK">;
  close: () => Promise<void>;
  clear: () => void;
}

function createMockRedis(): MockRedis {
  const store = new Map<string, { value: string; ttl?: number; expiry?: number }>();

  const matchesPattern = (key: string, pattern: string): boolean => {
    const regex = new RegExp("^" + pattern.replace(/\*/g, ".*") + "$");
    return regex.test(key);
  };

  return {
    store,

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

    clear(): void {
      this.store.clear();
    },

    async rpush(key: string, value: string): Promise<number> {
      const existing = this.store.get(key);
      if (existing) {
        this.store.set(key, {
          value: existing.value + "\n" + value,
          ttl: existing.ttl,
          expiry: existing.expiry,
        });
      } else {
        this.store.set(key, { value, ttl: undefined, expiry: undefined });
      }
      return 1;
    },

    async lrange(key: string, start: number, stop: number): Promise<string[]> {
      const entry = this.store.get(key);
      if (!entry) return [];
      const lines = entry.value.split("\n");
      const end = stop < 0 ? lines.length + stop + 1 : stop + 1;
      return lines.slice(start, end);
    },

    async ltrim(key: string, start: number, stop: number): Promise<"OK"> {
      const entry = this.store.get(key);
      if (!entry) return "OK";
      const lines = entry.value.split("\n");
      const end = stop < 0 ? lines.length + stop + 1 : stop + 1;
      const remaining = lines.slice(start, end);
      this.store.set(key, {
        value: remaining.join("\n"),
        ttl: entry.ttl,
        expiry: entry.expiry,
      });
      return "OK";
    },

    async close(): Promise<void> {
      return Promise.resolve();
    },
  };
}

// ---------------------------------------------------------------------------
// Test Fixtures
// ---------------------------------------------------------------------------

const TEST_OPERATOR_ID = "op_test_123";
const TEST_USER_ID = "user_test_456";
const TEST_WALLET_ID = "wallet_test_789";

function createTestWallet(overrides?: Partial<Wallet>): Wallet {
  const now = new Date();
  return {
    id: TEST_WALLET_ID,
    userId: TEST_USER_ID,
    operatorId: TEST_OPERATOR_ID,
    wagerRemaining: 0,
    wagerRequirement: 0,
    creditBalance: 1000,
    totalCreditsBet: 0,
    totalCreditsFromDeposits: 0,
    totalCreditsWon: 0,
    totalFiatDeposited: 0,
    totalFiatCashedOut: 0,
    betCount: 0,
    status: "active" as const,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("WalletRepository Caching", () => {
  let mockRedis: MockRedis;
  let walletRepository: WalletRepository;

  beforeEach(async () => {
    mockRedis = createMockRedis();

    walletRepository = new WalletRepository({
      redis: mockRedis as unknown as any,
      ttl: 60,
      debug: false,
    } as WalletRepositoryConfig);
  });

  afterEach(() => {
    mockRedis.clear();
  });

  describe("Insert New Wallet", () => {
    test("should insert new wallet with write-back caching", async () => {
      // Arrange
      const newWallet = createTestWallet({
        id: "new_wallet_id",
        creditBalance: 5000,
      });

      // Act
      const result = await walletRepository.save(newWallet);

      // Assert: Should be cached in Redis immediately
      expect(result.id).toBe("new_wallet_id");
      expect(Number(result.creditBalance)).toBe(5000);

      const cached = await mockRedis.get(`wallet:new_wallet_id`);
      expect(cached).not.toBeNull();

      const cachedWallet = JSON.parse(cached!);
      expect(cachedWallet.creditBalance).toBe(5000);
    });
  });

  describe("Cache Operations", () => {
    test("should write to Redis immediately on save", async () => {
      // Arrange
      const wallet = createTestWallet();

      // Act
      await walletRepository.save(wallet);

      // Assert: Should be in Redis immediately
      const cached = await mockRedis.get(`wallet:${wallet.id}`);
      expect(cached).not.toBeNull();

      const cachedWallet = JSON.parse(cached!);
      expect(cachedWallet.id).toBe(wallet.id);
    });

    test("should serialize creditBalance to number for Redis", async () => {
      // Arrange
      const wallet = createTestWallet({ creditBalance: 99999999 });

      // Act
      await walletRepository.save(wallet);

      // Assert
      const cached = await mockRedis.get(`wallet:${wallet.id}`);
      const cachedWallet = JSON.parse(cached!);

      // Should be stored as number, not BigInt
      expect(cachedWallet.creditBalance).toBe(99999999);
      expect(typeof cachedWallet.creditBalance).toBe("number");
    });

    test("should deserialize creditBalance back from Redis", async () => {
      // Arrange: Put wallet directly in Redis
      const wallet = createTestWallet({ creditBalance: 5000 });
      await mockRedis.set(
        `wallet:${wallet.id}`,
        JSON.stringify({
          ...wallet,
          creditBalance: Number(wallet.creditBalance),
        }),
        "EX",
        60,
      );

      // Act
      const result = await walletRepository.findById(wallet.id);

      // Assert: Should deserialize correctly
      expect(result).not.toBeNull();
      expect(result?.id).toBe(wallet.id);
      // Repository returns BigInt
      expect(Number(result?.creditBalance)).toBe(5000);
    });

    test("should invalidate cache on delete", async () => {
      // Arrange
      const wallet = createTestWallet();
      await mockRedis.set(
        `wallet:${wallet.id}`,
        JSON.stringify({
          ...wallet,
          creditBalance: Number(wallet.creditBalance),
        }),
        "EX",
        60,
      );

      // Pre-check
      let cached = await mockRedis.get(`wallet:${wallet.id}`);
      expect(cached).not.toBeNull();

      // Act
      await walletRepository.delete(wallet.id);

      // Assert
      cached = await mockRedis.get(`wallet:${wallet.id}`);
      expect(cached).toBeNull();
    });

    test("should invalidate cache by pattern", async () => {
      // Arrange
      await mockRedis.set("wallet:user:abc", "data1", "EX", 60);
      await mockRedis.set("wallet:user:def", "data2", "EX", 60);
      await mockRedis.set("wallet:wallet:123", "data3", "EX", 60);

      // Act
      await walletRepository.invalidatePattern("user:*");

      // Assert
      const userKeys = await mockRedis.keys("wallet:user:*");
      expect(userKeys.length).toBe(0);

      // Other keys should remain
      const walletKeys = await mockRedis.keys("wallet:wallet:*");
      expect(walletKeys.length).toBe(1);
    });
  });

  describe("Statistics", () => {
    test("should handle stop without error", async () => {
      // Arrange
      const wallet = createTestWallet();
      await walletRepository.save(wallet);

      // Act & Assert: Should not throw
      walletRepository.stop();
      expect(true).toBe(true);
    });
  });

  describe("Edge Cases", () => {
    test("should handle large creditBalance values", async () => {
      // Arrange
      const largeBalance = 999999999999;
      const wallet = createTestWallet({ creditBalance: largeBalance });

      // Act
      await walletRepository.save(wallet);

      // Assert
      const result = await walletRepository.findById(wallet.id);
      expect(Number(result?.creditBalance)).toBe(largeBalance);
    });

    test("should handle zero balance", async () => {
      // Arrange
      const wallet = createTestWallet({ creditBalance: 0 });

      // Act
      await walletRepository.save(wallet);

      // Assert
      const result = await walletRepository.findById(wallet.id);
      expect(Number(result?.creditBalance)).toBe(0);
    });
  });
});

describe("WalletPersistenceAdapter", () => {
  let mockDb: any;
  let adapter: WalletPersistenceAdapter;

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
        wallets: {
          findFirst: mock(() => Promise.resolve(null)),
        },
      },
    };

    adapter = new WalletPersistenceAdapter(mockDb as any);
  });

  test("should handle flush set (insert/update)", async () => {
    // Arrange
    const wallet = createTestWallet({ creditBalance: 5000 });

    // Mock insert to fail with duplicate key
    mockDb.insert = mock(() => ({
      values: mock(() => Promise.reject(new Error("duplicate key value"))),
    }));

    // Mock update to succeed
    mockDb.update = mock(() => ({
      set: mock(() => ({
        where: mock(() => Promise.resolve()),
      })),
    }));

    // Act & Assert - should fall back to update
    await adapter.flush([
      {
        key: wallet.id,
        value: wallet,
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
        key: "test_wallet",
        value: null,
        operation: "delete",
        timestamp: Date.now(),
      },
    ]);

    // Assert
    expect(mockDb.delete).toHaveBeenCalled();
  });
});

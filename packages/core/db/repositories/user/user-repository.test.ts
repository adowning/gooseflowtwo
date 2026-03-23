/**
 * @file repositories/user/user-repository.test.ts
 * @description Unit tests for user repository caching features.
 * Tests write-back caching, read-through, and cache invalidation.
 */

import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import type { User } from "../../tables/types";
import { UserPersistenceAdapter } from "./user-persistence";
import { UserRepository, type UserRepositoryConfig } from "./user-repository";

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

const TEST_USER_ID = "user_test_123";
const TEST_USERNAME = "testuser";
const TEST_EMAIL = "test@example.com";
const TEST_OPERATOR_ID = "op_test_456";

function createTestUser(overrides?: Partial<User>): User {
  const now = new Date();
  return {
    id: TEST_USER_ID,
    createdAt: now,
    updatedAt: now,
    type: "player",
    gender: "unknown",
    name: "Test",
    surname: "User",
    caption: "",
    username: TEST_USERNAME,
    displayUsername: TEST_USERNAME,
    email: TEST_EMAIL,
    emailVerified: false,
    avatar: null,
    category: null,
    activeWalletId: "wallet_test_789",
    lastActivity: null,
    age: 18,
    location: "Earth, MiddleNowhere",
    xp: 0,
    vipLevel: 0,
    activeOperatorId: TEST_OPERATOR_ID,
    status: "OFFLINE",
    activeGameSessionId: null,
    isBot: false,
    roles: ["player"],
    phone: null,
    phoneVerified: false,
    focusedTaskId: null,
    prospectivePoints: 0,
    permissions: [],
    notifications: [],
    referralCode: null,
    cashtag: null,
    cashtagName: null,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("UserRepository Caching", () => {
  let mockRedis: MockRedis;
  let userRepository: UserRepository;

  beforeEach(async () => {
    mockRedis = createMockRedis();

    userRepository = new UserRepository({
      redis: mockRedis as unknown as any,
      ttl: 60,
      debug: false,
    } as UserRepositoryConfig);
  });

  afterEach(() => {
    mockRedis.clear();
  });

  describe("Insert New User", () => {
    test("should insert new user with write-back caching", async () => {
      // Arrange
      const newUser = createTestUser({
        id: "new_user_id",
        username: "newuser",
        email: "new@example.com",
      });

      // Act
      const result = await userRepository.save(newUser);

      // Assert: Should be cached in Redis immediately
      expect(result.id).toBe("new_user_id");
      expect(result.username).toBe("newuser");

      const cached = await mockRedis.get(`user:new_user_id`);
      expect(cached).not.toBeNull();

      const cachedUser = JSON.parse(cached!);
      expect(cachedUser.username).toBe("newuser");
    });
  });

  describe("Cache Operations", () => {
    test("should write to Redis immediately on save", async () => {
      // Arrange
      const user = createTestUser();

      // Act
      await userRepository.save(user);

      // Assert: Should be in Redis immediately
      const cached = await mockRedis.get(`user:${user.id}`);
      expect(cached).not.toBeNull();

      const cachedUser = JSON.parse(cached!);
      expect(cachedUser.id).toBe(user.id);
    });

    test("should cache by username on save", async () => {
      // Arrange
      const user = createTestUser({ username: "testuser123" });

      // Act
      await userRepository.save(user);

      // Assert: Should be cached by username
      const cached = await mockRedis.get(`user:username:testuser123`);
      expect(cached).not.toBeNull();

      const cachedUser = JSON.parse(cached!);
      expect(cachedUser.username).toBe("testuser123");
    });

    test("should cache by email on save", async () => {
      // Arrange
      const user = createTestUser({ email: "cached@example.com" });

      // Act
      await userRepository.save(user);

      // Assert: Should be cached by email
      const cached = await mockRedis.get(`user:email:cached@example.com`);
      expect(cached).not.toBeNull();

      const cachedUser = JSON.parse(cached!);
      expect(cachedUser.email).toBe("cached@example.com");
    });

    test("should deserialize user correctly from Redis", async () => {
      // Arrange: Put user directly in Redis
      const user = createTestUser({ xp: 500, vipLevel: 2 });
      await mockRedis.set(
        `user:${user.id}`,
        JSON.stringify({
          ...user,
          xp: 500,
          vipLevel: 2,
        }),
        "EX",
        60,
      );

      // Act
      const result = await userRepository.findById(user.id);

      // Assert: Should deserialize correctly
      expect(result).not.toBeNull();
      expect(result?.id).toBe(user.id);
      expect(result?.xp).toBe(500);
      expect(result?.vipLevel).toBe(2);

      // Verify the user object structure matches expected types
      expect(result).toMatchObject({
        id: expect.any(String),
        username: expect.any(String),
        email: expect.any(String),
        xp: expect.any(Number),
        vipLevel: expect.any(Number),
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
        status: expect.any(String),
        activeOperatorId: expect.any(String),
        activeWalletId: expect.any(String),
        roles: expect.arrayContaining([expect.any(String)]),
        // Add additional fields to verify
        phone: expect.any(String),
        avatar: expect.any(String),
        focusedTaskId: expect.any(String),
        prospectivePoints: expect.any(Number),
        permissions: expect.arrayContaining([expect.any(String)]),
        notifications: expect.arrayContaining([expect.any(Object)]),
        referralCode: expect.any(String),
        cashtag: expect.any(String),
      });
    });

    test("should invalidate cache on delete", async () => {
      // Arrange
      const user = createTestUser();
      await mockRedis.set(`user:${user.id}`, JSON.stringify(user), "EX", 60);

      // Pre-check
      let cached = await mockRedis.get(`user:${user.id}`);
      expect(cached).not.toBeNull();

      // Act
      await userRepository.delete(user.id);

      // Assert
      cached = await mockRedis.get(`user:${user.id}`);
      expect(cached).toBeNull();
    });

    test("should invalidate cache by pattern", async () => {
      // Arrange
      await mockRedis.set("user:username:abc", "data1", "EX", 60);
      await mockRedis.set("user:username:def", "data2", "EX", 60);
      await mockRedis.set("user:user:123", "data3", "EX", 60);

      // Act
      await userRepository.invalidatePattern("username:*");

      // Assert
      const usernameKeys = await mockRedis.keys("user:username:*");
      expect(usernameKeys.length).toBe(0);

      // Other keys should remain
      const userKeys = await mockRedis.keys("user:user:*");
      expect(userKeys.length).toBe(1);
    });
  });

  describe("User Operations", () => {
    test("should update online status", async () => {
      // Arrange
      const user = createTestUser({ status: "OFFLINE" });
      await userRepository.save(user);

      // Act
      const result = await userRepository.setOnlineStatus(user.id, true);

      // Assert
      expect(result.status).toBe("ONLINE");
      expect(result.lastActivity).not.toBeNull();
    });

    test("should add XP", async () => {
      // Arrange
      const user = createTestUser({ xp: 100 });
      await userRepository.save(user);

      // Act
      const result = await userRepository.addXp(user.id, 50);

      // Assert
      expect(result.xp).toBe(150);
    });

    test("should update VIP level", async () => {
      // Arrange
      const user = createTestUser({ vipLevel: 1 });
      await userRepository.save(user);

      // Act
      const result = await userRepository.updateVipLevel(user.id, 3);

      // Assert
      expect(result.vipLevel).toBe(3);
    });

    test("should update status", async () => {
      // Arrange
      const user = createTestUser({ status: "OFFLINE" });
      await userRepository.save(user);

      // Act
      const result = await userRepository.updateStatus(user.id, "ONLINE");

      // Assert
      expect(result.status).toBe("ONLINE");
    });

    test("should update profile", async () => {
      // Arrange
      const user = createTestUser({ name: "Old", surname: "Name" });
      await userRepository.save(user);

      // Act
      const result = await userRepository.updateProfile(user.id, {
        name: "New",
        surname: "Profile",
      });

      // Assert
      expect(result.name).toBe("New");
      expect(result.surname).toBe("Profile");
    });

    test("should handle stop without error", async () => {
      // Arrange
      const user = createTestUser();
      await userRepository.save(user);

      // Act & Assert: Should not throw
      userRepository.stop();
      expect(true).toBe(true);
    });
  });

  describe("Edge Cases", () => {
    test("should handle large XP values", async () => {
      // Arrange
      const largeXp = 999999999;
      const user = createTestUser({ xp: largeXp });

      // Act
      await userRepository.save(user);

      // Assert
      const result = await userRepository.findById(user.id);
      expect(result?.xp).toBe(largeXp);
    });

    test("should handle zero values", async () => {
      // Arrange
      const user = createTestUser({ xp: 0, vipLevel: 0 });

      // Act
      await userRepository.save(user);

      // Assert
      const result = await userRepository.findById(user.id);
      expect(result?.xp).toBe(0);
      expect(result?.vipLevel).toBe(0);
    });

    test("should throw on non-existent user for operations", async () => {
      // Act & Assert
      expect(async () => {
        await userRepository.setOnlineStatus("non_existent", true);
      }).toThrow();
    });
  });
});

describe("UserPersistenceAdapter", () => {
  let mockDb: any;
  let adapter: UserPersistenceAdapter;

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
        users: {
          findFirst: mock(() => Promise.resolve(null)),
        },
      },
    };

    adapter = new UserPersistenceAdapter(mockDb as any);
  });

  test("should handle flush set (insert/update)", async () => {
    // Arrange
    const user = createTestUser();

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
        key: user.id,
        value: user,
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
        key: "test_user",
        value: null,
        operation: "delete",
        timestamp: Date.now(),
      },
    ]);

    // Assert
    expect(mockDb.delete).toHaveBeenCalled();
  });
});

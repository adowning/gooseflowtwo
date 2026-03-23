import { getRedis } from "@cashflow/core/db";

const CHANNEL_LIMIT = 5;
const CHANNEL_WINDOW_MS = 10000;
const DM_LIMIT = 20;
const DM_WINDOW_MS = 10000;

export async function checkRateLimit(
  userId: string,
  type: "channel" | "dm",
): Promise<{ allowed: boolean; remaining: number; resetIn: number }> {
  const limit = type === "channel" ? CHANNEL_LIMIT : DM_LIMIT;
  const windowMs = type === "channel" ? CHANNEL_WINDOW_MS : DM_WINDOW_MS;

  const key = `ratelimit:chat:${type}:${userId}`;
  const now = Date.now();
  const windowStart = now - windowMs;

  let redis;
  try {
    redis = getRedis();
  } catch {
    return { allowed: true, remaining: limit, resetIn: 0 };
  }

  try {
    await redis.zremrangebyscore(key, 0, windowStart);

    const count = await redis.zcard(key);

    if (count >= limit) {
      const oldestEntries = await redis.zrange(key, 0, 0);
      const oldestEntry = oldestEntries[0];
      const oldestTimestamp = oldestEntry ? parseFloat(oldestEntry) : null;
      const resetIn = oldestTimestamp ? Math.max(0, windowMs - (now - oldestTimestamp)) : windowMs;
      return { allowed: false, remaining: 0, resetIn };
    }

    const uniqueValue = `${now}:${Math.random()}`;
    await redis.zadd(key, now, uniqueValue);
    await redis.expire(key, Math.ceil(windowMs / 1000));

    return { allowed: true, remaining: limit - count - 1, resetIn: windowMs };
  } catch {
    return { allowed: true, remaining: limit, resetIn: 0 };
  }
}

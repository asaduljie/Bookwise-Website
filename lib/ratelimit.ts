import { Ratelimit } from "@upstash/ratelimit";
import redis from "@/database/redis";
import config from "@/lib/config";

const isRedisConfigured =
  config.env.upstash.redisUrl &&
  config.env.upstash.redisUrl.startsWith("https") &&
  !config.env.upstash.redisUrl.includes("your-upstash-redis-url");

// Simple in-memory fallback rate limiter for dev/test environments when Redis is not configured
interface InMemoryLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

const inMemoryStores = new Map<string, Map<string, { count: number; resetTime: number }>>();

function getInMemoryLimit(
  namespace: string,
  ip: string,
  limitCount: number,
  windowMs: number
): InMemoryLimitResult {
  const now = Date.now();
  if (!inMemoryStores.has(namespace)) {
    inMemoryStores.set(namespace, new Map());
  }
  const store = inMemoryStores.get(namespace)!;
  const record = store.get(ip);

  if (!record || now > record.resetTime) {
    store.set(ip, {
      count: 1,
      resetTime: now + windowMs,
    });
    return {
      success: true,
      limit: limitCount,
      remaining: limitCount - 1,
      reset: now + windowMs,
    };
  }

  if (record.count >= limitCount) {
    return {
      success: false,
      limit: limitCount,
      remaining: 0,
      reset: record.resetTime,
    };
  }

  record.count += 1;
  return {
    success: true,
    limit: limitCount,
    remaining: limitCount - record.count,
    reset: record.resetTime,
  };
}

// 1. Auth Rate Limiter: strictly limits auth attempts (5 requests per 1 minute)
export const authRateLimit = isRedisConfigured
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.fixedWindow(5, "1m"),
      analytics: true,
      prefix: "@upstash/ratelimit/auth",
    })
  : {
      limit: async (ip: string) => getInMemoryLimit("auth", ip, 5, 60000),
    };

// 2. General Rate Limiter: for health checks and status endpoints (200 requests per 1 minute)
export const generalRateLimit = isRedisConfigured
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.fixedWindow(200, "1m"),
      analytics: true,
      prefix: "@upstash/ratelimit/general",
    })
  : {
      limit: async (ip: string) => getInMemoryLimit("general", ip, 200, 60000),
    };

// Default export maps to generalRateLimit for backwards compatibility
const ratelimit = generalRateLimit;
export default ratelimit;


import { Ratelimit } from "@upstash/ratelimit";
import redis from "@/database/redis";
import config from "@/lib/config";

// Check if Redis is properly configured with real Upstash credentials.
// The in-memory fallback must ONLY be used in local development.
// On Vercel/production, UPSTASH_REDIS_URL and UPSTASH_REDIS_TOKEN must be set.
const isRedisConfigured =
  config.env.upstash.redisUrl &&
  config.env.upstash.redisUrl.startsWith("https") &&
  !config.env.upstash.redisUrl.includes("your-upstash-redis-url") &&
  !config.env.upstash.redisUrl.includes("dummy-redis");

if (!isRedisConfigured) {
  if (process.env.NODE_ENV === "production") {
    // In production, a missing Redis config is a critical misconfiguration.
    // Log prominently so it shows up in Vercel function logs.
    console.error(
      "[CRITICAL] UPSTASH_REDIS_URL is not configured in production. " +
      "Rate limiting is falling back to IN-MEMORY state which DOES NOT persist " +
      "across serverless function instances. Set UPSTASH_REDIS_URL and " +
      "UPSTASH_REDIS_TOKEN in your Vercel environment variables."
    );
  } else {
    console.warn(
      "[ratelimit] Upstash Redis not configured. Using in-memory fallback " +
      "(development only, not suitable for production)."
    );
  }
}

// ---------------------------------------------------------------------------
// In-memory fallback — per-process, resets on cold starts.
// ONLY suitable for local development where there is a single process.
// ---------------------------------------------------------------------------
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
    store.set(ip, { count: 1, resetTime: now + windowMs });
    return { success: true, limit: limitCount, remaining: limitCount - 1, reset: now + windowMs };
  }

  if (record.count >= limitCount) {
    return { success: false, limit: limitCount, remaining: 0, reset: record.resetTime };
  }

  record.count += 1;
  return { success: true, limit: limitCount, remaining: limitCount - record.count, reset: record.resetTime };
}

// ---------------------------------------------------------------------------
// Auth Rate Limiter: 5 requests per 1 minute per IP (sign-in & sign-up)
// ---------------------------------------------------------------------------
export const authRateLimit = isRedisConfigured
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.fixedWindow(5, "1m"),
      analytics: true,
      prefix: "@upstash/ratelimit/auth",
    })
  : {
      limit: async (ip: string) => getInMemoryLimit("auth", ip, 5, 60_000),
    };

// ---------------------------------------------------------------------------
// General Rate Limiter: 200 requests per 1 minute per IP (health checks, etc.)
// ---------------------------------------------------------------------------
export const generalRateLimit = isRedisConfigured
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.fixedWindow(200, "1m"),
      analytics: true,
      prefix: "@upstash/ratelimit/general",
    })
  : {
      limit: async (ip: string) => getInMemoryLimit("general", ip, 200, 60_000),
    };

// Default export maps to generalRateLimit for backwards compatibility
const ratelimit = generalRateLimit;
export default ratelimit;

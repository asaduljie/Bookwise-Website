import { Ratelimit } from "@upstash/ratelimit";
import redis from "@/database/redis";
import config from "@/lib/config";

const isRedisConfigured =
  config.env.upstash.redisUrl &&
  config.env.upstash.redisUrl.startsWith("https") &&
  !config.env.upstash.redisUrl.includes("your-upstash-redis-url");

// Create actual or mock rate limiter depending on whether credentials are provided
const ratelimit = isRedisConfigured
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.fixedWindow(200, "1m"), // 200 requests per minute per IP
      analytics: true,
      prefix: "@upstash/ratelimit",
    })
  : {
      limit: async () => ({
        success: true,
        limit: 200,
        remaining: 200,
        reset: Date.now() + 60000,
      }),
    };

export default ratelimit;

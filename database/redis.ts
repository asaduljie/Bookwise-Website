import { Redis } from "@upstash/redis";
import config from "@/lib/config";

// Only instantiate a real Redis client when proper credentials are provided.
// This prevents silent network errors to "dummy-redis.upstash.io" when the
// environment variable is still the placeholder value.
const isConfigured =
  config.env.upstash.redisUrl &&
  config.env.upstash.redisUrl.startsWith("https") &&
  !config.env.upstash.redisUrl.includes("your-upstash-redis-url") &&
  !config.env.upstash.redisUrl.includes("dummy-redis");

const redis = new Redis({
  url: isConfigured
    ? config.env.upstash.redisUrl
    : "https://dummy-redis.upstash.io",
  token: isConfigured
    ? config.env.upstash.redisToken
    : "dummy_token",
});

export default redis;

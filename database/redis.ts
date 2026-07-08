import { Redis } from "@upstash/redis";
import config from "@/lib/config";

const redisUrl =
  config.env.upstash.redisUrl && config.env.upstash.redisUrl.startsWith("https")
    ? config.env.upstash.redisUrl
    : "https://dummy-redis.upstash.io";

const redis = new Redis({
  url: redisUrl,
  token: config.env.upstash.redisToken || "dummy_token",
});

export default redis;

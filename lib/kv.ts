import { Redis } from "@upstash/redis";

const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";

if (!url && !token) {
  console.warn("[kv] UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are not set — Redis calls will fail.");
}

export const kv = new Redis({ url, token });

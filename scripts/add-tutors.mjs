// Adds tutor emails to the `tutors_whitelist` key in Upstash Redis.
// Usage: node scripts/add-tutors.mjs
import { readFileSync } from "node:fs";
import { Redis } from "@upstash/redis";

// Minimal .env.local parser (no dotenv dependency in this project)
const env = {};
for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}

const url = env.UPSTASH_REDIS_REST_URL;
const token = env.UPSTASH_REDIS_REST_TOKEN;
if (!url || !token) {
  console.error("Missing UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN in .env.local");
  process.exit(1);
}

const redis = new Redis({ url, token });

const TUTORS = [
  "elected86@gmail.com",
  "lighthouseintelacademy@gmail.com",
  "adebukolasamuel08@gmail.com",
  "daramolasimiloluwa9@gmail.com",
  "adelekeestherpecious@gmail.com",
  "adeyinkamary80@gmail.com",
];

const existing = (await redis.get("tutors_whitelist")) || [];
const list = Array.isArray(existing) ? existing : [];
const known = new Set(list.map((t) => String(t.email || "").toLowerCase()));

const added = [];
for (const email of TUTORS) {
  if (!known.has(email.toLowerCase())) {
    list.push({ email, role: "tutor", addedAt: new Date().toISOString() });
    added.push(email);
  }
}

await redis.set("tutors_whitelist", list);
console.log(`Whitelist now has ${list.length} entries. Added: ${added.length ? added.join(", ") : "none (already present)"}`);

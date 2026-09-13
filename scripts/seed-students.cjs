/**
 * Seed script — writes 14 students to Redis `registrations` key.
 * Usage: node scripts/seed-students.cjs
 *
 * Requires UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN in .env.local
 */

const fs = require("fs");
const path = require("path");

// ---- load .env.local manually (no dotenv dependency needed) ----
const envPath = path.join(__dirname, "..", ".env.local");
if (fs.existsSync(envPath)) {
  const buf = fs.readFileSync(envPath);
  const bomUtf8  = buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF;
  const bomUtf16 = buf[0] === 0xFF && buf[1] === 0xFE;
  let content;
  if (bomUtf16)      content = buf.subarray(2).toString("utf16le");
  else if (bomUtf8)  content = buf.subarray(3).toString("utf8");
  else               content = buf.toString("utf8");
  let parsedCount = 0;
  for (const line of content.split(/\r?\n/)) {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (m) { process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, ""); parsedCount++; }
  }
  console.log(`  .env.local loaded: ${parsedCount} var(s)`);
} else {
  console.warn("  .env.local not found at", envPath);
}

const url   = process.env.UPSTASH_REDIS_REST_URL   || process.env.KV_REST_API_URL   || "";
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";

if (!url || !token) {
  console.error("❌  UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN not set.");
  process.exit(1);
}

// ---- student data ----
const STUDENTS = [
  { firstName: "John",     surname: "Anuoluwapo", course: "Basic Class",        phone: "07034962033", totalFee: 15000 },
  { firstName: "Oladokun", surname: "Anuoluwapo", course: "Basic Class",        phone: "08116205548", totalFee: 15000 },
  { firstName: "Adewumi",  surname: "Inioluwa",   course: "Basic Class",        phone: "08085208052", totalFee: 15000 },
  { firstName: "Olatunji", surname: "MoniJesu",   course: "Basic Class",        phone: "07034762207", totalFee: 15000 },
  { firstName: "Ajayi",    surname: "TiJesunimi", course: "Basic Class",        phone: "09017416538", totalFee: 15000 },
  { firstName: "Olubanjo", surname: "Feranmi",    course: "Basic Class",        phone: "07015930914", totalFee: 15000 },
  { firstName: "Micheal",  surname: "Elected",    course: "Professional Class", phone: "07015930914", totalFee: 30000 },
  { firstName: "Olatunji", surname: "Emmanuel",   course: "Basic Class",        phone: "07034762207", totalFee: 15000 },
  { firstName: "George",   surname: "Rachael",    course: "Basic Class",        phone: "",            totalFee: 15000 },
  { firstName: "Oladepo",  surname: "Bukola",     course: "Basic Class",        phone: "08039701185", totalFee: 15000 },
  { firstName: "Adeleke",  surname: "Blessing",   course: "Master Class",       phone: "",            totalFee: 20000 },
  { firstName: "Adeyinka", surname: "Grace",      course: "Master Class",       phone: "",            totalFee: 20000 },
  { firstName: "Peter",    surname: "Ezekiel",    course: "Master Class",       phone: "",            totalFee: 20000 },
  { firstName: "Ojo",      surname: "Maranatha",  course: "Professional Class", phone: "",            totalFee: 30000 },
];

function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

function makeRegId(firstName, surname, idx) {
  const pad = String(idx + 1).padStart(3, "0");
  return `LIA-${pad}-${(firstName[0] || "X").toUpperCase()}${(surname[0] || "X").toUpperCase()}`;
}

async function kvSet(key, value) {
  const res = await fetch(`${url}/set/${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(value),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Redis SET failed (${res.status}): ${t}`);
  }
}

async function kvGet(key) {
  const res = await fetch(`${url}/get/${encodeURIComponent(key)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Redis GET failed (${res.status})`);
  const j = await res.json();
  let v = j.result ?? null;
  if (typeof v === "string") {
    try { v = JSON.parse(v); } catch { /* leave as string */ }
  }
  return v;
}

async function main() {
  console.log("🌱  Seeding 14 students into Redis `registrations`…");

  // Read existing records so we don't wipe unrelated students
  let existing = [];
  try {
    const raw = await kvGet("registrations");
    existing = Array.isArray(raw) ? raw : [];
  } catch (e) {
    console.warn("  Could not read existing registrations — starting fresh.", e.message);
  }

  const now = new Date().toISOString();
  const seeded = STUDENTS.map((s, i) => ({
    id:          makeId(),
    regId:       makeRegId(s.firstName, s.surname, i),
    firstName:   s.firstName,
    surname:     s.surname,
    course:      s.course,
    phone:       s.phone,
    totalFee:    s.totalFee,
    locked:      false,
    submittedAt: now,
    payments:    [],
    paidAmount:  0,
    scores:      {},
  }));

  // Merge: seeded records replace any existing record that matches same
  // firstName+surname+course (avoids duplicates on re-run).
  const key = (r) => `${r.firstName}|${r.surname}|${r.course}`.toLowerCase();
  const seededKeys = new Set(seeded.map(key));
  const kept = existing.filter((r) => !seededKeys.has(key(r)));
  const merged = [...kept, ...seeded];

  await kvSet("registrations", merged);
  console.log(`✅  Done. Redis registrations now has ${merged.length} student(s) (${kept.length} pre-existing + ${seeded.length} seeded).`);
  for (const s of seeded) {
    console.log(`   ${s.regId}  ${s.firstName} ${s.surname}  ${s.course}  ₦${s.totalFee.toLocaleString()}`);
  }
}

main().catch((e) => { console.error("❌", e); process.exit(1); });

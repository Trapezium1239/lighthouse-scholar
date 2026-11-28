import { Redis } from "@upstash/redis";

const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";

if (!url && !token) {
  console.warn("[kv] UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are not set — Redis calls will fail.");
}

export const kv = new Redis({ url, token });

/** Per-Student Storage Helpers – exported as named exports */
export async function getStudent(id: string): Promise<any | null> {
  try {
    const data = await kv.hgetall(`student:${id}`);
    if (!data || Object.keys(data).length === 0) return null;
    return data;
  } catch {
    return null;
  }
}

export async function setStudent(id: string, record: any): Promise<void> {
  try {
    await kv.hset(`student:${id}`, record);
    const intake = String(record.intake || "").trim();
    const phone = String(record.phone || "").trim();
    if (intake) {
      await kv.sadd(`students:by_intake:${intake}`, id);
    }
    if (phone) {
      await kv.sadd(`students:by_phone:${phone}`, id);
    }
  } catch {
    // Index update failure is non-critical; the student record itself is preserved.
  }
}

/** PIN Management Helpers */

/** Set or update a student's PIN, stored as a hashed field in the student record. */
export async function setStudentPin(id: string, pin: string): Promise<void> {
  const { createHmac } = await import("crypto");
  const secret = process.env.PORTAL_SESSION_SECRET || "";
  const hash = createHmac("sha256", secret).update(pin).digest("base64");

  // Store the hashed PIN as a field inside the student hash
  await kv.hset(`student:${id}`, "pinHash", hash);
}

/** Verify a student's PIN against the stored hash in their record. */
export async function verifyStudentPin(id: string, pin: string): Promise<boolean> {
  try {
    const student = await getStudent(id);
    if (!student || !student.pinHash) return false;

    const { createHmac, timingSafeEqual } = await import("crypto");
    const secret = process.env.PORTAL_SESSION_SECRET || "";
    const storedHash = student.pinHash;
    const attemptedHash = createHmac("sha256", secret).update(pin).digest("base64");

    return timingSafeEqual(Buffer.from(storedHash), Buffer.from(attemptedHash));
  } catch {
    return false;
  }
}

/** Migrate a student record from plain pin to hashed PIN. */
export async function migrateStudentPin(id: string): Promise<boolean> {
  try {
    const student = await getStudent(id);
    if (!student) return false;

    const plainPin = student.pin;
    if (!plainPin) return false; // No plain PIN to migrate

    // Hash the plain PIN and store it as pinHash in the student record
    await setStudentPin(id, plainPin);

    // Remove the plain pin field from the student record
    const { pin, ...rest } = student;
    await setStudent(id, rest);

    return true;
  } catch {
    return false;
  }
}

export async function deleteStudent(id: string): Promise<void> {
  try {
    const intake = await kv.hget(`student:${id}`, "intake");
    const phone = await kv.hget(`student:${id}`, "phone");
    if (intake) await kv.srem(`students:by_intake:${intake}`, id);
    if (phone) await kv.srem(`students:by_phone:${phone}`, id);
    await kv.del(`student:${id}`);
  } catch {
    // Non-critical failure
  }
}

/** Leaderboard helpers using Redis Sorted Sets (ZSET) */
export async function addLeaderboardScore(intake: string, mode: "time30" | "time60" | "code", studentId: string, wpm: number): Promise<void> {
  // Add to sorted set keyed by intake and mode; negative WPM for ascending rank
  const key = `leaderboard:${mode}:${intake}`;
  await kv.zadd(key, -wpm, studentId);
  // Keep only top 100 scores per leaderboard
  const members = await kv.zrange(key, 0, 99);
  if (members.length < 100) return;
  // Remove lowest score if we exceed 100
  const lowest = members[members.length - 1];
  const lowestWpm = Math.abs(Number(lowest));
  const currentCount = await kv.zcard(key);
  if (currentCount > 100) {
    await kv.zrem(key, lowest);
  }
}

export async function getLeaderboard(intake: string, mode: "time30" | "time60" | "code"): Promise<Array<{ studentId: string; wpm: number }>> {
  const key = `leaderboard:${mode}:${intake}`;
  const results = await kv.zrange(key, 0, -1);
  return results.map((r: string) => {
    // The score is stored as -wpm in the ZSET, so negate it back
    return { studentId: r, wpm: Math.abs(Number(r)) };
  }).sort((a, b) => b.wpm - a.wpm);
}

export async function getTopWPM(intake: string, mode: "time30" | "time60" | "code"): Promise<number> {
  const key = `leaderboard:${mode}:${intake}`;
  const members = await kv.zrange(key, 0, 0);
  if (!members || members.length === 0) return 0;
  return Math.abs(Number(members[0]));
}

export async function getStudentsByIntake(intake: string): Promise<string[]> {
  try {
    const ids = await kv.smembers(`students:by_intake:${intake}`);
    return ids || [];
  } catch {
    return [];
  }
}

export async function getStudentsByPhone(phone: string): Promise<string[]> {
  try {
    const ids = await kv.smembers(`students:by_phone:${phone}`);
    return ids || [];
  } catch {
    return [];
  }
}

/** Legacy: registrations array accessors */
export async function getAllStudentsLegacy(): Promise<any[]> {
  try {
    const all = await kv.get<any[]>("registrations") || [];
    return all;
  } catch {
    return [];
  }
}

export async function setAllStudentsLegacy(all: any[]): Promise<void> {
  try {
    await kv.set("registrations", all);
  } catch {
    // Fallback: migrate individual records
    for (const rec of all) {
      const id = String(rec.id || "").trim();
      if (id) await setStudent(id, rec);
    }
  }
}

/** Financial Ledger Helpers */

/** Record a financial transaction in the dedicated payments ledger. */
export async function recordPayment(
  studentId: string,
  amount: number,
  reference: string,
  paidBy: string
): Promise<void> {
  const key = `payment:${Date.now().toString(36)}+${Math.random().toString(36).slice(2, 6)}`;
  const entry = {
    id: key,
    studentId,
    amount,
    reference: reference || "",
    date: new Date().toISOString(),
    paidBy,
  };
  try {
    // Read existing payments and append
    const existingStr = await kv.get<string>("payments_ledger") || "[]";
    const existing = JSON.parse(existingStr);
    existing.push(entry);
    // Keep only last 1000 entries to prevent unbounded growth
    if (existing.length > 1000) existing.shift();
    await kv.set("payments_ledger", JSON.stringify(existing));
  } catch {
    // Fallback: just store the new entry
    await kv.set("payments_ledger", JSON.stringify([entry]));
  }
  return;
}

/** Get all payments from the ledger. */
export async function getPaymentsLedger(): Promise<Array<{
  id: string;
  studentId: string;
  amount: number;
  reference: string;
  date: string;
  paidBy: string;
}>> {
  try {
    const data = await kv.get<string>("payments_ledger");
    if (!data) return [];
    return JSON.parse(data);
  } catch {
    return [];
  }
}

/** Get payments for a specific student. */
export async function getStudentPayments(studentId: string): Promise<Array<{
  id: string;
  amount: number;
  reference: string;
  date: string;
}>> {
  const all = await getPaymentsLedger();
  return all.filter((p) => p.studentId === studentId);
}

/** Calculate total payments for a student. */
export async function calculateStudentTotalPaid(studentId: string): Promise<number> {
  const payments = await getStudentPayments(studentId);
  return payments.reduce((sum, p) => sum + p.amount, 0);
}
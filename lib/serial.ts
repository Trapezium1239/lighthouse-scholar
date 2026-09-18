/** Serial number management for Lighthouse students.

Rule:
- One unique serial number per **person** (identified by phone).
- The same phone keeps the same serial across every course they take
  (e.g. Basic Class → Master Class).
- A genuinely new phone gets the next number in the global sequence.
- Format: "LHS-0001", "LHS-0002", ...  (1-indexed, zero-padded to 4).

Backfill helper `assignSerialsToExisting()` runs once to slot serials into
records that were created before this feature. After that, every record
in `registrations` carries a `serial` string.

Redis keys used:
  - `lia_serial_counter` — integer, next free index (1-based).
  - `lia_serial_by_phone` — hash: phone → serial string.
*/

import { kv } from "./kv";

const SERIAL_PREFIX = "LHS-";
const ZERO_PAD = 4; // "0001"
const COUNTER_KEY = "lia_serial_counter";
const PHONE_MAP_KEY = "lia_serial_by_phone";

export type SerialId = string; // e.g. "LHS-0001"

/** Format a raw index (1) into a display serial ("LHS-0001"). */
export function formatSerial(index: number): string {
  const n = Math.max(1, Math.floor(Number(index) || 0));
  return SERIAL_PREFIX + String(n).padStart(ZERO_PAD, "0");
}

/** Pull the numeric index out of a serial string ("LHS-0007" → 7, "7" → 7). */
export function serialIndex(serial: string | null | undefined): number {
  if (!serial) return 0;
  const m = String(serial).match(/(\d+)\s*$/);
  return m ? Number(m[1]) : 0;
}

/** Next number in the global sequence (never assigned yet). */
async function nextIndex(): Promise<number> {
  const n = (await kv.incr(COUNTER_KEY)) || 1;
  return n;
}

/** Allocate the next unused serial in the global sequence. Used by importers
 * for records that have no phone yet (sheet rows) — the number is burned
 * immediately so nothing else can take it. */
export async function nextSerial(): Promise<string> {
  return formatSerial(await nextIndex());
}

/** Get the current sequence value (for display / backfill). */
export async function currentIndex(): Promise<number> {
  const n = await kv.get<number>(COUNTER_KEY);
  return Number(n) || 0;
}

/** Make sure the global sequence is at least `index` so later auto numbers
 * never collide with a number that came from an imported sheet. */
export async function ensureIndexAtLeast(index: number): Promise<void> {
  const want = Math.floor(Number(index) || 0);
  if (want <= 0) return;
  const cur = await currentIndex();
  if (want > cur) await kv.set(COUNTER_KEY, want);
}

/** Read the phone → serial map. */
async function phoneSerial(phone: string): Promise<string | null> {
  const hit = await kv.hget(PHONE_MAP_KEY, phone);
  return typeof hit === "string" && hit ? hit : null;
}

/** Remember that a phone owns a serial (and keep the counter ahead of it). */
export async function registerSerial(phone: string, serial: string): Promise<void> {
  const ph = String(phone || "").trim();
  if (!ph || !serial) return;
  await kv.hset(PHONE_MAP_KEY, { [ph]: serial });
  await ensureIndexAtLeast(serialIndex(serial));
}

/** Given a phone, return the serial already assigned to that person,
 * or assign a new one and return it. Checks, in order:
 *   1. the phone → serial hash (fast path),
 *   2. any existing registration record for that phone that already has one,
 *   3. a brand new number from the global sequence.
 */
export async function serialForPhone(phone: string): Promise<string> {
  const ph = String(phone || "").trim();
  if (!ph) throw new Error("serialForPhone: phone required");

  // Already assigned to this phone → reuse.
  const known = await phoneSerial(ph);
  if (known) return known;

  // A record created before this feature (or imported from a sheet) may already
  // carry a serial — adopt it instead of burning a new number.
  const all = (await kv.get<any[]>("registrations")) || [];
  for (const r of all) {
    if (String(r?.phone || "").trim() !== ph) continue;
    const own = recordSerial(r);
    if (own) {
      await registerSerial(ph, own);
      return own;
    }
  }

  // New phone → next index in sequence.
  const serial = formatSerial(await nextIndex());
  await kv.hset(PHONE_MAP_KEY, { [ph]: serial });
  return serial;
}

/** Allocate the next serial number without a phone to attach it to
 * (imported past students whose phone is not known yet). */
export async function allocateSerial(): Promise<string> {
  return formatSerial(await nextIndex());
}

/** Return the serial attached to a registration record, if any. */
export function recordSerial(rec: any): string | null {
  const s = rec?.serial;
  if (!s) return null;
  return String(s).trim() || null;
}

/**
 * Stamp a record with its serial. Honours a serial the record already has
 * (imported score sheets carry their own), otherwise allocates/looks one up by
 * phone so the same person always keeps the same number.
 * Mutates and returns the record.
 */
export async function stampSerial(rec: any): Promise<any> {
  const phone = String(rec?.phone || "").trim();
  const own = recordSerial(rec);
  if (own) {
    if (phone) await registerSerial(phone, own);
    rec.serial = own;
    return rec;
  }
  if (phone) rec.serial = await serialForPhone(phone);
  return rec;
}

// ── backfill ─────────────────────────────────────────────────────────────────

/** Run once to slot serial numbers into every registration that doesn't yet
 * have one. Existing serials are *never* overwritten.
 *
 * Phone dedup: if two records share a phone but only one has a serial,
 * the missing one inherits the same serial (same person). If *neither*
 * has a serial, the first seen gets a new one and the sibling keeps it.
 *
 * @returns number of records that were assigned a serial during this run.
 */
export async function assignSerialsToExisting(): Promise<number> {
  const all = (await kv.get<any[]>("registrations")) || [];
  if (all.length === 0) return 0;

  // Pre-load every phone that already has a serial (fast path — no Redis
  // writes for those phones at all), and adopt record-level serials (imported
  // sheets carry their own numbers) into the phone map.
  const assignedMap = new Map<string, string>();
  for (const r of all) {
    const ph = String(r.phone || "").trim();
    if (!ph) continue;
    const own = recordSerial(r);
    if (own) {
      await ensureIndexAtLeast(serialIndex(own));
      if (!assignedMap.has(ph)) {
        assignedMap.set(ph, own);
        await registerSerial(ph, own);
      }
      continue;
    }
    const s = await phoneSerial(ph);
    if (s) assignedMap.set(ph, s);
  }

  let assigned = 0;
  for (const r of all) {
    const ph = String(r.phone || "").trim();
    if (!ph) continue;
    if (recordSerial(r)) continue; // already stamped on the record

    const known = assignedMap.get(ph);
    let serial: string;
    if (known) {
      // Same phone as a sibling that already got a serial → share it.
      serial = known;
    } else {
      serial = formatSerial(await nextIndex());
      assignedMap.set(ph, serial);
      await kv.hset(PHONE_MAP_KEY, { [ph]: serial });
      assigned++;
    }
    r.serial = serial;
  }

  if (assigned > 0) {
    await kv.set("registrations", all);
  }
  return assigned;
}

/** Clear the phone→serial hash (used for testing reset only — never in
 * production without an explicit intent). */
export async function clearSerialMap(): Promise<void> {
  await kv.del(PHONE_MAP_KEY);
}

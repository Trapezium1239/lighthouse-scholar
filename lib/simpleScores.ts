import { kv } from "./kv";
import { getCourseConfig, subjectEarned } from "./scores";
import { calculateGrade } from "./grading";

/**
 * Server-side bridge between the weekly attendance register ("weekly-attendance")
 * and the score store ("simple-scores").
 *
 * The score sheet and transcripts read their Attendance mark from the student's
 * `simple-scores` entry (`entry.attendance`, folded into the Attendance subject).
 * This helper recomputes that percentage straight from the register and refreshes
 * the entry's total + grade, so tapping ✓/✗ in the attendance tracker is reflected
 * in the totals IMMEDIATELY — no re-save from the score sheet needed.
 */

/** Record key: phone when unique, else the id (shared family phone → id). */
export function recKeyFor(students: any[], s: any): string {
  const phone = String(s?.phone || "").trim();
  if (!phone) return String(s?.id || "");
  const dup = students.filter((x) => String(x?.phone || "").trim() === phone).length > 1;
  return dup ? String(s?.id || "") : phone;
}

/** Attendance % (0-100) for one record key across the whole register. */
export function attendancePctFromStore(attStore: any, key: string): number {
  let held = 0;
  let present = 0;
  for (const week of Object.values(attStore || {})) {
    for (const day of Object.values(week as Record<string, Record<string, string>>)) {
      const val = day?.[key];
      if (val !== undefined) {
        held++;
        if (String(val) === "1") present++;
      }
    }
  }
  if (held === 0) return 0;
  return Math.round((present / held) * 100);
}

/** Mirror of the simple-scores route's total computation. */
function recomputeEntry(student: any, entry: any): void {
  const config = getCourseConfig(student?.course || "Basic Class");
  if (!config) return;
  const subjects = entry.subjects || {};
  let earned = 0;
  for (const subj of config.subjects) {
    if (subj.name === "Attendance") {
      // Prefer an explicit override (subjects.Attendance.total), else the register %
      const overridden = Number(subjects["Attendance"]?.total);
      const attMark =
        Number.isFinite(overridden) && subjects["Attendance"]?.total !== undefined
          ? overridden
          : Number(entry.attendance ?? 0);
      earned += Math.min(attMark, 100);
    } else {
      earned += subjectEarned(subj, subjects[subj.name] || {});
    }
  }
  const pct = config.totalMax > 0 ? (earned / config.totalMax) * 100 : 0;
  entry.total = Math.round(pct * 100) / 100;
  entry.grade = calculateGrade(pct).grade;
}

/**
 * Recompute attendance % from the weekly register and write it (plus the
 * recomputed total/grade) into the matching simple-scores entries.
 *
 * @param recKeys  limit the sync to these record keys (a tracker save passes the
 *                 keys it just wrote). Omit to sync everyone on file.
 * @returns how many entries were refreshed.
 */
export async function syncAttendanceToScores(recKeys?: string[]): Promise<number> {
  const students = (await kv.get<any[]>("registrations")) || [];
  const attStore = (await kv.get<any>("weekly-attendance")) || {};
  const scores = (await kv.get<Record<string, any>>("simple-scores")) || {};

  const only = recKeys && recKeys.length > 0 ? new Set(recKeys) : null;
  let updated = 0;

  for (const s of students) {
    const key = recKeyFor(students, s);
    if (!key) continue;
    const hasEntry = !!scores[key];
    // Untouched students without an entry stay untouched.
    if (only ? !only.has(key) : !hasEntry) continue;

    const pct = attendancePctFromStore(attStore, key);
    if (!scores[key]) scores[key] = { subjects: {}, attendance: 0, total: 0, grade: "F" };
    const entry = scores[key];
    entry.attendance = pct;
    recomputeEntry(s, entry);
    updated++;
  }

  if (updated > 0) {
    await kv.set("simple-scores", scores);
  }
  return updated;
}

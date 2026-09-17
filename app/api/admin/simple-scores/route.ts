import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkStaffAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import { getCourseConfig, subjectEarned } from "@/lib/scores";
import { calculateGrade } from "@/lib/grading";

export const dynamic = "force-dynamic";

/**
 * Redis key: "simple-scores"
 * Shape: {
 *   [phone]: {
 *     subjects: {
 *       "Computer & File Management": { test: number, exam: number },
 *       "Microsoft Word":             { component1: number, component2: number, component3: number },
 *       "PowerPoint":                 { component1: number, component2: number, component3: number },
 *       "Excel":                      { component1: number, component2: number, component3: number },
 *       "Attendance":                 { total: number },
 *       "Cumulative":                 { total: number },   // Master/Pro only
 *     },
 *     attendance: number,   // computed percentage (0-100)
 *     total:      number,   // computed score out of 100
 *     grade:      string,   // A/B/C/D/F
 *   }
 * }
 */

// ---------- helpers ----------

function computeTotals(
  phone: string,
  entry: any,
  students: any[]
): void {
  // Records are keyed by phone, falling back to student id for students
  // whose phone is not yet known — or whose phone is shared with a sibling
  // (see components' recKey logic).
  const student = students.find(
    (s: any) => (s.phone || s.id) === phone || (s.id && s.id === phone)
  );
  const course  = student?.course || "Basic Class";
  const config  = getCourseConfig(course);
  if (!config) return;

  const subjects = entry.subjects || {};
  let earned = 0;

  for (const subj of config.subjects) {
    if (subj.name === "Attendance") {
      // Prefer an explicit override (subjects.Attendance.total), else the register %
      const overridden = Number(subjects["Attendance"]?.total);
      const attMark = Number.isFinite(overridden) && subjects["Attendance"]?.total !== undefined
        ? overridden
        : Number(entry.attendance ?? 0);
      earned += Math.min(attMark, 100);
    } else {
      earned += subjectEarned(subj, subjects[subj.name] || {});
    }
  }

  const pct   = config.totalMax > 0 ? (earned / config.totalMax) * 100 : 0;
  const grade = calculateGrade(pct);

  entry.total = Math.round(pct * 100) / 100;
  entry.grade = grade.grade;
}

// ---------- GET ----------

export async function GET(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const scores   = (await kv.get<Record<string, any>>("simple-scores")) || {};
    const students = (await kv.get<any[]>("registrations")) || [];

    // Recompute totals on read so the response is always fresh
    for (const phone of Object.keys(scores)) {
      computeTotals(phone, scores[phone], students);
    }

    return NextResponse.json({ scores, students });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// ---------- POST ----------

export async function POST(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const body = await request.json();
    const { phone, subject, component, value, scores: bulkScores, attendance } = body as {
      phone:       string;
      subject?:    string;
      component?:  string;
      value?:      number;
      scores?:     Record<string, number>;   // { component: value } map for one subject
      attendance?: number;                   // pre-computed attendance percentage to store
    };

    if (!phone) {
      return NextResponse.json({ error: "Missing phone" }, { status: 400 });
    }

    const allScores = (await kv.get<Record<string, any>>("simple-scores")) || {};
    const students  = (await kv.get<any[]>("registrations"))               || [];

    if (!allScores[phone]) {
      allScores[phone] = { subjects: {}, attendance: 0, total: 0, grade: "F" };
    }

    const entry = allScores[phone];
    if (!entry.subjects) entry.subjects = {};

    // --- update path 1: single component value ---
    if (subject && component !== undefined && value !== undefined) {
      if (!entry.subjects[subject]) entry.subjects[subject] = {};
      entry.subjects[subject][component] = Number(value);
    }

    // --- update path 2: bulk scores for one subject ---
    if (subject && bulkScores) {
      if (!entry.subjects[subject]) entry.subjects[subject] = {};
      for (const [comp, val] of Object.entries(bulkScores)) {
        entry.subjects[subject][comp] = Number(val);
      }
    }

    // --- update path 3: attendance percentage ---
    if (attendance !== undefined) {
      entry.attendance = Number(attendance);
    }

    computeTotals(phone, entry, students);
    await kv.set("simple-scores", allScores);

    const student = students.find(
      (s: any) => (s.phone || s.id) === phone || (s.id && s.id === phone)
    );
    const name    = student ? `${student.firstName} ${student.surname}`.trim() : phone;
    await logEvent(
      "scores",
      `Updated scores for ${name}${subject ? ` — ${subject}` : ""}`,
      "staff"
    );

    return NextResponse.json({ ok: true, entry });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

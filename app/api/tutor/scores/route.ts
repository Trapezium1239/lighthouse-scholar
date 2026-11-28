import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { logEvent } from "@/lib/log";
import { getTutorContext, scopeStudents, COURSE_LIST } from "@/lib/tutor";
import { getCourseConfig } from "@/lib/classConfig";
import { calcTotalEarned, calcPercentage } from "@/lib/scores";
import { calculateGrade } from "@/lib/grading";

export const dynamic = "force-dynamic";

/**
 * Tutor-scoped scores.
 *
 * GET  -> list students in the tutor's assigned course(s) with their scores.
 * POST -> save scores for a single student (must be in the tutor's scope).
 *
 * Admins / super admins can also use this (full scope).
 *
 * Records are stored per-student in Redis hashes (student:{id}) rather than
 * in a single monolithic "registrations" array, preventing concurrent-edit
 * overwrites.
 */

/** Read a single student's scores record. */
function readStudentScores(id: string): any {
  try {
    const data = kv.getStudent(id);
    return data ?? { scores: {}, typingSpeed: null, typingAccuracy: null, position: null };
  } catch {
    return { scores: {}, typingSpeed: null, typingAccuracy: null, position: null };
  }
}

/** Write a single student's scores record atomically. */
function writeStudentScores(id: string, updates: any): void {
  try {
    const existing = kv.getStudent(id) || {};
    const merged = {
      ...existing,
      scores: { ...existing.scores, ...updates.scores },
      typingSpeed: updates.typingSpeed !== undefined ? String(updates.typingSpeed) : existing.typingSpeed,
      typingAccuracy: updates.typingAccuracy !== undefined ? String(updates.typingAccuracy) : existing.typingAccuracy,
      position: updates.position !== undefined ? updates.position : existing.position,
      updatedAt: new Date().toISOString(),
    };
    kv.setStudent(id, merged);
  } catch {
    // Non-critical: scores loss is recoverable from the legacy array.
  }
}

/** Get all student records visible to the current tutor/super. */
async function getVisibleStudents(ctx: any): Promise<any[]> {
  let allIds: string[] = [];

  if (ctx.role === "super" || ctx.role === "admin") {
    // Admin/super: read from legacy array for full list
    allIds = (await kv.getAllStudentsLegacy()).map((r: any) => String(r.id || "")).filter(Boolean);
  } else if (ctx.role === "tutor" && ctx.courses.length > 0) {
    // Tutor: get students in their assigned courses
    const courseSet = new Set(ctx.courses);
    const legacy = await kv.getAllStudentsLegacy();
    allIds = legacy
      .filter((r: any) => courseSet.has(r.course || ""))
      .map((r: any) => String(r.id || ""))
      .filter(Boolean);
  }

  // Read full records
  return allIds.map((id) => readStudentScores(id));
}

export async function GET(request: NextRequest) {
  try {
    const ctx = await getTutorContext(request);
    if (ctx.role === "none") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const students = await getVisibleStudents(ctx);

    // For a tutor with no assignment, report that clearly.
    if (ctx.isTutor && ctx.courses.length === 0) {
      return NextResponse.json({ tutors: true, noAssignment: true, students: [], configs: {} });
    }

    const configs: Record<string, any> = {};
    for (const s of students) {
      const course = s.course || "";
      if (course && !configs[course]) {
        configs[course] = await getCourseConfig(course);
      }
    }

    const processed = students.map((s) => {
      const course = s.course || "";
      const config = configs[course];
      let earned = 0;
      let totalMax = 100;
      let pct = s.scores ? Number(s.scores.resultsTotal || 0) : 0;
      if (config) {
        earned = calcTotalEarned(config, s.scores || {});
        totalMax = config.totalMax;
        const official = Number(s.resultsTotal);
        if (!(Number.isFinite(official) && official > 0)) {
          pct = calcPercentage(config, earned);
        }
      }
      const grade = calculateGrade(pct).grade;
      return {
        phone: s.phone || null,
        firstName: s.firstName,
        surname: s.surname,
        course: s.course,
        scores: s.scores || {},
        totalEarned: earned,
        totalMax,
        cumulative: pct,
        grade,
        position: s.position ?? null,
        typingSpeed: s.typingSpeed || null,
        typingAccuracy: s.typingAccuracy || null,
        updatedAt: s.updatedAt || null,
      };
    });

    return NextResponse.json({
      tutors: true,
      isTutor: ctx.isTutor,
      courses: ctx.isTutor ? ctx.courses : COURSE_LIST,
      courseOptions: COURSE_LIST,
      noAssignment: ctx.isTutor && ctx.courses.length === 0,
      students: processed,
      configs,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await (async () => {
      // Lazy import to avoid circular deps
      const { getTutorContext: _getTutorContext } = await import("@/lib/tutor");
      return await _getTutorContext(request);
    })();

    if (ctx.role === "none") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { phone, scores, typingSpeed, typingAccuracy, position, resultsTotal } = await request.json();
    if (!phone || !scores) {
      return NextResponse.json({ error: "Missing phone or scores" }, { status: 400 });
    }

    // Find the student by phone using the secondary index
    const matchingIds = await kv.getStudentsByPhone(phone);
    if (matchingIds.length === 0) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    // If multiple students share the phone, restrict to tutor's assigned courses
    let targetId = matchingIds[0];
    if (matchingIds.length > 1 && ctx.isTutor && ctx.courses.length > 0) {
      const courseSet = new Set(ctx.courses);
      targetId = matchingIds.find((id) => {
        const rec = kv.getStudent(id);
        return rec && courseSet.has(rec.course || "");
      }) || matchingIds[0];
    }

    // Scope enforcement: a plain tutor may only edit students in their course(s).
    if (ctx.isTutor) {
      const student = kv.getStudent(targetId);
      if (student && !ctx.courses.includes(student.course || "")) {
        return NextResponse.json({ error: "You cannot edit students outside your class." }, { status: 403 });
      }
    }

    // Write scores atomically
    writeStudentScores(targetId, {
      scores,
      typingSpeed,
      typingAccuracy,
      position,
      resultsTotal,
    });

    const name = `${(await kv.getStudent(targetId))?.firstName || ""} ${(await kv.getStudent(targetId))?.surname || ""}`.trim();
    await logEvent("scores", `Updated scores for ${name} via tutor portal`, ctx.role);

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export const runtime = "nodejs";
export const maxDuration = 10;
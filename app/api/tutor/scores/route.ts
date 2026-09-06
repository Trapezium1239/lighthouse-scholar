import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { logEvent } from "@/lib/log";
import {
  getTutorContext,
  scopeStudents,
  COURSE_LIST,
} from "@/lib/tutor";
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
 */
export async function GET(request: NextRequest) {
  try {
    const ctx = await getTutorContext(request);
    if (ctx.role === "none") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const all = (await kv.get<any[]>("registrations")) || [];
    const visible = scopeStudents(all, ctx.role, ctx.courses);

    // For a tutor with no assignment, report that clearly.
    if (ctx.isTutor && ctx.courses.length === 0) {
      return NextResponse.json({ tutors: true, noAssignment: true, students: [], configs: {} });
    }

    const configs: Record<string, any> = {};
    for (const c of Array.from(new Set<string>(visible.map((s: any) => s.course || "")))) {
      configs[c] = await getCourseConfig(c);
    }

    const students = await Promise.all(
      visible.map(async (s) => {
        const course = s.course || "";
        const config = configs[course];
        let earned = 0;
        let totalMax = 100;
        let pct = s.resultsTotal ? Number(s.resultsTotal) : 0;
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
          phone: s.phone,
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
      })
    );

    return NextResponse.json({
      tutors: true,
      isTutor: ctx.isTutor,
      courses: ctx.isTutor ? ctx.courses : COURSE_LIST,
      courseOptions: COURSE_LIST,
      noAssignment: ctx.isTutor && ctx.courses.length === 0,
      students,
      configs,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await getTutorContext(request);
    if (ctx.role === "none") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { phone, scores, typingSpeed, typingAccuracy, position, resultsTotal } = await request.json();
    if (!phone || !scores) {
      return NextResponse.json({ error: "Missing phone or scores" }, { status: 400 });
    }

    const all = (await kv.get<any[]>("registrations")) || [];
    const idx = all.findIndex((r) => String(r?.phone || "") === String(phone));
    if (idx === -1) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    // Scope enforcement: a plain tutor may only edit students in their course(s).
    if (ctx.isTutor) {
      const studentCourse = all[idx].course || "";
      if (!ctx.courses.includes(studentCourse)) {
        return NextResponse.json({ error: "You cannot edit students outside your class." }, { status: 403 });
      }
    }

    if (!all[idx].scores) all[idx].scores = {};
    all[idx].scores = scores;
    if (typingSpeed !== undefined) all[idx].typingSpeed = String(typingSpeed);
    if (typingAccuracy !== undefined) all[idx].typingAccuracy = String(typingAccuracy);
    if (position !== undefined) all[idx].position = position;
    if (resultsTotal !== undefined) all[idx].resultsTotal = resultsTotal;
    all[idx].updatedAt = new Date().toISOString();

    await kv.set("registrations", all);

    const name = `${all[idx].firstName || ""} ${all[idx].surname || ""}`.trim();
    await logEvent("scores", `Updated scores for ${name} via tutor portal`, ctx.role);

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export const runtime = "nodejs";
export const maxDuration = 10;
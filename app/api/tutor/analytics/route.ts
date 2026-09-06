import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import {
  getTutorContext,
  scopeStudents,
  COURSE_LIST,
} from "@/lib/tutor";
import { getCourseConfig } from "@/lib/classConfig";
import { calcTotalEarned, calcPercentage, subjectEarned } from "@/lib/scores";
import { calculateGrade } from "@/lib/grading";

export const dynamic = "force-dynamic";

/** Build analytics data for a single course from its students + attendance. */
export async function GET(request: NextRequest) {
  try {
    const ctx = await getTutorContext(request);
    if (ctx.role === "none") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const courseFilter = searchParams.get("course") || "";

    const all = (await kv.get<any[]>("registrations")) || [];
    let visible = scopeStudents(all, ctx.role, ctx.courses);

    if (courseFilter) visible = visible.filter((s: any) => s.course === courseFilter);
    else if (ctx.isTutor && ctx.courses.length) {
      visible = visible.filter((s: any) => ctx.courses.includes(s.course || ""));
    }

    // Per-course analytics
    const courseGroups: Record<string, any[]> = {};
    for (const s of visible) {
      const c = s.course || "Unassigned";
      if (!courseGroups[c]) courseGroups[c] = [];
      courseGroups[c].push(s);
    }

    const byCourse: any[] = [];
    for (const [course, students] of Object.entries(courseGroups)) {
      const config = await getCourseConfig(course);

      // ---- subject averages + student list with per-subject percentages ----
      const subjectStats: any[] = [];
      if (config) {
        for (const subject of config.subjects.filter((x) => x.name !== "Attendance")) {
          const vals = students.map((s) => {
            const subj = s.scores?.[subject.name] || {};
            const earned = subjectEarned(subject, subj);
            return subject.max ? (earned / subject.max) * 100 : 0;
          }).filter((v) => Number.isFinite(v));
          const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
          subjectStats.push({ name: subject.name, average: Math.round(avg * 10) / 10 });
        }
      }

      // ---- cumulative (overall %) for each student (for ranking / histograms) ----
      const studentSeries = students.map((s: any) => {
        const official = Number(s.resultsTotal);
        let cum = Number.isFinite(official) && official > 0 ? official : 0;
        if (config && !(cum > 0)) {
          cum = calcPercentage(config, calcTotalEarned(config, s.scores || {}));
        }
        return {
          name: `${s.firstName || ""} ${s.surname || ""}`.trim() || s.phone,
          phone: s.phone,
          cum: Math.round(cum * 10) / 10,
          grade: calculateGrade(cum).grade,
          typingSpeed: s.typingSpeed || null,
        };
      });
      studentSeries.sort((a, b) => b.cum - a.cum);

      // ---- grade distribution ----
      const gradeBuckets = ["A", "B", "C", "D", "F"].map((g) => ({
        grade: g,
        count: studentSeries.filter((s) => s.grade === g).length,
      }));
      const avgCum = studentSeries.length
        ? studentSeries.reduce((a, b) => a + b.cum, 0) / studentSeries.length
        : 0;

      // ---- attendance for this course ----
      const attendanceMap = (await kv.get<Record<string, Record<string, boolean>>>("attendance")) || {};
      const phoneSet = new Set(students.map((s: any) => String(s.phone || "")));
      const attendanceDates: string[] = [];
      const attendanceTrend: { date: string; rate: number }[] = [];
      for (const date of Object.keys(attendanceMap).sort()) {
        const day = attendanceMap[date];
        let present = 0;
        let total = 0;
        for (const ph of Array.from(phoneSet)) {
          if (day[ph] !== undefined) { total++; if (day[ph]) present++; }
        }
        if (total > 0) {
          attendanceDates.push(date);
          attendanceTrend.push({ date, rate: Math.round((present / total) * 100) });
        }
      }
      let avgAttendance = 0;
      if (attendanceTrend.length) {
        avgAttendance = Math.round(
          attendanceTrend.reduce((a, b) => a + b.rate, 0) / attendanceTrend.length
        );
      }

      // ---- per-student attendance rate ----
      const attendanceByStudent = students.map((s: any) => {
        const ph = String(s.phone || "");
        let present = 0;
        let total = 0;
        for (const date of Object.keys(attendanceMap)) {
          const record = attendanceMap[date][ph];
          if (record !== undefined) { total++; if (record) present++; }
        }
        return {
          name: `${s.firstName || ""} ${s.surname || ""}`.trim() || ph,
          rate: total ? Math.round((present / total) * 100) : 0,
        };
      });

      byCourse.push({
        course,
        studentCount: students.length,
        average: Math.round(avgCum * 10) / 10,
        subjectStats,
        studentSeries,
        gradeBuckets,
        attendanceDates,
        attendanceTrend,
        avgAttendance,
        attendanceByStudent,
        best: studentSeries[0] || null,
      });
    }

    return NextResponse.json({
      tutors: true,
      isTutor: ctx.isTutor,
      rosterCourses: ctx.isTutor ? ctx.courses : COURSE_LIST,
      courseOptions: COURSE_LIST,
      noAssignment: ctx.isTutor && ctx.courses.length === 0,
      courseData: byCourse,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export const runtime = "nodejs";
export const maxDuration = 10;
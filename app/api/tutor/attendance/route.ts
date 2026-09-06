import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { logEvent } from "@/lib/log";
import { getTutorContext, scopeStudents } from "@/lib/tutor";

export const dynamic = "force-dynamic";

/**
 * Tutor-scoped attendance.
 *
 * GET  -> students in the tutor's course(s) with their attendance + stats.
 * POST -> mark attendance for one date for the tutor's students.
 */
export async function GET(request: NextRequest) {
  try {
    const ctx = await getTutorContext(request);
    if (ctx.role === "none") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const courseFilter = searchParams.get("course") || "";
    const dateFilter = searchParams.get("date") || "";

    const all = (await kv.get<any[]>("registrations")) || [];
    let visible = scopeStudents(all, ctx.role, ctx.courses);
    if (courseFilter) visible = visible.filter((s: any) => s.course === courseFilter);

    const attendance = (await kv.get<Record<string, Record<string, boolean>>>("attendance")) || {};

    const students = visible.map((s) => {
      const studentAttendance: Record<string, boolean> = {};
      for (const [date, rec] of Object.entries(attendance)) {
        if (rec[s.phone] !== undefined) studentAttendance[date] = rec[s.phone];
      }
      const totalDays = Object.keys(studentAttendance).length;
      const presentDays = Object.values(studentAttendance).filter(Boolean).length;
      const dates = Object.keys(studentAttendance).sort();
      const recent = dateFilter ? (studentAttendance[dateFilter] ?? null) : undefined;
      return {
        phone: s.phone,
        firstName: s.firstName,
        surname: s.surname,
        course: s.course,
        dateMarked: recent,
        dates,
        totalDays,
        presentDays,
        attendanceRate: totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0,
      };
    });

    return NextResponse.json({
      tutors: true,
      isTutor: ctx.isTutor,
      courses: ctx.isTutor ? ctx.courses : ["Basic Class", "Master Class", "Professional Class"],
      students,
      allAttendance: dateFilter ? attendance[dateFilter] || {} : {},
      availableDates: Object.keys(attendance).sort().reverse(),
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

    const { records } = await request.json();
    if (!records || typeof records !== "object") {
      return NextResponse.json({ error: "Missing records" }, { status: 400 });
    }

    const all = (await kv.get<any[]>("registrations")) || [];
    const attendance = (await kv.get<Record<string, Record<string, boolean>>>("attendance")) || {};
    const written: Record<string, Record<string, boolean>> = {};
    let count = 0;

    for (const [date, dayRecords] of Object.entries(records)) {
      if (!attendance[date]) attendance[date] = {};
      if (!written[date]) written[date] = {};
      for (const [phone, present] of Object.entries(dayRecords as Record<string, boolean>)) {
        // Scope enforcement: only allow marking students in the tutor's class.
        const student = all.find((r) => String(r?.phone || "") === String(phone));
        if (!student) continue;
        if (ctx.isTutor) {
          const studentCourse = student.course || "";
          if (!ctx.courses.includes(studentCourse)) continue;
        }
        attendance[date][phone] = !!present;
        written[date][phone] = !!present;
        count++;
      }
    }

    await kv.set("attendance", attendance);
    await logEvent("attendance", `Marked attendance for ${count} students via tutor portal`, ctx.role);

    return NextResponse.json({ ok: true, marked: count });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export const runtime = "nodejs";
export const maxDuration = 10;
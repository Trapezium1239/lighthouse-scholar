import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkStaffAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const { searchParams } = new URL(request.url);
    const courseFilter = searchParams.get("course") || "";
    const dateFilter = searchParams.get("date") || "";

    const students = (await kv.get<any[]>("registrations")) || [];
    const attendance = (await kv.get<Record<string, Record<string, boolean>>>("attendance")) || {};

    let filtered = students;
    if (courseFilter) {
      filtered = filtered.filter((s: any) => s.course === courseFilter);
    }

    const result = filtered.map((s: any) => {
      const studentAttendance: Record<string, boolean> = {};
      for (const [date, records] of Object.entries(attendance)) {
        if (records[s.phone] !== undefined) {
          studentAttendance[date] = records[s.phone];
        }
      }
      const totalDays = Object.keys(studentAttendance).length;
      const presentDays = Object.values(studentAttendance).filter(Boolean).length;

      return {
        id: s.id,
        phone: s.phone,
        firstName: s.firstName,
        surname: s.surname,
        course: s.course,
        attendance: dateFilter ? (studentAttendance[dateFilter] ?? null) : studentAttendance,
        totalDays,
        presentDays,
        attendanceRate: totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0,
      };
    });

    return NextResponse.json({ students: result, allAttendance: dateFilter ? attendance[dateFilter] || {} : {} });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const { records } = await request.json();
    if (!records || typeof records !== "object") {
      return NextResponse.json({ error: "Missing records" }, { status: 400 });
    }

    // records is { "YYYY-MM-DD": { "phone": true/false, ... } }
    const attendance = (await kv.get<Record<string, Record<string, boolean>>>("attendance")) || {};

    for (const [date, dayRecords] of Object.entries(records)) {
      if (!attendance[date]) attendance[date] = {};
      for (const [phone, present] of Object.entries(dayRecords as Record<string, boolean>)) {
        attendance[date][phone] = present;
      }
    }

    await kv.set("attendance", attendance);

    const dateKeys = Object.keys(records);
    const totalMarked = Object.values(records).reduce(
      (sum: number, day: any) => sum + Object.keys(day).length,
      0
    );
    await logEvent("attendance", `Marked attendance for ${totalMarked} students on ${dateKeys.join(", ")}`, "admin");

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

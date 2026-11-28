import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { resolvePortalStudent, checkAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Unified attendance: read from weekly-attendance (authoritative). */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = String(searchParams.get("phone") || "").trim();

    // Require authentication for portal attendance
    if (!checkAuth(request)) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const found = await resolvePortalStudent(request, phone);
    if (!found.ok) {
      return NextResponse.json({ error: found.error }, { status: found.status });
    }

    const attendanceMap = (await kv.get<Record<string, Record<string, Record<string, string>>>>("weekly-attendance")) || {};
    const records: { date: string; present: boolean }[] = [];
    for (const [week, dayRecords] of Object.entries(attendanceMap)) {
      for (const [day, dayEntries] of Object.entries(dayRecords)) {
        for (const [studPhone, value] of Object.entries(dayEntries)) {
          if (studPhone === phone) {
            records.push({ date: `${week} ${day}`, present: value === "1" });
          }
        }
      }
    }
    records.sort((a, b) => (a.date < b.date ? 1 : -1));
    const present = records.filter((a: any) => a.present).length;
    const expected = records.length;
    const percent = expected > 0 ? Math.min(100, Math.round((present / expected) * 100)) : 0;

    return NextResponse.json({
      attendance: records,
      present,
      expected,
      percent,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

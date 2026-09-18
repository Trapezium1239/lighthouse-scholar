import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { resolvePortalStudent } from "@/lib/portalStudent";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = String(searchParams.get("phone") || "").trim();

    const found = await resolvePortalStudent(request, phone);
    if (!found.ok) {
      return NextResponse.json({ error: found.error }, { status: found.status });
    }

    const attendanceMap = (await kv.get<Record<string, Record<string, boolean>>>("attendance")) || {};
    const records: { date: string; present: boolean }[] = [];
    for (const [date, dayRecords] of Object.entries(attendanceMap)) {
      if (dayRecords[phone] !== undefined) {
        records.push({ date, present: dayRecords[phone] });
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

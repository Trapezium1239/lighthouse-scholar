import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { authedPhone } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = String(searchParams.get("phone") || "").trim();

    if (!authedPhone(request, phone)) {
      return NextResponse.json({ error: "Not authorized. Please sign in again." }, { status: 401 });
    }

    const all = (await kv.get<any[]>("registrations")) || [];
    const student = all.find((s: any) => String(s?.phone || "").trim() === phone);

    if (!student) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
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

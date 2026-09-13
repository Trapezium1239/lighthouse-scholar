import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkStaffAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

/**
 * Redis key: "weekly-attendance"
 * Shape: { "Week 1": { "Saturday": { [phone]: "1" | "0" | string }, "Sunday": {...} }, ... }
 */

export async function GET(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const attendance = (await kv.get<Record<string, Record<string, Record<string, string>>>>("weekly-attendance")) || {};
    const students   = (await kv.get<any[]>("registrations")) || [];
    return NextResponse.json({ attendance, students });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const body = await request.json();
    const { week, day, records } = body as {
      week: string;
      day: string;
      records: Record<string, string>;
    };

    if (!week || !day || !records) {
      return NextResponse.json({ error: "Missing week, day, or records" }, { status: 400 });
    }

    const attendance = (await kv.get<Record<string, Record<string, Record<string, string>>>>("weekly-attendance")) || {};

    if (!attendance[week]) attendance[week] = {};
    if (!attendance[week][day]) attendance[week][day] = {};

    // Merge — individual phone keys written or overwritten
    for (const [phone, value] of Object.entries(records)) {
      attendance[week][day][phone] = String(value);
    }

    await kv.set("weekly-attendance", attendance);
    await logEvent(
      "attendance",
      `Updated attendance for ${week} ${day} (${Object.keys(records).length} record(s))`,
      "staff"
    );

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

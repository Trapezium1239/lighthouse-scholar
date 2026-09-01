import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    let students = await kv.get<any[]>("registrations") || [];
    if (search) {
      const q = search.toLowerCase();
      students = students.filter(s =>
        (s.surname || "").toLowerCase().includes(q) ||
        (s.firstName || "").toLowerCase().includes(q) ||
        (s.phone || "").includes(q) ||
        (s.regId || "").toLowerCase().includes(q)
      );
    }
    if (status) {
      students = students.filter(s => status === "locked" ? s.locked : !s.locked);
    }
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = "Reg ID,Surname,First Name,Track,Phone,Date,Status\n";
    const rows = students.map(s =>
      `${esc(s.regId || s.id)},${esc(s.surname)},${esc(s.firstName)},${esc(s.track || s.course)},${esc(s.phone)},${esc(s.submittedAt)},${esc(s.locked ? "Locked" : "Pending")}`
    ).join("\n");
    return new NextResponse(header + rows, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="students-${new Date().toISOString().slice(0,10)}.csv"`,
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

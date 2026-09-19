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
    const intake = searchParams.get("intake") || "";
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
    if (intake) {
      students = students.filter(s => String(s.intake || "") === intake);
    }
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = "Reg ID,Surname,First Name,Class,Intake,Phone,Total Fee,Paid,Outstanding,Date,Status\n";
    const rows = students.map(s =>
      `${esc(s.regId || s.id)},${esc(s.surname)},${esc(s.firstName)},${esc(s.course || s.track || "")},${esc(s.intake || "")},${esc(s.phone)},${esc(s.totalFee ?? s.fee ?? 0)},${esc(s.paidAmount ?? 0)},${esc(Math.max(0, (s.totalFee ?? s.fee ?? 0) - (s.paidAmount ?? 0)))},${esc(s.submittedAt)},${esc(s.locked ? "Locked" : "Pending")}`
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

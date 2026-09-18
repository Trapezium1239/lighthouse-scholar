import { NextResponse } from "next/server";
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
    const student = found.student;

    const payments = Array.isArray(student.payments) ? student.payments : [];
    const totalFee = Number(student.totalFee ?? student.fee ?? 0);
    const paidAmount = Number(student.paidAmount ?? payments.reduce((sum: number, p: any) => sum + (Number(p?.amount) || 0), 0));
    const outstanding = Math.max(0, totalFee - paidAmount);
    const percent = totalFee > 0 ? Math.min(100, Math.round((paidAmount / totalFee) * 100)) : 0;

    return NextResponse.json({
      payments,
      totalFee,
      paidAmount,
      outstanding,
      percent,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

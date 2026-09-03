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

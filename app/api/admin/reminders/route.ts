import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import { sendWhatsApp, formatPhone, paymentReminder } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

/**
 * Manual payment reminder trigger for admins.
 * - GET  → list students with outstanding balances (reminder candidates)
 * - POST → send WhatsApp reminds to every student with an outstanding balance
 */
export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const students = (await kv.get<any[]>("registrations")) || [];
    const candidates = students
      .map((s: any) => {
        const payments = Array.isArray(s.payments) ? s.payments : [];
        const totalFee = Number(s.totalFee ?? s.fee ?? 0);
        const paidAmount = Number(s.paidAmount ?? payments.reduce((sum: number, p: any) => sum + (Number(p?.amount) || 0), 0));
        const outstanding = Math.max(0, totalFee - paidAmount);
        return {
          phone: s.phone,
          name: `${s.firstName || ""} ${s.surname || ""}`.trim() || "Student",
          course: s.course || "",
          totalFee,
          paidAmount,
          outstanding,
          hasWhatsApp: /^\d{11}$/.test(String(s.phone || "")),
        };
      })
      .filter((s: any) => s.outstanding > 0);
    return NextResponse.json({ count: candidates.length, candidates });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const { searchParams } = new URL(request.url);
    const intakeFilter = String(searchParams.get("intake") || "").trim();
    const jsonBody = await request.json().catch(() => ({}));
    const bodyIntake = String(jsonBody?.intake || "").trim();
    const intake = intakeFilter || bodyIntake;
    const students = (await kv.get<any[]>("registrations")) || [];
    let sent = 0;
    let errors = 0;
    let filtered = students;
    if (intake) {
      filtered = students.filter(s => String(s.intake || "") === intake);
    }
    for (const s of filtered) {
      const payments = Array.isArray(s.payments) ? s.payments : [];
      const totalFee = Number(s.totalFee ?? s.fee ?? 0);
      const paidAmount = Number(s.paidAmount ?? payments.reduce((sum: number, p: any) => sum + (Number(p?.amount) || 0), 0));
      const outstanding = Math.max(0, totalFee - paidAmount);
      const phone = String(s.phone || "");
      if (outstanding <= 0 || !/^\d{11}$/.test(phone)) continue;
      const name = `${s.firstName || ""} ${s.surname || ""}`.trim() || "Student";
      const ok = await sendWhatsApp({
        to: formatPhone(phone),
        message: paymentReminder(name, totalFee, paidAmount, outstanding),
      });
      if (ok) sent++; else errors++;
    }
    await logEvent("payments", `Sent reminders to ${sent} student(s) with outstanding balances${errors ? ` (${errors} failed)` : ""}${intake ? ` (year: ${intake})` : ""}`, "admin");
    return NextResponse.json({ ok: true, sent, errors, intake });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

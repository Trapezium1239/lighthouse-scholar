import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkStaffAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import { sendWhatsApp, formatPhone, paymentReceived } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const students = (await kv.get<any[]>("registrations")) || [];
    return NextResponse.json({ students });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const { phone, amount, reference } = await request.json();
    if (!phone || !amount) {
      return NextResponse.json({ error: "Missing phone or amount" }, { status: 400 });
    }

    const all = (await kv.get<any[]>("registrations")) || [];
    // Records are keyed by phone; students without a phone fall back to id
    // (mirrors the recKey logic in the roster/attendance/scores components).
    const idx = all.findIndex((r: any) => (r.phone || r.id) === phone);
    if (idx === -1) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    if (!all[idx].payments) all[idx].payments = [];
    if (!all[idx].paidAmount) all[idx].paidAmount = 0;

    const payment = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      amount: Number(amount),
      reference: reference || "",
      date: new Date().toISOString(),
    };

    all[idx].payments.push(payment);
    all[idx].paidAmount = Number(all[idx].paidAmount) + Number(amount);
    all[idx].updatedAt = new Date().toISOString();

    await kv.set("registrations", all);

    const name = `${all[idx].firstName || ""} ${all[idx].surname || ""}`.trim();
    const totalFee = Number(all[idx].totalFee ?? all[idx].fee ?? 0);
    const paidAmount = Number(all[idx].paidAmount ?? 0);
    const outstanding = Math.max(0, totalFee - paidAmount);
    await logEvent("payments", `Recorded payment of NGN ${Number(amount).toLocaleString()} from ${name}${reference ? ` (ref: ${reference})` : ""}`, "admin");

    // Send WhatsApp confirmation to the student (if they have a real phone number)
    try {
      const studentPhone = String(all[idx].phone || "");
      if (/^\d{11}$/.test(studentPhone)) {
        await sendWhatsApp({
          to: formatPhone(studentPhone),
          message: paymentReceived(name || "Student", Number(amount), totalFee, paidAmount, outstanding),
        });
      }
    } catch (err) {
      console.error("Payment recorded but WhatsApp confirmation failed:", err);
    }

    return NextResponse.json({ ok: true, student: all[idx], payment });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

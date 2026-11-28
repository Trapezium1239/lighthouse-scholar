import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkStaffAuth, unauthorized, logEvent } from "@/lib/auth";
import { recordPayment, getPaymentsLedger, getStudentPayments, calculateStudentTotalPaid } from "@/lib/kv";
import { sendWhatsApp, formatPhone, paymentReceived } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

/** GET — list all payments from the financial ledger (admin only). */
export async function GET(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const payments = await getPaymentsLedger();
    return NextResponse.json({ payments });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** POST — record a payment in the financial ledger.
 *  Body: { phone, amount, reference, idempotencyKey }
 *  Records the payment in the dedicated ledger and updates the student's balance.
 */
export async function POST(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const body = await request.json();
    const { phone, amount, reference, idempotencyKey } = body;

    if (!phone || !amount) {
      return NextResponse.json({ error: "Missing phone or amount" }, { status: 400 });
    }

    // Validate amount is a positive finite number
    const amountNum = Number(amount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      return NextResponse.json({ error: "Amount must be a positive number." }, { status: 400 });
    }

    // Idempotency check: prevent double-payments on slow networks
    if (idempotencyKey) {
      const cacheKey = `payment:idempotency:${idempotencyKey}`;
      const alreadyProcessed = await kv.get<boolean>(cacheKey);
      if (alreadyProcessed) {
        // Return the existing payment record from the ledger
        const ledger = await getPaymentsLedger();
        const existing = ledger.find((p: any) => p.idempotencyKey === idempotencyKey || p.reference === idempotencyKey);
        if (existing) {
          const studentId = existing.studentId;
          const totalPaid = await calculateStudentTotalPaid(studentId);
          const allStudents = await kv.get<any[]>("registrations") || [];
          const student = allStudents.find((s: any) => s.id === studentId);
          const totalFee = Number(student?.totalFee ?? student?.fee ?? 0);
          const outstanding = Math.max(0, totalFee - totalPaid);
          return NextResponse.json({
            ok: true,
            student,
            payment: existing,
            idempotent: true,
            outstanding,
          });
        }
      }
    }

    // Find student by phone in registrations
    const allStudents = await kv.get<any[]>("registrations") || [];
    const idx = allStudents.findIndex((r: any) => String(r?.phone || "").trim() === phone);
    if (idx === -1) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const student = allStudents[idx];
    const studentId = student.id || "";

    // Record in the dedicated financial ledger
    await recordPayment(studentId, amountNum, reference || "", "staff");

    // Also update the student registration record for backward compatibility
    if (!student.payments) student.payments = [];
    if (!student.paidAmount) student.paidAmount = 0;

    const paymentRecord = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      amount: amountNum,
      reference: reference || "",
      date: new Date().toISOString(),
    };

    student.payments.push(paymentRecord);
    student.paidAmount = Number(student.paidAmount) + amountNum;
    student.updatedAt = new Date().toISOString();

    await kv.set("registrations", allStudents);

    const name = `${student.firstName || ""} ${student.surname || ""}`.trim();
    const totalFee = Number(student.totalFee ?? student.fee ?? 0);
    const paidAmount = Number(student.paidAmount);
    const outstanding = Math.max(0, totalFee - paidAmount);

    // Log the financial transaction
    await logEvent(
      "payments",
      `Recorded payment of NGN ${amountNum.toLocaleString()} from ${name}${reference ? ` (ref: ${reference})` : ""}`,
      "admin"
    );

    // Send WhatsApp confirmation to the student (if they have a real phone number)
    try {
      const studentPhone = String(student.phone || "");
      if (/^\d{11}$/.test(studentPhone)) {
        await sendWhatsApp({
          to: formatPhone(studentPhone),
          message: paymentReceived(name || "Student", amountNum, totalPaid, paidAmount, outstanding),
        });
      }
    } catch (err) {
      console.error("Payment recorded but WhatsApp confirmation failed:", err);
    }

    // Return response with ledger info
    const totalPaid = await calculateStudentTotalPaid(studentId);
    return NextResponse.json({
      ok: true,
      student,
      payment: paymentRecord,
      idempotent: false,
      totalPaid,
      outstanding,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** GET /api/admin/payments/student/:id — get a student's payment history and balance. */
export async function GET_STUDENT_PAYMENTS(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get("id") || "";

    const totalPaid = await calculateStudentTotalPaid(studentId);
    const allStudents = await kv.get<any[]>("registrations") || [];
    const student = allStudents.find((s: any) => s.id === studentId);

    const payments = await getStudentPayments(studentId);

    const totalFee = student ? Number(student.totalFee ?? student.fee ?? 0) : 0;
    const outstanding = Math.max(0, totalFee - totalPaid);

    return NextResponse.json({
      student,
      payments,
      totalFee,
      totalPaid,
      outstanding,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
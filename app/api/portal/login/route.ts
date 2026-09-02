import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { getCourseConfig, calcTotalEarned, calcPercentage } from "@/lib/scores";
import { calculateGrade } from "@/lib/grading";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { phone } = await request.json();
    const normalized = String(phone || "").trim();

    if (!/^\d{11}$/.test(normalized)) {
      return NextResponse.json({ error: "Phone number must be exactly 11 digits." }, { status: 400 });
    }

    const all = (await kv.get<any[]>("registrations")) || [];
    const student = all.find((s: any) => String(s?.phone || "").trim() === normalized);

    if (!student) {
      return NextResponse.json({ error: "No record found for this phone number." }, { status: 404 });
    }

    const scores = student.scores || {};
    const course = student.course || student.track || "";
    const courseConfig = getCourseConfig(course);

    let average = 0;
    let gradeResult = null;
    if (courseConfig) {
      const totalEarned = calcTotalEarned(course, scores);
      const percentage = calcPercentage(course, totalEarned);
      average = percentage;
      gradeResult = calculateGrade(percentage);
    }

    const payments = Array.isArray(student.payments) ? student.payments : [];
    const totalFee = Number(student.totalFee ?? student.fee ?? 0);
    const paidAmount = Number(student.paidAmount ?? payments.reduce((sum: number, p: any) => sum + (Number(p?.amount) || 0), 0));

    return NextResponse.json({
      student: {
        name: student.name || [student.firstName, student.surname].filter(Boolean).join(" ") || "Student",
        course,
        intake: student.intake || student.regId || "",
        registrationDate: student.registrationDate || student.submittedAt || "",
        scores,
        average,
        grade: gradeResult,
        payments,
        totalFee,
        paidAmount,
        outstanding: Math.max(0, totalFee - paidAmount),
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

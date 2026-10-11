import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkStaffAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import { calcTotalEarned, calcPercentage } from "@/lib/scores";
import { getCourseConfig } from "@/lib/classConfig";
import { calculateGrade } from "@/lib/grading";
import { sendWhatsApp, formatPhone, scoreNotification } from "@/lib/whatsapp";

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
    const { phone, course, scores, typingSpeed, typingAccuracy, position, resultsTotal } = await request.json();
    if (!phone || !course || !scores) {
      return NextResponse.json({ error: "Missing phone, course, or scores" }, { status: 400 });
    }

    const all = (await kv.get<any[]>("registrations")) || [];
    const idx = all.findIndex((r: any) => r.phone === phone);
    if (idx === -1) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    if (!all[idx].scores) all[idx].scores = {};
    all[idx].scores = scores;
    if (all[idx].course !== course) all[idx].course = course;
    if (typingSpeed !== undefined) all[idx].typingSpeed = String(typingSpeed);
    if (typingAccuracy !== undefined) all[idx].typingAccuracy = String(typingAccuracy);
    if (position !== undefined) all[idx].position = position;
    if (resultsTotal !== undefined) all[idx].resultsTotal = resultsTotal;
    all[idx].updatedAt = new Date().toISOString();

    await kv.set("registrations", all);

    const name = `${all[idx].firstName || ""} ${all[idx].surname || ""}`.trim();
    await logEvent("scores", `Updated scores for ${name} (${course})`, "admin");

    // Send WhatsApp notification to the student (if they have a real phone number)
    try {
      const config = await getCourseConfig(course);
      if (config) {
        const totalEarned = calcTotalEarned(config, scores);
        const pct = calcPercentage(config, totalEarned);
        const grade = calculateGrade(pct).grade;
        const studentPhone = String(all[idx].phone || "");
        if (/^\d{11}$/.test(studentPhone)) {
          await sendWhatsApp({
            to: formatPhone(studentPhone),
            message: scoreNotification(name || "Student", course, grade, pct),
          });
        }
      }
    } catch (err) {
      console.error("Scores saved but WhatsApp notification failed:", err);
    }

    return NextResponse.json({ ok: true, student: all[idx] });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

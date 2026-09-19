import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { getConfigFor } from "@/lib/classConfig";
import { calcTotalEarned, calcPercentage } from "@/lib/scores";
import { calculateGrade } from "@/lib/grading";
import { scoresFromSimpleStore } from "@/lib/transcript";
import { verifyToken } from "@/lib/session";

export const dynamic = "force-dynamic";

// ─── helpers ───────────────────────────────────────────────────────────────────

function displayName(s: any): string {
  return [s.firstName, s.surname].filter(Boolean).join(" ") || String(s.name || "Student");
}

/** Resolve the student record by phone and token verification. */
async function resolveStudent(
  phone: string,
  token: string | null
): Promise<{ ok: boolean; student?: any; error?: string; status?: number }> {
  if (!/^\d{11}$/.test(phone)) {
    return { ok: false, error: "Invalid phone number.", status: 400 };
  }

  const all = (await kv.get<any[]>("registrations")) || [];
  const matches = all.filter((r) => String(r?.phone || "").trim() === phone);

  if (matches.length === 0) {
    return { ok: false, error: "No record found for this phone number.", status: 404 };
  }

  // Token carries the id of the record that was originally selected during login.
  // The login route issues a signed session token (phone|recId|iat|sig) —
  // verify it and honour the pinned record id inside.
  let student: any = null;

  const ident = verifyToken(token);
  if (ident && ident.phone === phone) {
    student =
      (ident.recId && matches.find((r) => String(r?.id || "") === ident.recId)) || matches[0];
  } else {
    // No (or invalid) token — fall back to the first match (legacy / direct phone calls).
    student = matches[0];
  }

  if (!student) {
    return { ok: false, error: "Student record not found.", status: 404 };
  }

  return { ok: true, student };
}

/** Pull materials for the student's course + intake from the materials store. */
async function materialForStudent(student: any): Promise<any[]> {
  const course = student.course || student.track || "";
  const intake = student.intake || student.regId || "";
  const store = (await kv.get<any[]>("course_materials")) || [];
  if (!course) return store;

  const courseOnFile = store.filter((m) => {
    const cm = (m?.course || "").trim();
    const ci = (m?.intake || "").trim();
    return cm === course && (!ci || ci === intake);
  });

  return courseOnFile.length > 0 ? courseOnFile : store;
}

// ─── route ─────────────────────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = String(searchParams.get("phone") || "").trim();
    const token = String(searchParams.get("token") || "").trim();

    if (!phone) {
      return NextResponse.json({ error: "Missing phone parameter." }, { status: 400 });
    }

    // 1. Resolve student
    const resolved = await resolveStudent(phone, token);
    if (!resolved.ok) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status });
    }
    const student = resolved.student;

    // 2. Profile summary
    const course = student.course || student.track || "";
    const payments = Array.isArray(student.payments) ? student.payments : [];
    const totalFee = Number(student.totalFee ?? student.fee ?? 0);
    const paidAmount = Number(
      student.paidAmount ?? payments.reduce((sum: number, p: any) => sum + Number(p?.amount || 0), 0)
    );
    const outstanding = Math.max(0, totalFee - paidAmount);

    // 3. Scores
    const config = await getConfigFor(course, student.intake);
    let average = 0;
    let gradeObj = null;
    const official = Number(student.resultsTotal);
    if (Number.isFinite(official) && official > 0) {
      average = official;
      gradeObj = calculateGrade(average);
    } else if (config) {
      const totalEarned = calcTotalEarned(config, student.scores || {});
      average = calcPercentage(config, totalEarned);
      gradeObj = calculateGrade(average);
    }

    const scores = scoresFromSimpleStore(student, (await kv.get<any>("simple-scores")) || {}) ?? student.scores ?? {};

    // 4. Attendance
    const attendanceMap = (await kv.get<Record<string, Record<string, boolean>>>("attendance")) || {};
    const records: { date: string; present: boolean }[] = [];
    for (const [date, dayRecords] of Object.entries(attendanceMap)) {
      if (dayRecords[student.phone] !== undefined) {
        records.push({ date, present: dayRecords[student.phone] });
      }
    }
    records.sort((a, b) => (a.date < b.date ? 1 : -1));
    const present = records.filter((r) => r.present).length;
    const expected = records.length;
    const percent = expected > 0 ? Math.min(100, Math.round((present / expected) * 100)) : 0;

    // 5. Materials
    const materials = await materialForStudent(student);

    return NextResponse.json({
      ok: true,
      student: {
        id: student.id || "",
        serial: student.serial || null,
        name: displayName(student),
        firstName: student.firstName || "",
        surname: student.surname || "",
        course,
        intake: student.intake || student.regId || "",
        registrationDate: student.registrationDate || student.submittedAt || "",
        scores,
        average,
        grade: gradeObj,
        payments,
        totalFee,
        paidAmount,
        outstanding,
      },
      attendance: {
        records,
        present,
        expected,
        percent,
      },
      materials,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

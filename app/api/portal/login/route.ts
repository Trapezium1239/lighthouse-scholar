import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { getConfigFor } from "@/lib/classConfig";
import { calcTotalEarned, calcPercentage } from "@/lib/scores";
import { calculateGrade } from "@/lib/grading";
import { issueToken, verifyToken } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Lower-case, strip punctuation and collapse spacing for name matching. */
function normalizeName(v: string): string {
  return String(v || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** First-name check: exact, or a token inside the student's full name. */
function nameMatches(student: any, wanted: string): boolean {
  const parts = [
    student.firstName,
    student.name,
    [student.firstName, student.surname].filter(Boolean).join(" "),
    [student.surname, student.firstName].filter(Boolean).join(" "),
  ]
    .map(normalizeName)
    .filter(Boolean);

  if (parts.some((p) => p === wanted)) return true;
  return parts.some((p) => p.split(" ").includes(wanted) || p.startsWith(wanted + " "));
}

function displayName(student: any): string {
  return (
    [student.firstName, student.surname].filter(Boolean).join(" ") ||
    String(student.name || "Student")
  );
}

export async function POST(request: Request) {
  try {
    let body: any = {};
    try {
      body = await request.json();
    } catch (err) {
      console.error("Portal login received an unparseable body:", err);
    }
    const { phone, firstName, token } = body;
    const normalized = String(phone || "").trim();

    if (!/^\d{11}$/.test(normalized)) {
      return NextResponse.json({ error: "Phone number must be exactly 11 digits." }, { status: 400 });
    }

    const all = (await kv.get<any[]>("registrations")) || [];
    const matches = all.filter((s: any) => String(s?.phone || "").trim() === normalized);

    if (matches.length === 0) {
      return NextResponse.json(
        { error: "No record found for this phone number. Ask an admin to add it for you." },
        { status: 404 }
      );
    }

    const options = matches
      .map((s: any) => String(s.firstName || s.name || "").trim())
      .filter(Boolean);

    // ── Pick the record ──────────────────────────────────────────────────────
    // No PIN: the phone number is the login. When one phone is on several
    // records (a student who took more than one course, or siblings on one
    // line) we ask for the first name and match it against the candidates.
    let student: any = null;

    const ident = verifyToken(String(token || ""));
    if (ident && ident.phone === normalized) {
      // Re-auth of an existing session — the token already picked the record.
      student =
        (ident.recId && matches.find((s: any) => String(s.id || "") === ident.recId)) || matches[0];
    } else if (matches.length === 1) {
      student = matches[0];
    } else {
      const wanted = normalizeName(String(firstName || ""));
      if (!wanted) {
        return NextResponse.json(
          {
            error: "This phone number is on more than one record. Enter your first name to continue.",
            needsFirstName: true,
            options,
          },
          { status: 409 }
        );
      }
      student = matches.find((s: any) => nameMatches(s, wanted)) || null;
      if (!student) {
        return NextResponse.json(
          {
            error: `No record on this phone number matches "${String(firstName || "").trim()}". Check the spelling and try again.`,
            needsFirstName: true,
            options,
          },
          { status: 404 }
        );
      }
    }

    // ── Result summary ───────────────────────────────────────────────────────
    const scores = student.scores || {};
    const course = student.course || student.track || "";
    const courseConfig = await getConfigFor(course, student.intake);

    let average = 0;
    let gradeResult = null;
    const official = Number(student.resultsTotal);
    if (Number.isFinite(official) && official > 0) {
      average = official;
      gradeResult = calculateGrade(average);
    } else if (courseConfig) {
      const totalEarned = calcTotalEarned(courseConfig, scores);
      average = calcPercentage(courseConfig, totalEarned);
      gradeResult = calculateGrade(average);
    }

    const payments = Array.isArray(student.payments) ? student.payments : [];
    const totalFee = Number(student.totalFee ?? student.fee ?? 0);
    const paidAmount = Number(
      student.paidAmount ?? payments.reduce((sum: number, p: any) => sum + (Number(p?.amount) || 0), 0)
    );

    return NextResponse.json({
      token: issueToken(normalized, student.id),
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
        grade: gradeResult,
        payments,
        totalFee,
        paidAmount,
        outstanding: Math.max(0, totalFee - paidAmount),
      },
      otherRecords: matches.length - 1,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

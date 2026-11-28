import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { getConfigFor } from "@/lib/classConfig";
import { calcTotalEarned, calcPercentage } from "@/lib/scores";
import { calculateGrade } from "@/lib/grading";
import { issueToken, verifyToken } from "@/lib/session";
import { phone11Schema, validateBody } from "@/lib/validation";

export const dynamic = "force-dynamic";

const RATE_WINDOW_SEC = 60;
const MAX_LOGIN_ATTEMPTS = 5;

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
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip")?.trim() ||
      "unknown";

    // Rate limiting for portal login
    try {
      const { kv } = await import("@/lib/kv");
      const key = `rl:portal:login:${ip}`;
      const count = await kv.incr(key);
      if (count === 1) await kv.expire(key, RATE_WINDOW_SEC);
      if (count > MAX_LOGIN_ATTEMPTS) {
        return NextResponse.json(
          { error: "Too many login attempts. Please wait before trying again." },
          { status: 429 }
        );
      }
    } catch {
      // Redis unavailable — continue without rate limiting
    }

    let body: any = {};
    try {
      body = await request.json();
    } catch (err) {
      console.error("Portal login received an unparseable body:", err);
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 }
      );
    }

    // Validate body using shared schema (phone + optional PIN)
    const validationResult = validateBody(phone11Schema, body.phone);
    if (!validationResult.ok) {
      return NextResponse.json({ error: validationResult.error }, { status: 400 });
    }

    const phone = String(body.phone || "").trim();
    const firstName = String(body.firstName || "").trim();
    const pin = String(body.pin || "").trim();

    if (!/^\d{11}$/.test(phone)) {
      return NextResponse.json(
        { error: "Phone number must be exactly 11 digits." },
        { status: 400 }
      );
    }

    const all = (await kv.get<any[]>("registrations")) || [];
    const matches = all.filter((s: any) => String(s?.phone || "").trim() === phone);

    if (matches.length === 0) {
      return NextResponse.json(
        {
          error: "No record found for this phone number. Ask an admin to add it for you.",
        },
        { status: 404 }
      );
    }

    const options = matches
      .map((s: any) => String(s.firstName || s.name || "").trim())
      .filter(Boolean);

    // ── Pick the record ──────────────────────────────────────────────────────
    // Authentication flow:
    // 1. If a valid session token is provided, re-auth the existing session.
    // 2. If PIN is provided, verify it against the stored PIN hash.
    // 3. Otherwise, fall back to first-name matching (legacy flow).
    let student: any = null;

    const ident = verifyToken(String(body.token || ""));
    if (ident && ident.phone === phone) {
      // Re-auth of an existing session — the token already picked the record.
      student =
        (ident.recId && matches.find((s: any) => String(s.id || "") === ident.recId)) || matches[0];
    } else if (pin) {
      // PIN-based authentication
      // Each student record may have a pinHash field set by admin.
      // Verify the PIN against the first matching record.
      for (const s of matches) {
        const storedPinHash = s.pinHash;
        if (storedPinHash) {
          // Simple PIN verification - compare hash
          const { createHmac, timingSafeEqual } = await import("crypto");
          const expectedHash = createHmac("sha256", process.env.PORTAL_SESSION_SECRET || "").update(pin).digest("base64");
          if (timingSafeEqual(Buffer.from(storedPinHash), Buffer.from(expectedHash))) {
            student = s;
            break;
          }
        } else if (s.pin === pin) {
          // Plain PIN comparison (for records migrated without hashing)
          student = s;
          break;
        }
      }
    } else if (matches.length === 1) {
      student = matches[0];
    } else {
      const wanted = normalizeName(firstName);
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
            error: `No record on this phone number matches "${firstName}". Check the spelling and try again.`,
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
      token: issueToken(phone, student.id),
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
    // Generic client error; full details logged server-side
    console.error("Portal login unexpected error:", e);
    return NextResponse.json({ error: "Failed to process login" }, { status: 500 });
  }
}
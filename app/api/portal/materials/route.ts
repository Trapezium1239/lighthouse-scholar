import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { verifyToken } from "@/lib/session";

export const dynamic = "force-dynamic";

// ─── helpers ───────────────────────────────────────────────────────────────────

function displayName(s: any): string {
  return [s.firstName, s.surname].filter(Boolean).join(" ") || String(s.name || "Student");
}

/** Resolve the student record by phone and optional token. */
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

  // The login route issues a signed session token (phone|recId|iat|sig) —
  // verify it and honour the pinned record id inside.
  let student: any = null;

  const ident = verifyToken(token);
  if (ident && ident.phone === phone) {
    student =
      (ident.recId && matches.find((r) => String(r?.id || "") === ident.recId)) || matches[0];
  } else {
    student = matches[0];
  }

  if (!student) {
    return { ok: false, error: "Student record not found.", status: 404 };
  }

  return { ok: true, student };
}

/** Pull materials for the student's course + intake. */
function materialForStudent(student: any, store: any[]): any[] {
  const course = student.course || student.track || "";
  const intake = student.intake || student.regId || "";
  if (!course) return store;

  const courseOnFile = store.filter((m) => {
    const cm = (m?.course || "").trim();
    const ci = (m?.intake || "").trim();
    return cm === course && (!ci || ci === intake);
  });

  return courseOnFile.length > 0 ? courseOnFile : store;
}

// ─── route ─────────────────────────────────────────────────────────────────────

/**
 * GET /api/portal/materials?phone=...&token=...
 *
 * Returns the list of course materials available to the logged-in student.
 * Materials are filtered by the student's `course` and `intake` fields;
 * when no materials are tagged for that exact course+intake the full store
 * is returned so nothing is silently hidden.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = String(searchParams.get("phone") || "").trim();
    const token = String(searchParams.get("token") || "").trim();

    if (!phone) {
      return NextResponse.json({ error: "Missing phone parameter." }, { status: 400 });
    }

    const resolved = await resolveStudent(phone, token);
    if (!resolved.ok) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status });
    }
    const student = resolved.student;

    const store = (await kv.get<any[]>("course_materials")) || [];
    const materials = materialForStudent(student, store);

    return NextResponse.json({
      ok: true,
      student: {
        id: student.id || "",
        name: displayName(student),
        course: student.course || student.track || "",
        intake: student.intake || student.regId || "",
      },
      materials,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

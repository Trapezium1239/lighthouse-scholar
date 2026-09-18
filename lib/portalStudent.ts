import { kv } from "./kv";
import { authedIdentity } from "./session";

/**
 * Portal requests are keyed by phone (the student's login). One phone can map
 * to several registration records — the same person coming back for another
 * course, or siblings sharing a family line — so the signed session token also
 * carries the record id the student picked at login. This helper applies that
 * rule everywhere the portal reads a student.
 */
export interface PortalStudentResult {
  ok: boolean;
  status: number;
  error?: string;
  student?: any;
  index?: number;
  all?: any[];
}

export async function resolvePortalStudent(
  request: Request,
  phoneParam: string
): Promise<PortalStudentResult> {
  const phone = String(phoneParam || "").trim();
  if (!/^\d{11}$/.test(phone)) {
    return { ok: false, status: 401, error: "Not authorized. Please sign in again." };
  }

  const ident = authedIdentity(request, phone);
  if (!ident) {
    return { ok: false, status: 401, error: "Not authorized. Please sign in again." };
  }

  const all = (await kv.get<any[]>("registrations")) || [];
  const matches = all
    .map((student, index) => ({ student, index }))
    .filter(({ student }) => String(student?.phone || "").trim() === phone);

  if (matches.length === 0) {
    return { ok: false, status: 404, error: "Student not found.", all };
  }

  // Prefer the exact record the session was pinned to.
  if (ident.recId) {
    const exact = matches.find(({ student }) => String(student?.id || "") === ident.recId);
    if (exact) return { ok: true, status: 200, student: exact.student, index: exact.index, all };
  }

  return { ok: true, status: 200, student: matches[0].student, index: matches[0].index, all };
}
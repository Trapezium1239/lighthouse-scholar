import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, checkStaffAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import type { AssignmentSubmission } from "@/lib/assignments";

export const dynamic = "force-dynamic";

/** GET — all submissions, newest first. Optional ?assignmentId= filter. */
export async function GET(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const assignmentId = request.nextUrl.searchParams.get("assignmentId") || "";
    let subs = (await kv.get<AssignmentSubmission[]>("assignment_submissions")) || [];
    if (assignmentId) subs = subs.filter((s) => s.assignmentId === assignmentId);
    const sorted = [...subs].sort((a, b) =>
      String(b.submittedAt || "").localeCompare(String(a.submittedAt || ""))
    );
    return NextResponse.json({ submissions: sorted });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** POST — grade a submission: { assignmentId, recId, score, feedback }. */
export async function POST(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const body = await request.json();
    const assignmentId = String(body.assignmentId || "").trim();
    const recId = String(body.recId || "").trim();
    if (!assignmentId || !recId) {
      return NextResponse.json({ error: "Missing assignmentId or recId" }, { status: 400 });
    }

    const assignments = (await kv.get<any[]>("assignments")) || [];
    const assignment = assignments.find((a) => a.id === assignmentId);
    if (!assignment) {
      return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
    }

    const maxScore = Number(assignment.maxScore) > 0 ? Number(assignment.maxScore) : 100;
    const scoreRaw = Number(body.score);
    if (!Number.isFinite(scoreRaw) || scoreRaw < 0) {
      return NextResponse.json({ error: "Score must be a number (0 or more)." }, { status: 400 });
    }
    const score = Math.min(scoreRaw, maxScore);
    const feedback = String(body.feedback || "").trim();

    const subs = (await kv.get<AssignmentSubmission[]>("assignment_submissions")) || [];
    const idx = subs.findIndex((s) => s.assignmentId === assignmentId && s.recId === recId);
    if (idx === -1) {
      return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    }

    subs[idx] = { ...subs[idx], score, feedback, gradedAt: new Date().toISOString() };
    await kv.set("assignment_submissions", subs);
    await logEvent(
      "assignments",
      `Graded "${assignment.title}" for ${subs[idx].name}: ${score}/${maxScore}`,
      "staff"
    );
    return NextResponse.json({ ok: true, submission: subs[idx] });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
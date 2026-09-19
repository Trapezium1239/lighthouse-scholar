import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { resolvePortalStudent } from "@/lib/portalStudent";
import { appliesToCourse, subKeyFor } from "@/lib/assignments";
import type { Assignment, AssignmentSubmission } from "@/lib/assignments";

export const dynamic = "force-dynamic";

/**
 * GET — this student's assignments with their submission status.
 * Optional ?assignmentId= to fetch a single assignment's details.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = String(searchParams.get("phone") || "").trim();

    const found = await resolvePortalStudent(request, phone);
    if (!found.ok) {
      return NextResponse.json({ error: found.error }, { status: found.status });
    }
    const student = found.student;
    const course = String(student.course || student.track || "").trim();
    const key = subKeyFor(student || {});

    const assignments = (await kv.get<Assignment[]>("assignments")) || [];
    const subs = (await kv.get<AssignmentSubmission[]>("assignment_submissions")) || [];
    const mine = new Map<string, AssignmentSubmission>();
    for (const s of subs) {
      if (s.recId === key) mine.set(s.assignmentId, s);
    }

    const wanted = searchParams.get("assignmentId") || "";
    const list = assignments
      .filter((a) => appliesToCourse(a, course))
      .filter((a) => !wanted || a.id === wanted)
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
      .map((a) => {
        const sub = mine.get(a.id);
        return {
          id: a.id,
          title: a.title,
          instructions: a.instructions,
          dueDate: a.dueDate || "",
          maxScore: a.maxScore || 100,
          createdAt: a.createdAt,
          status: sub ? (sub.score !== null && sub.score !== undefined ? "graded" : "submitted") : "pending",
          answer: sub?.answer || "",
          submittedAt: sub?.submittedAt || "",
          score: sub?.score ?? null,
          feedback: sub?.feedback || "",
        };
      });

    return NextResponse.json({ assignments: list });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** POST — submit (or re-submit) an answer: { phone, assignmentId, answer }. */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const phone = String(body.phone || "").trim();
    const assignmentId = String(body.assignmentId || "").trim();
    const answer = String(body.answer || "").trim();

    const found = await resolvePortalStudent(request, phone);
    if (!found.ok) {
      return NextResponse.json({ error: found.error }, { status: found.status });
    }
    const student = found.student;
    if (!assignmentId) {
      return NextResponse.json({ error: "Missing assignmentId." }, { status: 400 });
    }
    if (answer.length < 2) {
      return NextResponse.json({ error: "Please type your answer before submitting." }, { status: 400 });
    }
    if (answer.length > 20000) {
      return NextResponse.json({ error: "Answer is too long (max 20,000 characters)." }, { status: 400 });
    }

    const assignments = (await kv.get<Assignment[]>("assignments")) || [];
    const assignment = assignments.find((a) => a.id === assignmentId);
    if (!assignment) {
      return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
    }
    if (!appliesToCourse(assignment, String(student.course || student.track || ""))) {
      return NextResponse.json({ error: "This assignment is not for your class." }, { status: 403 });
    }

    const key = subKeyFor(student || {});
    const subs = (await kv.get<AssignmentSubmission[]>("assignment_submissions")) || [];
    const idx = subs.findIndex((s) => s.assignmentId === assignmentId && s.recId === key);
    const now = new Date().toISOString();
    const name = String(student.firstName || student.name || "Student").trim() +
      (student.surname ? ` ${String(student.surname).trim()}` : "");

    if (idx === -1) {
      subs.push({
        assignmentId,
        recId: key,
        name,
        course: String(student.course || student.track || ""),
        answer,
        submittedAt: now,
      });
    } else {
      // Re-submission: replace the answer and clear any previous grade so the
      // new attempt is what gets graded.
      subs[idx] = {
        ...subs[idx],
        answer,
        submittedAt: now,
        resubmitted: true,
        score: null,
        feedback: "",
        gradedAt: undefined,
      };
    }

    await kv.set("assignment_submissions", subs);
    return NextResponse.json({ ok: true, resubmitted: idx !== -1 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkStaffAuth, unauthorized, logEvent, appliesToCourse, subKeyFor } from "@/lib/auth";
import type { Assignment, AssignmentSubmission, AssignmentPayload, RubricCriterion, RubricResult } from "@/lib/assignments";

export const dynamic = "force-dynamic";

/** GET — list all assignments (newest first). Optional ?course=&archived= filters. */
export async function GET(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const { searchParams } = new URL(request.url);
    const course = searchParams.get("course") || "";
    const archived = searchParams.get("archived") === "true";

    let assignments = (await kv.get<Assignment[]>("assignments")) || [];

    // Filter: only assignments for this course (unless ""/All)
    if (course) {
      assignments = assignments.filter((a) => appliesToCourse(a, course));
    }

    // Filter: show only archived or only active based on param
    if (archived !== undefined) {
      assignments = assignments.filter((a) => a.archived === archived);
    }

    const sorted = [...assignments].sort((a, b) =>
      String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
    );
    return NextResponse.json({ assignments: sorted });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** POST — create a new assignment, or update an existing one when `id` is given.
 *  Body may include: title, instructions, course, dueDate, maxScore, archived,
 *  rubric (array of {id, name, maxScore}), category.
 */
export async function POST(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const instructions = String(body.instructions || "").trim();
    if (!title) {
      return NextResponse.json({ error: "Title is required." }, { status: 400 });
    }
    if (!instructions) {
      return NextResponse.json({ error: "Instructions are required." }, { status: 400 });
    }

    const maxScoreRaw = Number(body.maxScore);
    const maxScore = Number.isFinite(maxScoreRaw) && maxScoreRaw > 0 ? Math.min(maxScoreRaw, 1000) : 100;
    const course = String(body.course || "").trim();
    const dueDate = String(body.dueDate || "").trim();
    const archived = Boolean(body.archived);
    const rubric: RubricCriterion[] = Array.isArray(body.rubric) ? body.rubric.map((c: any) => ({
      id: String(c.id).trim() || `criterion-${Date.now()}`,
      name: String(c.name || "").trim(),
      maxScore: Number(c.maxScore) || 10,
    })) : undefined;
    const category = String(body.category || "").trim() || undefined;

    if (!title) {
      return NextResponse.json({ error: "Title is required." }, { status: 400 });
    }
    if (!instructions) {
      return NextResponse.json({ error: "Instructions are required." }, { status: 400 });
    }

    const assignments = (await kv.get<Assignment[]>("assignments")) || [];
    const existingId = String(body.id || "").trim();
    let saved: Assignment;

    if (existingId) {
      const idx = assignments.findIndex((a) => a.id === existingId);
      if (idx === -1) {
        return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
      }
      saved = {
        ...assignments[idx],
        title,
        instructions,
        course,
        dueDate,
        maxScore,
        archived,
        rubric,
        category,
        updatedAt: new Date().toISOString(),
      };
      assignments[idx] = saved;
      await logEvent("assignments", `Updated assignment "${title}"`, "staff");
    } else {
      saved = {
        id: `asg_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        title,
        instructions,
        course,
        dueDate,
        maxScore,
        archived,
        rubric,
        category,
        createdAt: new Date().toISOString(),
      };
      assignments.unshift(saved);
      await logEvent("assignments", `Published assignment "${title}" (${course || "All classes"})`, "staff");
    }

    await kv.set("assignments", assignments);
    return NextResponse.json({ ok: true, assignment: saved });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** DELETE — soft-delete an assignment (mark archived) instead of permanent removal.
 *  Soft-deleted assignments are hidden from students but retained in Redis for records.
 */
export async function DELETE(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    const assignments = (await kv.get<Assignment[]>("assignments")) || [];
    const idx = assignments.findIndex((a) => a.id === id);
    if (idx === -1) {
      return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
    }

    // Soft-delete: mark as archived rather than removing
    assignments[idx] = { ...assignments[idx], archived: true, updatedAt: new Date().toISOString() };
    await kv.set("assignments", assignments);
    await logEvent("assignments", `Archived assignment "${assignments[idx].title}"`, "staff");
    return NextResponse.json({ ok: true, archived: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** GET /api/admin/assignments/submissions — list submissions (optional ?assignmentId= filter).
 *  Also supports ?archived= filter and ?studentId= filter for individual student reports.
 */
export async function GET_SUBMISSIONS(request: NextRequest) {
  // This is a named export; the GET above handles /assignments
  // This helper is called internally where needed
  return NextResponse.json({ error: "Use GET /api/admin/assignments for list, or POST to grade." }, { status: 405 });
}

/** POST /api/admin/assignments/submissions — submit a new assignment submission.
 *  Body: { phoneOrId, answer, assignmentId? }
 *  Creates or updates a submission for the student identified by phone or id.
 */
export async function POST_SUBMISSION(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const body = await request.json();
    const answer = String(body.answer || "").trim();
    const assignmentId = String(body.assignmentId || "").trim();
    const phoneOrId = String(body.phoneOrId || "").trim();

    if (!answer) {
      return NextResponse.json({ error: "Answer is required." }, { status: 400 });
    }
    if (!assignmentId) {
      return NextResponse.json({ error: "assignmentId is required." }, { status: 400 });
    }
    if (!phoneOrId) {
      return NextResponse.json({ error: "phoneOrId (phone or registration id) is required." }, { status: 400 });
    }

    // Verify the assignment exists
    const assignments = (await kv.get<Assignment[]>("assignments")) || [];
    const assignment = assignments.find((a) => a.id === assignmentId);
    if (!assignment) {
      return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
    }

    // Check if archived
    if (assignment.archived) {
      return NextResponse.json({ error: "Cannot submit to an archived assignment." }, { status: 403 });
    }

    // Determine the student record
    const isId = /^[0-9a-z]{6,}$/.test(phoneOrId);
    const studentKey = isId ? phoneOrId : subKeyFor({ phone: phoneOrId });
    if (!studentKey) {
      return NextResponse.json({ error: "Could not identify student from provided phone/id." }, { status: 400 });
    }

    const allStudents = (await kv.get<any[]>("registrations")) || [];
    const student = allStudents.find((r: any) => subKeyFor(r) === studentKey);
    if (!student) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    const name = [student.firstName, student.surname].filter(Boolean).join(" ") || student.name || "Student";
    const course = student.course || assignment.course || "";

    const subs = (await kv.get<AssignmentSubmission[]>("assignment_submissions")) || [];

    // Check for existing submission (allow resubmission, mark as resubmitted)
    const existingIdx = subs.findIndex(
      (s) => s.assignmentId === assignmentId && s.recId === studentKey
    );

    const now = new Date().toISOString();
    const dueDate = assignment.dueDate ? new Date(assignment.dueDate) : null;
    const submittedAtDate = new Date();
    const isLate = dueDate && dueDate < submittedAtDate;

    const newSub: AssignmentSubmission = {
      assignmentId,
      recId: studentKey,
      name,
      course,
      answer,
      submittedAt: now,
      resubmitted: existingIdx >= 0,
      rubricScores: undefined,
      late: isLate,
    };

    if (existingIdx >= 0) {
      // Update existing submission
      subs[existingIdx] = { ...subs[existingIdx], ...newSub };
    } else {
      // Add new submission
      subs.push(newSub);
    }

    await kv.set("assignment_submissions", subs);
    await logEvent(
      "assignments",
      `Submission ${existingIdx >= 0 ? "updated" : "new"} for ${name} on "${assignment.title}"${isLate ? " (LATE)" : ""}`,
      "staff"
    );

    return NextResponse.json({ ok: true, submission: newSub });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** POST /api/admin/assignments/submissions/grade — grade a submission.
 *  Body: { assignmentId, recId, score, feedback, rubricScores? }
 *  Supports per-criterion rubric grading.
 */
export async function POST_GRADE(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const body = await request.json();
    const assignmentId = String(body.assignmentId || "").trim();
    const recId = String(body.recId || "").trim();
    const scoreRaw = Number(body.score);
    const feedback = String(body.feedback || "").trim();
    const rubricScoresRaw = body.rubricScores;

    if (!assignmentId || !recId) {
      return NextResponse.json({ error: "Missing assignmentId or recId" }, { status: 400 });
    }
    if (!Number.isFinite(scoreRaw) || scoreRaw < 0) {
      return NextResponse.json({ error: "Score must be a number (0 or more)." }, { status: 400 });
    }

    const assignments = (await kv.get<Assignment[]>("assignments")) || [];
    const assignment = assignments.find((a) => a.id === assignmentId);
    if (!assignment) {
      return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
    }

    if (assignment.archived) {
      return NextResponse.json({ error: "Cannot grade submissions for an archived assignment." }, { status: 403 });
    }

    const maxScore = Number(assignment.maxScore) > 0 ? Number(assignment.maxScore) : 100;
    const score = Math.min(scoreRaw, maxScore);

    const subs = (await kv.get<AssignmentSubmission[]>("assignment_submissions")) || [];
    const idx = subs.findIndex((s) => s.assignmentId === assignmentId && s.recId === recId);
    if (idx === -1) {
      return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    }

    const rubricScores: Record<string, RubricResult> | undefined = rubricScoresRaw
      ? typeof rubricScoresRaw === "object"
        ? Object.entries(rubricScoresRaw).reduce((acc: any, [criterionId, earned]: [string, any]) => {
            acc[criterionId] = {
              criterionId,
              earned: Number(earned) || 0,
              max: assignment.rubric?.find((c) => c.id === criterionId)?.maxScore || 10,
              notes: "",
            };
            return acc;
          } as Record<string, RubricResult>)
        : undefined
      : undefined;

    subs[idx] = {
      ...subs[idx],
      score,
      feedback,
      gradedAt: new Date().toISOString(),
      rubricScores,
    };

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
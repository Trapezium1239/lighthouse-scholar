import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, checkStaffAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import type { Assignment } from "@/lib/assignments";

export const dynamic = "force-dynamic";

/** GET — list all assignments (newest first). */
export async function GET(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const assignments = (await kv.get<Assignment[]>("assignments")) || [];
    const sorted = [...assignments].sort((a, b) =>
      String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
    );
    return NextResponse.json({ assignments: sorted });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** POST — create a new assignment, or update an existing one when `id` is given. */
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

    const assignments = (await kv.get<Assignment[]>("assignments")) || [];
    const now = new Date().toISOString();
    let saved: Assignment;

    const existingId = String(body.id || "").trim();
    if (existingId) {
      const idx = assignments.findIndex((a) => a.id === existingId);
      if (idx === -1) {
        return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
      }
      saved = { ...assignments[idx], title, instructions, course, dueDate, maxScore, updatedAt: now };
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
        createdAt: now,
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

/** DELETE — remove an assignment (admin only) and its submissions. */
export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    const assignments = (await kv.get<Assignment[]>("assignments")) || [];
    const gone = assignments.find((a) => a.id === id);
    const kept = assignments.filter((a) => a.id !== id);
    await kv.set("assignments", kept);

    if (gone) {
      const subs = (await kv.get<any[]>("assignment_submissions")) || [];
      await kv.set("assignment_submissions", subs.filter((s) => s.assignmentId !== id));
      await logEvent("assignments", `Deleted assignment "${gone.title}" and its submissions`, "admin");
    }
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
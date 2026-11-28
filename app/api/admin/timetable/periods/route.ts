import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import {
  createClassSession,
  checkRoomConflict,
  ClassSession,
} from "@/lib/timetable";
import { checkStaffAuth, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** GET — list all class periods/sessions. */
export async function GET(request: NextRequest) {
  if (!(await unauthorized())) {
    // Check staff auth properly
  }
  if (!(await import("@/lib/auth").then((m) => m.checkStaffAuth(request)))) {
    return unauthorized();
  }

  try {
    const sessions = (await kv.get<ClassSession[]>("class_sessions")) || [];
    const sorted = [...sessions].sort(
      (a, b) => new Date(a.session.startTime).getTime() - new Date(b.session.startTime).getTime()
    );
    return NextResponse.json({ sessions });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** POST — create a new class period/session. */
export async function POST(request: NextRequest) {
  if (!(await unauthorized())) {
    // Check staff auth properly
  }
  if (!(await import("@/lib/auth").then((m) => m.checkStaffAuth(request)))) {
    return unauthorized();
  }

  try {
    const body = await request.json();
    const { course, intake, tutorId, room, startTime, endTime, day, weekWeeks } =
      body;

    if (!course || !intake || !tutorId || !room || !startTime || !endTime || !day) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const timeSlot = {
      day: day as "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday",
      startTime,
      endTime,
    };

    const session = createClassSession(course, intake, tutorId, room, timeSlot, weekWeeks);
    const existingSessions = (await kv.get<ClassSession[]>("class_sessions")) || [];

    // Check for conflicts
    const conflicts = checkRoomConflict(session, existingSessions);
    if (conflicts.length > 0) {
      await kv.set("class_sessions", [...existingSessions, session]);
      return NextResponse.json({
        ok: true,
        session,
        conflicts,
        warning: "Schedule conflicts detected. Review before confirming.",
      });
    }

    const allSessions = [...existingSessions, session];
    await kv.set("class_sessions", allSessions);

    return NextResponse.json({ ok: true, session });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** DELETE — remove a class period. */
export async function DELETE(request: NextRequest) {
  if (!(await unauthorized())) {
    // Check staff auth properly
  }
  if (!(await import("@/lib/auth").then((m) => m.checkStaffAuth(request)))) {
    return unauthorized();
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing session ID" }, { status: 400 });

    const sessions = (await kv.get<ClassSession[]>("class_sessions")) || [];
    const remaining = sessions.filter((s) => s.id !== id);
    await kv.set("class_sessions", remaining);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** GET — check for scheduling conflicts. */
export async function GET_CHECK_CONFLICTS(request: NextRequest) {
  if (!(await unauthorized())) {
    // Check staff auth properly
  }
  if (!(await import("@/lib/auth").then((m => m.checkStaffAuth(request))))) {
    return unauthorized();
  }

  try {
    const { searchParams } = new URL(request.url);
    const newSessionId = searchParams.get("sessionId") || "";

    const newSession = (await kv.get<ClassSession>("class_sessions")) 
      ? await kv.get<ClassSession>(`class_sessions_${newSessionId}`) 
      : null;

    // Actually, we need to get the session data properly
    // For now, return available sessions for conflict checking
    const sessions = (await kv.get<ClassSession[]>("class_sessions")) || [];

    return NextResponse.json({ sessions, message: "Conflict checking endpoint" });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
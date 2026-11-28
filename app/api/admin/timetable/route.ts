import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import {
  createClassSession,
  createAcademicEvent,
  checkRoomConflict,
  checkExamConflict,
  ClassSession,
  ScheduledExam,
  AcademicEvent,
} from "@/lib/timetable";
import { checkStaffAuth, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** GET — list all class sessions. */
export async function GET(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const sessions = (await kv.get<ClassSession[]>("class_sessions")) || [];
    const sorted = [...sessions].sort(
      (a, b) =>
        new Date(a.session.startTime).getTime() - new Date(b.session.startTime).getTime()
    );
    return NextResponse.json({ sessions });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** POST — create a new class session. */
export async function POST(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const body = await request.json();
    const { course, intake, tutorId, room, startTime, endTime, day, weekWeeks } =
      body;

    if (!course || !intake || !tutorId || !room || !startTime || !endTime || !day) {
      return NextResponse.json(
        { error: "Missing required fields: course, intake, tutorId, room, startTime, endTime, day" },
        { status: 400 }
      );
    }

    const timeSlot: TimeSlot = {
      day: day as DayOfWeek,
      startTime,
      endTime,
    };

    const session = createClassSession(course, intake, tutorId, room, timeSlot, weekWeeks);
    const existingSessions = (await kv.get<ClassSession[]>("class_sessions")) || [];

    // Check for conflicts
    const conflicts = checkRoomConflict(session, existingSessions);
    if (conflicts.length > 0) {
      // Return conflicts but still allow creation (admin can decide)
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

/** DELETE — remove a class session. */
export async function DELETE(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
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

/** GET — list all scheduled examinations. */
export async function GET_EXAMS(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const exams = (await kv.get<ScheduledExam[]>("scheduled_exams")) || [];
    const sorted = [...exams].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );
    return NextResponse.json({ exams });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** POST — schedule a new examination. */
export async function POST_EXAM(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const body = await request.json();
    const {
      examId,
      title,
      course,
      intake,
      room,
      startTime,
      endTime,
      durationMinutes,
      invigilators,
      students,
    } = body;

    if (
      !examId ||
      !title ||
      !course ||
      !intake ||
      !room ||
      !startTime ||
      !endTime ||
      !durationMinutes
    ) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const timeSlot: TimeSlot = {
      day: new Date(startTime).toLocaleString("en-US", { weekday: "long" }).toLowerCase() as DayOfWeek,
      startTime,
      endTime,
    };

    const exam: ScheduledExam = {
      id: examId,
      examId,
      title,
      course,
      intake,
      room,
      timeSlot,
      durationMinutes,
      invigilators: invigilators || [],
      students: students || [],
      startTime,
      endTime,
    };

    const existingExams = (await kv.get<ScheduledExam[]>("scheduled_exams")) || [];

    // Check for conflicts
    const conflicts = checkExamConflict(exam, existingExams);
    if (conflicts.length > 0) {
      return NextResponse.json({
        ok: true,
        exam,
        conflicts,
        warning: "Exam conflicts detected. Review before confirming.",
      });
    }

    const allExams = [...existingExams, exam];
    await kv.set("scheduled_exams", allExams);

    return NextResponse.json({ ok: true, exam });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** GET — list all academic events. */
export async function GET_EVENTS(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const events = (await kv.get<AcademicEvent[]>("academic_events")) || [];
    const sorted = [...events].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    return NextResponse.json({ events });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** POST — create a new academic event. */
export async function POST_EVENT(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const body = await request.json();
    const {
      title,
      type,
      date,
      startTime,
      endTime,
      allDay,
      affectedGroups,
      tutorIds,
      courseIds,
    } = body;

    if (!title || !type || !date) {
      return NextResponse.json(
        { error: "Missing required fields: title, type, date" },
        { status: 400 }
      );
    }

    const event = createAcademicEvent(
      title,
      type as AcademicEventType,
      date,
      startTime || undefined,
      endTime || undefined,
      allDay !== false,
      affectedGroups || "all",
      tutorIds || [],
      courseIds || []
    );

    const existingEvents = (await kv.get<AcademicEvent[]>("academic_events")) || [];
    const allEvents = [...existingEvents, event];
    await kv.set("academic_events", allEvents);

    return NextResponse.json({ ok: true, event });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** DELETE — remove an academic event. */
export async function DELETE_EVENT(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing event ID" }, { status: 400 });

    const events = (await kv.get<AcademicEvent[]>("academic_events")) || [];
    const remaining = events.filter((e) => e.id !== id);
    await kv.set("academic_events", remaining);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
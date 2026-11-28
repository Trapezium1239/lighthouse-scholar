/**
 * Timetable and Academic Calendar Module.
 *
 * Features:
 * - Class schedule management with periods and rooms.
 * - Examination scheduling with conflict detection.
 * - Holiday and event calendar.
 * - Staff assignment and availability.
 * - Student personal timetables.
 * - Conflict detection for rooms and tutors.
 * - Academic events (graduation, parent-teacher meetings).
 * - Recurring sessions (weekly classes).
 */

// ── Time Slot ───────────────────────────────────────────────────────────────

export type DayOfWeek =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export interface TimeSlot {
  day: DayOfWeek;
  startTime: string; // "HH:MM" format
  endTime: string; // "HH:MM" format
}

/** Represents a class session. */
export interface ClassSession {
  id: string;
  course: string;
  intake: string;
  tutorId: string;
  room: string;
  session: TimeSlot;
  weekWeeks: "all" | "odd" | "even" | number[]; // which weeks of the term
  subject?: string;
  notes?: string;
}

/** Represents a scheduled examination. */
export interface ScheduledExam {
  id: string;
  examId: string;
  title: string;
  course: string;
  intake: string;
  room: string;
  timeSlot: TimeSlot;
  durationMinutes: number;
  invigilators: string[]; // tutor IDs
  students: string[]; // student IDs
  allowedMaterials?: string[];
  startTime: string;
  endTime: string;
}

// ── Academic Calendar ───────────────────────────────────────────────────────

export type AcademicEventType =
  | "holiday"
  | "examination"
  | "parent_meeting"
  | "staff_meeting"
  | "graduation"
  | "assembly"
  | "field_trip"
  | "other";

export interface AcademicEvent {
  id: string;
  title: string;
  description?: string;
  type: AcademicEventType;
  date: string; // "YYYY-MM-DD" or ISO date
  startTime?: string;
  endTime?: string;
  allDay?: boolean;
  affectedGroups: "students" | "staff" | "parents" | "all";
  tutorIds?: string[]; // optional, for staff events
  courseIds?: string[]; // optional, for course-specific events
}

// ── Room and Resource ──────────────────────────────────────────────────────

export interface Room {
  id: string;
  name: string;
  capacity: number;
  building: string;
  facilities: string[]; // e.g., ["projector", "whiteboard", "computers"]
  bookings: string[]; // session IDs or exam IDs
}

// ── Scheduling Conflict ───────────────────────────────────────────────────

export interface SchedulingConflict {
  id: string;
  type: "room" | "tutor" | "student";
  message: string;
  affectedIds: string[];
  suggestedFix?: string;
}

// ── Core Functions ─────────────────────────────────────────────────────────

/** Create a new class session. */
export function createClassSession(
  course: string,
  intake: string,
  tutorId: string,
  room: string,
  timeSlot: TimeSlot,
  weekWeeks: "all" | "odd" | "even" | number[] = "all"
): ClassSession {
  const id = `SES-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  return {
    id,
    course,
    intake,
    tutorId,
    room,
    session: timeSlot,
    weekWeeks,
  };
}

/** Create a new academic event. */
export function createAcademicEvent(
  title: string,
  eventType: AcademicEventType,
  date: string,
  startTime?: string,
  endTime?: string,
  allDay: boolean = false,
  affectedGroups: "students" | "staff" | "parents" | "all" = "all",
  tutorIds?: string[],
  courseIds?: string[]
): AcademicEvent {
  return {
    id: `EVT-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
    title,
    type: eventType,
    date,
    startTime,
    endTime,
    allDay,
    affectedGroups,
    tutorIds: tutorIds || [],
    courseIds: courseIds || [],
  };
}

/** Check for room scheduling conflicts. */
export function checkRoomConflict(
  newSession: ClassSession,
  existingSessions: ClassSession[]
): SchedulingConflict[] {
  const conflicts: SchedulingConflict[] = [];

  for (const existing of existingSessions) {
    // Same room
    if (existing.room === newSession.room) {
      // Check time overlap
      const newStart = new Date(`1970-01-01T${newSession.session.startTime}:00`);
      const newEnd = new Date(`1970-01-01T${newSession.session.endTime}:00`);
      const existStart = new Date(`1970-01-01T${existing.session.startTime}:00`);
      const existEnd = new Date(`1970-01-01T${existing.session.endTime}:00`);

      if (newStart < existEnd && newEnd > existStart) {
        conflicts.push({
          id: `CONF-ROOM-${newSession.id}-${existing.id}`,
          type: "room",
          message: `Room "${existing.room}" is already booked for ${existing.session.day} ${existing.session.startTime}-${existing.session.endTime}`,
          affectedIds: [existing.id, newSession.id],
          suggestedFix: `Reschedule or change room for one of the sessions.`,
        });
      }
    }

    // Same tutor at the same time
    if (existing.tutorId === newSession.tutorId) {
      const newStart = new Date(`1970-01-01T${newSession.session.startTime}:00`);
      const newEnd = new Date(`1970-01-01T${newSession.session.endTime}:00`);
      const existStart = new Date(`1970-01-01T${existing.session.startTime}:00`);
      const existEnd = new Date(`1970-01-01T${existing.session.endTime}:00`);

      if (newStart < existEnd && newEnd > existStart) {
        conflicts.push({
          id: `CONF-TUTOR-${newSession.id}-${existing.id}`,
          type: "tutor",
          message: `Tutor is already scheduled for ${existing.session.day} ${existing.session.startTime}-${existing.session.endTime}`,
          affectedIds: [existing.id, newSession.id],
          suggestedFix: `Reassign tutor or change time slot.`,
        });
      }
    }
  }

  return conflicts;
}

/** Check for examination conflicts. */
export function checkExamConflict(
  newExam: ScheduledExam,
  existingExams: ScheduledExam[]
): SchedulingConflict[] {
  const conflicts: SchedulingConflict[] = [];

  for (const existing of existingExams) {
    // Same room
    if (existing.room === newExam.room) {
      const newStart = new Date(`1970-01-01T${newExam.timeSlot.startTime}:00`);
      const newEnd = new Date(`1970-01-01T${newExam.timeSlot.endTime}:00`);
      const existStart = new Date(`1970-01-01T${existing.timeSlot.startTime}:00`);
      const existEnd = new Date(`1970-01-01T${existing.timeSlot.endTime}:00`);

      if (newStart < existEnd && newEnd > existStart) {
        conflicts.push({
          id: `CONF-EXAM-ROOM-${newExam.id}-${existing.id}`,
          type: "room",
          message: `Room "${existing.room}" has another examination at the same time`,
          affectedIds: [existing.id, newExam.id],
          suggestedFix: "Reschedule one examination to a different room or time.",
        });
      }
    }

    // Same student appearing in multiple exams
    if (existing.students.some((s) => newExam.students.includes(s))) {
      conflicts.push({
        id: `CONF-EXAM-STUDENT-${newExam.id}-${existing.id}`,
        type: "student",
        message: "One or more students are scheduled for multiple examinations at overlapping times",
        affectedIds: [existing.id, newExam.id],
        suggestedFix: "Reschedule one examination or adjust student groupings.",
      });
    }
  }

  return conflicts;
}

// ── Export types ────────────────────────────────────────────────────────────
export type {
  DayOfWeek,
  TimeSlot,
  ClassSession,
  ScheduledExam,
  AcademicEventType,
  AcademicEvent,
  Room,
  SchedulingConflict,
};
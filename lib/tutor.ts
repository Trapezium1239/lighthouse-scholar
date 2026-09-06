/**
 * Tutor helpers.
 *
 * A tutor is a member of the tutor roster whose assigned `course` (their
 * track) controls which students they can see and edit. Admins / super admins
 * have unrestricted access; plain tutors are scoped to their course(s).
 */
import { NextRequest } from "next/server";
import { kv } from "./kv";
import { resolveRoleFromToken } from "./auth";
import type { StaffRole } from "./roles";

const COURSE_LIST = ["Basic Class", "Master Class", "Professional Class"];

export interface TutorContext {
  /** The authenticated identity (name / secret token). */
  role: StaffRole;
  /** Whether this identity is a plain tutor (not admin/super). */
  isTutor: boolean;
  /** Assigned course(s). Empty array means "not assigned any class yet". */
  courses: string[];
}

/** Resolve a request's tutor context (role + assigned courses). */
export async function getTutorContext(request: NextRequest): Promise<TutorContext> {
  const token = request.headers.get("Authorization")?.replace("Bearer ", "")?.trim() || "";
  const role = await resolveRoleFromToken(token);
  const isTutor = role === "tutor";

  let courses: string[] = [];
  if (isTutor) {
    try {
      const list = (await kv.get<any[]>("tutors_whitelist")) || [];
      const me = list.find((t) => t.name === token);
      const myCourse = me?.course;
      if (Array.isArray(myCourse)) {
        courses = myCourse.filter((c) => COURSE_LIST.includes(c));
      } else if (typeof myCourse === "string" && myCourse) {
        courses = myCourse.split(",").map((c) => c.trim()).filter((c) => COURSE_LIST.includes(c));
      }
    } catch {
      courses = [];
    }
  }

  return { role, isTutor, courses };
}

// True when the request is from an admin or super (unrestricted).

/**
 * Filter a list of student records down to the course(s) the caller may access.
 * Unauthenticated or tutor with no assignment → empty list.
 */
export function scopeStudents<T extends { course?: string }>(
  students: T[],
  role: StaffRole,
  courses: string[]
): T[] {
  if (role === "admin" || role === "super") return students;
  if (courses.length === 0) return [];
  const set = new Set(courses);
  return students.filter((s) => {
    const c = s.course || "";
    return set.has(c);
  });
}

export { COURSE_LIST };
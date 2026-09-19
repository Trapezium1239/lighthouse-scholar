/**
 * Shared types + helpers for the Assignments feature.
 *
 * Flow: admin (or tutor) publishes an assignment for a class ("All" = every
 * class). Students see it in their portal and submit a typed answer. Admin
 * grades the submission (score + feedback); the student sees the result.
 *
 * Redis keys:
 *   "assignments"            → Assignment[]
 *   "assignment_submissions" → AssignmentSubmission[]
 */

export interface Assignment {
  id: string;
  title: string;
  instructions: string;
  /** Class this is for; "" or "All" = every class. */
  course: string;
  /** Optional due date, "YYYY-MM-DD". */
  dueDate?: string;
  /** Maximum score (default 100). */
  maxScore: number;
  createdAt: string;
  updatedAt?: string;
}

export interface AssignmentSubmission {
  assignmentId: string;
  /** Registration record id (or "p:<phone>" for id-less records). */
  recId: string;
  name: string;
  course: string;
  answer: string;
  submittedAt: string;
  /** True when the student submitted more than once. */
  resubmitted?: boolean;
  score?: number | null;
  feedback?: string;
  gradedAt?: string;
}

export function normalizePhone(v: any): string {
  return String(v || "").replace(/\D/g, "");
}

/** Stable submission key for a registration record: id when present, else phone-based. */
export function subKeyFor(s: { id?: string; phone?: string }): string {
  const id = String(s?.id || "").trim();
  if (id) return id;
  const ph = normalizePhone(s?.phone);
  return ph ? `p:${ph}` : "";
}

/** Does this assignment apply to the given class? */
export function appliesToCourse(a: Assignment, course: string): boolean {
  const target = String(a.course || "").trim();
  if (!target || target === "All") return true;
  return target === String(course || "").trim();
}

/** pending → submitted → graded */
export function submissionState(s?: AssignmentSubmission): "graded" | "submitted" | "pending" {
  if (s && s.score !== null && s.score !== undefined) return "graded";
  if (s) return "submitted";
  return "pending";
}
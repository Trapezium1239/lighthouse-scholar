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
 *
 * Design decisions:
 * - Soft-deleted assignments are marked `archived: true` instead of deleted.
 * - Multiple submissions per student are allowed; the latest is used for grading.
 * - Rubric-based scoring: each assignment can have a rubric with criteria.
 * - Categories allow grouping assignments for reports.
 * - Due dates are enforced at submission time; late submissions are flagged.
 */

// ── Rubric criterion ──────────────────────────────────────────────────────
export interface RubricCriterion {
  id: string;
  name: string;
  maxScore: number;
  description?: string;
}

// ── Assignment ─────────────────────────────────────────────────────────────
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
  /** Soft-delete flag: archived assignments are hidden from students. */
  archived?: boolean;
  /** Optional rubric criteria for grading. */
  rubric?: RubricCriterion[];
  /** Optional category for grouping in reports. */
  category?: string;
}

/** Assignment creation / update payload (partial – only provided fields are applied). */
export interface AssignmentPayload {
  title?: string;
  instructions?: string;
  course?: string;
  dueDate?: string;
  maxScore?: number;
  archived?: boolean;
  rubric?: RubricCriterion[];
  category?: string;
}

/** Rubric entry for a single submission. */
export interface RubricResult {
  criterionId: string;
  earned: number;
  max: number;
  notes?: string;
}

/** Does this assignment apply to the given class? */
export function appliesToCourse(a: Assignment, course: string): boolean {
  const target = String(a.course || "").trim();
  if (!target || target === "All") return true;
  return target === String(course || "").trim();
}

// ── Assignment Submission ──────────────────────────────────────────────────
export interface AssignmentSubmission {
  assignmentId: string;
  /** Registration record id (or "p:<phone>" for id-less records). */
  recId: string;
  name: string;
  course: string;
  answer: string;
  submittedAt: string;
  /** True when the student submitted more than once for this assignment. */
  resubmitted?: boolean;
  score?: number | null;
  feedback?: string;
  gradedAt?: string;
  /** Per-criterion rubric scores. */
  rubricScores?: Record<string, RubricResult>;
  /** Whether the submission was late relative to the assignment due date. */
  late?: boolean;
}

/** Pending → submitted → graded */
export function submissionState(s?: AssignmentSubmission): "graded" | "submitted" | "pending" {
  if (s && s.score !== null && s.score !== undefined) return "graded";
  if (s) return "submitted";
  return "pending";
}

/** Stable submission key for a registration record: id when present, else phone-based. */
export function subKeyFor(s: { id?: string; phone?: string }): string {
  const id = String(s?.id || "").trim();
  if (id) return id;
  const ph = String(s?.phone || "").replace(/\D/g, "");
  return ph ? `p:${ph}` : "";
}
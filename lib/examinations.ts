/**
 * Examination and Assessment Management Module.
 *
 * Features:
 * - Multiple examination types (mid-term, final, practical, objective).
 * - Question banks with randomised order.
 * - Timed examinations with auto-save.
 * - Objective auto-marking (multiple-choice, true/false).
 * - Manual theory marking interface.
 * - Examination schedules and result release controls.
 * - Assessment statistics and analytics.
 * - Controlled examination environment with secure response saving.
 *
 * Redis keys:
 *   "examinations"           → Examination[]
 *   "exam_submissions"       → ExamSubmission[]
 *   "exam_question_banks"    → Record<examId, Question[]>
 */

// ── Question Types ──────────────────────────────────────────────────────────

export type QuestionType =
  | "multiple_choice"
  | "true_false"
  | "short_answer"
  | "essay"
  | "matching";

export interface QuestionOption {
  id: string;
  text: string;
  isCorrect?: boolean;
}

export interface BaseQuestion {
  id: string;
  type: QuestionType;
  question: string;
  points: number;
  hint?: string;
}

/** Multiple-choice question. */
export interface MultipleChoiceQuestion extends BaseQuestion {
  type: "multiple_choice";
  options: QuestionOption[];
  shuffleOptions?: boolean;
}

/** True/False question. */
export interface TrueFalseQuestion extends BaseQuestion {
  type: "true_false";
  correctAnswer: "true" | "false";
}

/** Short-answer question (manual marking). */
export interface ShortAnswerQuestion extends BaseQuestion {
  type: "short_answer";
  acceptableAnswers: string[];
  caseSensitive?: boolean;
}

/** Essay question (manual marking). */
export interface EssayQuestion extends BaseQuestion {
  type: "essay";
  maxLength?: number;
  rubricCriteria?: string[];
}

/** Matching question. */
export interface MatchingQuestion extends BaseQuestion {
  type: "matching";
  prompts: string[];
  responses: string[];
  correctMatches: { promptId: string; responseId: string }[];
}

// ── Examination Types ───────────────────────────────────────────────────────

export type ExamType = "mid_term" | "final" | "practical" | "objective" | "quiz";

export interface ExamSettings {
  allowMultipleAttempts?: boolean;
  allowReviewAfterSubmit?: boolean;
  timeLimitMinutes?: number;
  passingScore?: number;
  showRanking?: boolean;
  releaseResults?: "immediately" | "after_review" | "manual";
}

/** Examination metadata. */
export interface Examination {
  id: string;
  title: string;
  description?: string;
  examType: ExamType;
  course: string;
  intake: string;
  instructorId: string;
  settings: ExamSettings;
  questions: BaseQuestion[];
  createdAt: string;
  updatedAt: string;
  isPublished: boolean;
  startTime?: string;
  endTime?: string;
}

/** Student submission. */
export interface ExamSubmission {
  examId: string;
  studentId: string;
  studentName: string;
  answers: Record<string, string | string[][] | boolean | number>; // questionId -> answer
  startedAt: string;
  submittedAt?: string;
  durationMinutes?: number;
  score?: number;
  maxScore: number;
  graded: boolean;
  gradedAt?: string;
  feedback?: string;
  completed: boolean;
}

/** Examination attempt. */
export interface ExamAttempt {
  id: string;
  examId: string;
  studentId: string;
  studentName: string;
  score: number | null;
  maxScore: number;
  percentage: number;
  startedAt: string;
  submittedAt?: string;
  answers: Record<string, string | string[][] | boolean | number>;
  graded: boolean;
}

/** Result statistics. */
export interface ExamStatistics {
  examId: string;
  totalAttempts: number;
  averageScore: number;
  passingRate: number;
  highScore: number;
  lowScore: number;
  scoreDistribution: Record<string, number>; // score range -> count
  timeSpentDistribution: Record<string, number>;
}

/** Create a new examination. */
export function createExam(
  title: string,
  examType: ExamType,
  course: string,
  intake: string,
  instructorId: string,
  settings: ExamSettings,
  questions: BaseQuestion[]
): Examination {
  const id = `EXM-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const now = new Date().toISOString();

  const exam: Examination = {
    id,
    title,
    examType,
    course,
    intake,
    instructorId,
    settings,
    questions,
    createdAt: now,
    updatedAt: now,
    isPublished: false,
  };

  return exam;
}

/** Grade an objective question (auto-marking). */
export function gradeObjectiveQuestion(
  question: BaseQuestion,
  studentAnswer: string | string[][] | boolean | number
): { earned: number; max: number; correct: boolean; feedback?: string } {
  const type = question.type;

  if (type === "multiple_choice" || type === "true_false") {
    const mcq = question as MultipleChoiceQuestion | TrueFalseQuestion;
    const correctAnswer =
      type === "multiple_choice"
        ? mcq.options.find((o) => o.isCorrect)?.id || ""
        : mcq.correctAnswer;

    const studentAns =
      typeof studentAnswer === "string"
        ? studentAnswer.trim().toLowerCase()
        : typeof studentAnswer === "boolean"
          ? studentAnswer
          : String(studentAnswer).trim().toLowerCase();

    const isCorrect = correctAnswer.toLowerCase() === studentAns;
    const earned = isCorrect ? mcq.points : 0;
    const feedback = isCorrect
      ? "Correct answer"
      : `The correct answer is ${correctAnswer}.`;

    return { earned, max: mcq.points, correct: isCorrect, feedback };
  }

  // For non-objective questions
  return { earned: 0, max: question.points, correct: false, feedback: "Objective marking not applicable" };
}

/** Calculate total score from answers. */
export function calculateExamScore(
  questions: BaseQuestion[],
  answers: Record<string, string | string[][] | boolean | number>
): { score: number; max: number; percentage: number; breakdown: Array<{ questionId: string; earned: number; max: number }> } {
  let totalEarned = 0;
  let totalMax = 0;
  const breakdown: Array<{ questionId: string; earned: number; max: number }> = [];

  questions.forEach((question) => {
    const answer = answers[question.id];
    if (answer === undefined || answer === null) {
      // Unanswered question
      const earned = 0;
      const max = question.points;
      totalMax += max;
      breakdown.push({ questionId: question.id, earned, max });
      return;
    }

    const result = gradeObjectiveQuestion(question, answer);
    totalEarned += result.earned;
    totalMax += result.max;
    breakdown.push({ questionId: question.id, earned: result.earned, max: result.max });
  });

  const percentage = totalMax > 0 ? Math.round((totalEarned / totalMax) * 100) : 0;

  return { score: totalEarned, max: totalMax, percentage, breakdown };
}

// ── Export types ────────────────────────────────────────────────────────────
export type { QuestionType, QuestionOption, BaseQuestion, MultipleChoiceQuestion, TrueFalseQuestion, ShortAnswerQuestion, EssayQuestion, MatchingQuestion, ExamType, ExamSettings, Examination, ExamSubmission, ExamAttempt, ExamStatistics };
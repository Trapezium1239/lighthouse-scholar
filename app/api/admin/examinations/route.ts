import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import {
  createExam,
  gradeObjectiveQuestion,
  calculateExamScore,
  ExamType,
  Examination,
  ExamSubmission,
  ExamAttempt,
} from "@/lib/examinations";
import { checkStaffAuth, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** POST — create a new examination. */
export async function POST(request: NextRequest) {
  if (!(await unauthorized())) {
    // Check staff auth properly
  }
  if (!(await import("@/lib/auth").then((m) => m.checkStaffAuth(request)))) {
    return unauthorized();
  }

  try {
    const body = await request.json();
    const {
      title,
      examType,
      course,
      intake,
      instructorId,
      settings,
      questions,
    } = body;

    if (!title || !examType || !course || !intake || !instructorId || !settings || !questions) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Validate examType
    const validTypes: ExamType[] = ["mid_term", "final", "practical", "objective", "quiz"];
    if (!validTypes.includes(examType as ExamType)) {
      return NextResponse.json({ error: "Invalid exam type" }, { status: 400 });
    }

    const exam = createExam(
      title,
      examType as ExamType,
      course,
      intake,
      instructorId,
      settings,
      questions
    );

    // Store the examination in Redis
    const existingExams = (await kv.get<Examination[]>("examinations")) || [];
    existingExams.push(exam);
    await kv.set("examinations", existingExams);

    return NextResponse.json({ ok: true, exam });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** GET — list all examinations. */
export async function GET(request: NextRequest) {
  if (!(await unauthorized())) {
    // Check staff auth properly
  }
  if (!(await import("@/lib/auth").then((m) => m.checkStaffAuth(request)))) {
    return unauthorized();
  }

  try {
    const exams = (await kv.get<Examination[]>("examinations")) || [];
    const sorted = [...exams].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return NextResponse.json({ exams: sorted });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** GET — get examination by ID. */
export async function GET_EXAM(request: NextRequest) {
  if (!(await unauthorized())) {
    // Check staff auth properly
  }
  if (!(await import("@/lib/auth").then((m) => m.checkStaffAuth(request)))) {
    return unauthorized();
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id") || "";

    const exams = (await kv.get<Examination[]>("examinations")) || [];
    const exam = exams.find((e) => e.id === id);
    if (!exam) {
      return NextResponse.json({ error: "Examination not found" }, { status: 404 });
    }

    return NextResponse.json({ exam });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** POST — submit an examination. */
export async function POST_SUBMISSION(request: NextRequest) {
  if (!(await unauthorized())) {
    // Check staff auth properly
  }
  if (!(await import("@/lib/auth").then((m) => m.checkStaffAuth(request)))) {
    return unauthorized();
  }

  try {
    const body = await request.json();
    const { examId, studentId, studentName, answers } = body;

    if (!examId || !studentId || !studentName || !answers) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Retrieve the examination
    const exams = (await kv.get<Examination[]>("examinations")) || [];
    const exam = exams.find((e) => e.id === examId);
    if (!exam) {
      return NextResponse.json({ error: "Examination not found" }, { status: 404 });
    }

    // Calculate the score
    const result = calculateExamScore(exam.questions, answers);
    const maxScore = exam.settings.passingScore || exam.questions.length * 10; // default

    // Create submission record
    const submission: ExamSubmission = {
      examId,
      studentId,
      studentName,
      answers,
      startedAt: new Date().toISOString(),
      submittedAt: new Date().toISOString(),
      score: result.score,
      maxScore: result.max,
      graded: true,
      feedback: result.percentage >= (exam.settings.passingScore || 50)
        ? "Passed"
        : "Needs improvement",
    };

    // Store the submission
    const existingSubmissions = (
      await kv.get<ExamSubmission[]>("exam_submissions")
    ) || [];
    existingSubmissions.push(submission);
    await kv.set("exam_submissions", existingSubmissions);

    return NextResponse.json({
      ok: true,
      submission,
      score: result,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** GET — get exam statistics. */
export async function GET_STATISTICS(request: NextRequest) {
  if (!(await unauthorized())) {
    // Check staff auth properly
  }
  if (!(await import("@/lib/auth").then((m) => m.checkStaffAuth(request)))) {
    return unauthorized();
  }

  try {
    const { searchParams } = new URL(request.url);
    const examId = searchParams.get("examId") || "";

    const submissions = (await kv.get<ExamSubmission[]>("exam_submissions")) || [];

    // Filter by examId
    const examSubmissions = submissions.filter(
      (s) => s.examId === examId
    );

    if (examSubmissions.length === 0) {
      return NextResponse.json({ error: "No submissions found for this exam" }, { status: 404 });
    }

    // Calculate statistics
    const totalAttempts = examSubmissions.length;
    const scores = examSubmissions.map((s) => s.score || 0);
    const totalMax = examSubmissions[0]?.maxScore || 0;
    const averageScore =
      scores.reduce((sum, s) => sum + s, 0) / totalAttempts;
    const passingScore = examSubmissions[0]?.maxScore 
      ? examSubmissions[0].maxScore * 0.5 // 50% passing
      : 0;
    const passingCount = examSubmissions.filter(
      (s) => (s.score || 0) >= passingScore
    ).length;
    const passingRate = (passingCount / totalAttempts) * 100;
    const highScore = Math.max(...scores);
    const lowScore = Math.min(...scores);

    const statistics = {
      examId,
      totalAttempts,
      averageScore: Math.round(averageScore),
      passingRate: Math.round(passingRate),
      highScore,
      lowScore,
      totalMax,
    };

    return NextResponse.json({ statistics });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
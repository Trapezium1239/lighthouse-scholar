import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { calcTotalEarned, calcPercentage, subjectEarned } from "@/lib/scores";
import { getCourseConfig } from "@/lib/classConfig";
import { calculateGrade, gradeColor } from "@/lib/grading";
import { authedPhone } from "@/lib/session";
import { scoresFromSimpleStore } from "@/lib/transcript";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = String(searchParams.get("phone") || "").trim();

    if (!authedPhone(request, phone)) {
      return NextResponse.json({ error: "Not authorized. Please sign in again." }, { status: 401 });
    }

    const all = (await kv.get<any[]>("registrations")) || [];
    const student = all.find((s: any) => String(s?.phone || "").trim() === phone);

    if (!student) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    const course = student.course || student.track || "";
    const config = await getCourseConfig(course);

    if (!config) {
      return NextResponse.json({ course, subjects: [], totalMax: 0, average: 0, grade: null, gpa: 0, isBasic: false });
    }

    // Staff-entered marks live in `simple-scores` (keyed by phone||id);
    // merge them in so the portal shows the same marks as Scores/Transcripts.
    const simple = (await kv.get<Record<string, any>>("simple-scores")) || {};
    const scores = scoresFromSimpleStore(student, simple) ?? student.scores ?? {};
    const subjects = config.subjects.map((subject) => {
      const subjectScores = scores[subject.name] || {};
      const earned = subjectEarned(subject, subjectScores);
      const components = subject.components.map((comp) => ({
        name: comp.name,
        label: comp.label || comp.name,
        max: comp.max,
        earned: Math.round(Math.max(subjectScores[comp.name] || 0, 0) * 100) / 100,
      }));
      const percentage = Math.round((earned / subject.max) * 10000) / 100;
      const grade = calculateGrade(percentage);
      return {
        name: subject.name,
        components,
        earned,
        max: subject.max,
        percentage,
        grade: grade.grade,
        label: grade.label,
        color: gradeColor(grade.grade),
      };
    });

    const totalEarned = calcTotalEarned(config, scores);
    const percentage = calcPercentage(config, totalEarned);
    // When the final result mark is provided (imported results), use it as the
    // authoritative average instead of the recomputed component total.
    const finalAverageRaw = Number(student.resultsTotal);
    const average = Number.isFinite(finalAverageRaw) && finalAverageRaw > 0 ? finalAverageRaw : percentage;
    const grade = calculateGrade(average);

    return NextResponse.json({
      course,
      subjects,
      totalEarned,
      totalMax: config.totalMax,
      average,
      averageIsOfficial: Number.isFinite(finalAverageRaw) && finalAverageRaw > 0,
      grade: grade.grade,
      label: grade.label,
      gpa: grade.gpa,
      color: gradeColor(grade.grade),
      isBasic: course === "Basic Class",
      position: student.position ?? null,
      typingSpeed: student.typingSpeed || null,
      typingAccuracy: student.typingAccuracy || null,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

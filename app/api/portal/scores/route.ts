import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { calcTotalEarned, calcPercentage, subjectEarned } from "@/lib/scores";
import { getConfigFor } from "@/lib/classConfig";
import { calculateGrade, gradeColor } from "@/lib/grading";
import { resolvePortalStudent } from "@/lib/portalStudent";
import { scoresFromSimpleStore } from "@/lib/transcript";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = String(searchParams.get("phone") || "").trim();

    const found = await resolvePortalStudent(request, phone);
    if (!found.ok) {
      return NextResponse.json({ error: found.error }, { status: found.status });
    }
    const student = found.student;

    const course = student.course || student.track || "";
    // Master / Professional records for the 2024 & 2025 sets have no preset
    // scoring pattern — only the subjects staff actually entered are shown.
    const config = await getConfigFor(course, student.intake);

    // Staff-entered marks live in `simple-scores` (keyed by phone||id);
    // merge them in so the portal shows the same marks as Scores/Transcripts.
    const simple = (await kv.get<Record<string, any>>("simple-scores")) || {};
    const scores = scoresFromSimpleStore(student, simple) ?? student.scores ?? {};

    if (!config) {
      const subjects = Object.entries(scores)
        .filter(([name]) => name !== "Attendance")
        .map(([name, comps]) => {
          const marks = (comps || {}) as Record<string, number>;
          const hasTotal = typeof marks.total === "number" && Number.isFinite(marks.total);
          const earned = hasTotal
            ? Math.min(Math.max(marks.total, 0), 100)
            : Math.min(
                Object.values(marks).reduce((s, v) => s + (Number(v) || 0), 0),
                100
              );
          const percentage = Math.round(earned * 100) / 100;
          const grade = calculateGrade(percentage);
          return {
            name,
            components: [{ name: "total", label: hasTotal ? "Score" : "Total", max: 100, earned: Math.round(earned * 100) / 100 }],
            earned: Math.round(earned * 100) / 100,
            max: 100,
            percentage,
            grade: grade.grade,
            label: grade.label,
            color: gradeColor(grade.grade),
          };
        });

      const finalRaw = Number(student.resultsTotal);
      const officialRank = Number.isFinite(finalRaw) && finalRaw > 0;
      const average = officialRank
        ? finalRaw
        : subjects.length
          ? Math.round((subjects.reduce((s, x) => s + x.percentage, 0) / subjects.length) * 100) / 100
          : 0;
      const grade = calculateGrade(average);

      return NextResponse.json({
        course,
        subjects,
        totalEarned: subjects.reduce((s, x) => s + x.earned, 0),
        totalMax: subjects.length * 100,
        average,
        averageIsOfficial: officialRank,
        grade: grade.grade,
        label: grade.label,
        gpa: grade.gpa,
        color: gradeColor(grade.grade),
        isBasic: false,
        freeMode: true,
        serial: student.serial || null,
        position: student.position ?? null,
        typingSpeed: student.typingSpeed || null,
        typingAccuracy: student.typingAccuracy || null,
      });
    }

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
      freeMode: false,
      serial: student.serial || null,
      position: student.position ?? null,
      typingSpeed: student.typingSpeed || null,
      typingAccuracy: student.typingAccuracy || null,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

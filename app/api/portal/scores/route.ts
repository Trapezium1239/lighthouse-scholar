import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { getCourseConfig, calcTotalEarned, calcPercentage } from "@/lib/scores";
import { calculateGrade, gradeColor } from "@/lib/grading";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = String(searchParams.get("phone") || "").trim();

    if (!/^\d{11}$/.test(phone)) {
      return NextResponse.json({ error: "Invalid phone number." }, { status: 400 });
    }

    const all = (await kv.get<any[]>("registrations")) || [];
    const student = all.find((s: any) => String(s?.phone || "").trim() === phone);

    if (!student) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    const course = student.course || student.track || "";
    const config = getCourseConfig(course);

    if (!config) {
      return NextResponse.json({ course, subjects: [], totalMax: 0, average: 0, grade: null, gpa: 0, isBasic: false });
    }

    const scores = student.scores || {};
    const subjects = config.subjects.map((subject) => {
      const subjectScores = scores[subject.name] || {};
      let earned = 0;
      const components = subject.components.map((comp) => {
        const value = Math.min(subjectScores[comp.name] || 0, comp.max);
        earned += value;
        return { name: comp.name, max: comp.max, earned: value };
      });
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

    const totalEarned = calcTotalEarned(course, scores);
    const percentage = calcPercentage(course, totalEarned);
    const grade = calculateGrade(percentage);

    return NextResponse.json({
      course,
      subjects,
      totalEarned,
      totalMax: config.totalMax,
      average: percentage,
      grade: grade.grade,
      label: grade.label,
      gpa: grade.gpa,
      color: gradeColor(grade.grade),
      isBasic: course === "Basic Class",
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

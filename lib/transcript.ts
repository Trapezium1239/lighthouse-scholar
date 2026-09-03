import { getCourseConfig, calcPercentage, calcTotalEarned } from "./scores";
import { calculateGrade } from "./grading";

export interface TranscriptSubjectRow {
  name: string;
  label: string;            // display title used on the transcript
  groups: TranscriptRowGroup[];
  score: number;            // earned out of 100
  percentage: number;       // rounded 0-100
  grade: string;
  isWPM: boolean;           // MS Word/PowerPoint/Excel "SCORE" style (no separate exam)
}

interface TranscriptRowGroup {
  label: string;            // e.g. "TEST ONE: 30 MKS", "TEST SCORE", "EXAM SCORE"
  earned: number;
  max: number;
}

export interface StudentTranscript {
  phone: string;
  name: string;
  surname: string;
  firstName: string;
  year: string;
  class: string;
  courseTitle: string;
  subjects: TranscriptSubjectRow[];
  typingSpeed: string | null;
  typingAccuracy: string | null;
  cumulative: number;       // rounded percentage 0-100
  grade: string;
  position: number | null;
  released: boolean;
  releasedAt: string | null;
}

/** Map a course label to the transcript "CLASS:" display string. */
export function classLabel(course: string): string {
  const c = (course || "").toLowerCase();
  if (c.includes("master")) return "MASTER CLASS";
  if (c.includes("professional")) return "PROFESSIONAL CLASS";
  return "BASIC COMPUTER MANAGEMENT";
}

/**
 * Compute the transcript payload for a student from their raw stored scores.
 * Uses the course score config so component names/maxes drive the output.
 */
export function computeTranscript(
  student: any,
  index: number,
  released: boolean,
  releasedAt: string | null
): StudentTranscript {
  const course = student.course || student.track || "Basic Class";
  const config = getCourseConfig(course);
  const scores = student.scores || {};
  const subjects: TranscriptSubjectRow[] = [];

  if (config) {
    config.subjects
      .filter((s) => s.name !== "Attendance")
      .forEach((subject) => {
        const subjectScores = scores[subject.name] || {};
        const isBms = subject.name === "Computer & File Management";
        const groups: TranscriptRowGroup[] = [];

        // When an imported result provides only a subject-level total, show it
        // directly as a single "SCORE" row (e.g. "BASIC: 83/100").
        if (typeof subjectScores.total === "number" && Number.isFinite(subjectScores.total)) {
          groups.push({ label: isBms ? "TOTAL MARK" : "SCORE", earned: clamp(subjectScores.total), max: subject.max });
        } else if (isBms) {
          groups.push({ label: "TEST SCORE", earned: clamp(round2(subjectScores.test || 0)), max: 40 });
          groups.push({ label: "EXAM SCORE", earned: clamp(round2(subjectScores.exam || 0)), max: 60 });
        } else {
          groups.push({ label: "TEST ONE: 30 MKS", earned: clamp(round2(subjectScores.component1 || 0)), max: 30 });
          groups.push({ label: "TEST TWO: 30 MKS", earned: clamp(round2(subjectScores.component2 || 0)), max: 30 });
          groups.push({ label: "TEST THREE: 40 MKS", earned: clamp(round2(subjectScores.component3 || 0)), max: 40 });
        }

        const earnedTotal = groups.reduce((s, g) => s + g.earned, 0);
        let percentage = Math.round((earnedTotal / subject.max) * 1000) / 10;
        if (!Number.isFinite(percentage)) percentage = 0;

        subjects.push({
          name: subject.name,
          label: courseTitle(subject.name),
          groups,
          score: earnedTotal,
          percentage,
          grade: calculateGrade(percentage).grade,
          isWPM: !isBms,
        });
      });
  }

  const official = Number(student.resultsTotal);
  const cumulative = Number.isFinite(official) && official > 0
    ? Math.round(official * 10) / 10
    : config ? Math.round(calcPercentage(course, calcTotalEarned(course, scores)) * 10) / 10 : Number(student.average || 0);

  return {
    phone: String(student.phone || ""),
    name: [student.firstName, student.surname].filter(Boolean).join(" ") || student.name || "Student",
    surname: student.surname || "",
    firstName: student.firstName || "",
    year: student.intake || student.registrationDate?.slice(0, 4) || "2026",
    class: classLabel(course),
    courseTitle: course,
    subjects,
    typingSpeed: student.typingSpeed || null,
    typingAccuracy: student.typingAccuracy || null,
    cumulative,
    grade: calculateGrade(cumulative).grade,
    position: student.position ?? null,
    released,
    releasedAt,
  };
}

function clamp(v: number): number {
  v = Number(v) || 0;
  return v < 0 ? 0 : v;
}

function round2(v: number): number {
  return Math.round((Number(v) || 0) * 100) / 100;
}

/** Nice display title for a subject row (matches the DOCX headings). */
export function courseTitle(name: string): string {
  switch (name) {
    case "Computer & File Management": return "BASIC COMPUTER MANAGEMENT";
    case "Microsoft Word": return "MICROSOFT OFFICE: (MS WORD)";
    case "PowerPoint": return "MICROSOFT OFFICE: (MS POWERPOINT)";
    case "Excel": return "MICROSOFT OFFICE: (MS EXCEL)";
    case "Cumulative": return "CUMULATIVE ASSESSMENT";
    default: return name.toUpperCase();
  }
}

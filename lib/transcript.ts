import { getConfigFor } from "./classConfig";
import { calculateGrade } from "./grading";
import { recordSerial } from "./serial";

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
  serial: string;           // e.g. "LHS-0007" (empty until assigned)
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
function classLabel(course: string): string {
  const c = (course || "").toLowerCase();
  if (c.includes("master")) return "MASTER CLASS";
  if (c.includes("professional")) return "PROFESSIONAL CLASS";
  return "BASIC COMPUTER MANAGEMENT";
}

/**
 * Merge a student's new-style score entry (Redis `simple-scores`, keyed by
 * phone||id) into the legacy `scores` object shape that transcripts consume.
 * Returns undefined when the student has no simple-scores entry so callers
 * fall back to the student's own `scores` field untouched.
 */
export function scoresFromSimpleStore(
  student: any,
  simpleScores: Record<string, any>
): Record<string, Record<string, number>> | undefined {
  // Records are keyed by phone, falling back to the student id when the
  // phone is missing or shared with a sibling — try each candidate key.
  const keys = [String(student.phone || ""), String(student.id || "")].filter(Boolean);
  let entry: any = undefined;
  for (const key of keys) {
    const hit = simpleScores[key];
    if (hit && typeof hit === "object") {
      entry = hit;
      break;
    }
  }
  if (!entry) return undefined;

  const scores: Record<string, Record<string, number>> = {};
  const subjects: Record<string, Record<string, number>> = entry.subjects || {};
  for (const [subject, comps] of Object.entries(subjects)) {
    if (comps && typeof comps === "object") {
      const out: Record<string, number> = {};
      for (const [comp, val] of Object.entries(comps)) out[comp] = Number(val) || 0;
      scores[subject] = out;
    }
  }
  // Fold the auto-computed attendance % into the Attendance subject when the
  // entry didn't save an explicit Attendance.total.
  if (scores.Attendance === undefined && entry.attendance !== undefined) {
    scores.Attendance = { total: Number(entry.attendance) || 0 };
  }
  return Object.keys(scores).length > 0 ? scores : undefined;
}

/**
 * Compute the transcript payload for a student from their raw stored scores.
 * Uses the course score config so component names/maxes drive the output.
 */
export async function computeTranscript(
  student: any,
  index: number,
  released: boolean,
  releasedAt: string | null,
  scoresOverride?: Record<string, Record<string, number>>
): Promise<StudentTranscript> {
  const course = student.course || student.track || "Basic Class";
  // 2024 / 2025 Master & Professional records carry no preset scoring pattern
  // (getConfigFor returns null) — only the subjects staff actually recorded are
  // rendered. Basic Class keeps its full breakdown in every year.
  const config = await getConfigFor(course, student.intake);
  const scores = scoresOverride ?? (student.scores || {});
  const subjects: TranscriptSubjectRow[] = [];

  if (config) {
    config.subjects
      .filter((s) => s.name !== "Attendance")
      .forEach((subject) => {
        const subjectScores = scores[subject.name] || {};
        const isBms = subject.name === "Computer & File Management";
        const groups: TranscriptRowGroup[] = [];

        // When an imported result provides only a subject-level total (and the
        // score config has no "total" component), show it directly as a single
        // "SCORE" row (e.g. "BASIC: 83/100").
        const hasTotalComponent = subject.components.some((c) => c.name === "total");
        if (!hasTotalComponent && typeof subjectScores.total === "number" && Number.isFinite(subjectScores.total)) {
          groups.push({ label: isBms ? "TOTAL MARK" : "SCORE", earned: clamp(subjectScores.total), max: subject.max });
        } else {
          subject.components.forEach((comp) => {
            groups.push({
              label: componentLabel(isBms, comp.name),
              earned: clamp(round2(subjectScores[comp.name] || 0), comp.max),
              max: comp.max,
            });
          });
        }

        const earnedTotal = groups.reduce((s, g) => s + g.earned, 0);
        let percentage = Math.round((earnedTotal / subject.max) * 10000) / 100;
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
  } else {
    // Free mode (Master / Professional 2024 & 2025): render exactly the
    // subjects that were recorded, each marked out of 100. No fabricated
    // Cumulative / Attendance rows, no zeros dragging the average down.
    Object.entries(scores)
      .filter(([name, marks]) => name !== "Attendance" && !!marks && typeof marks === "object")
      .forEach(([name, marks]) => {
        const m = marks as Record<string, number>;
        const hasTotal = typeof m.total === "number" && Number.isFinite(m.total);
        const raw = hasTotal
          ? Number(m.total)
          : Object.values(m).reduce((s, v) => s + (Number(v) || 0), 0);
        const earned = clamp(round2(raw), 100);
        subjects.push({
          name,
          label: courseTitle(name),
          groups: [{ label: "SCORE", earned, max: 100 }],
          score: earned,
          percentage: earned,
          grade: calculateGrade(earned).grade,
          isWPM: true,
        });
      });
  }

  const official = Number(student.resultsTotal);
  // Only the rows actually shown count towards the cumulative, so a missing
  // Attendance mark never pulls an official average down.
  const markedEarned = subjects.reduce((s, row) => s + row.score, 0);
  const markedMax = subjects.reduce(
    (s, row) => s + row.groups.reduce((g, grp) => g + grp.max, 0),
    0
  );
  const cumulative = Number.isFinite(official) && official > 0
    ? Math.round(official * 10) / 10
    : markedMax > 0
      ? Math.round((markedEarned / markedMax) * 1000) / 10
      : Number(student.average || 0);

  return {
    serial: recordSerial(student) || "",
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

/**
 * Fill in the POSITION line on transcripts by ranking the cumulative result
 * within the same class + year. A position an admin typed by hand
 * (`student.position`) always wins.
 */
export function derivePositions(
  entries: { transcript: StudentTranscript; manual?: number | string | null }[]
): void {
  const buckets = new Map<string, { t: StudentTranscript; manual: number | null }[]>();

  for (const entry of entries) {
    const key = `${entry.transcript.class}|${entry.transcript.year}`;
    const manual = Number(entry.manual);
    const list = buckets.get(key) || [];
    list.push({
      t: entry.transcript,
      manual: Number.isFinite(manual) && manual > 0 ? manual : null,
    });
    buckets.set(key, list);
  }

  buckets.forEach((list) => {
    // Only students with a real result are ranked.
    const ranked = list
      .filter((x) => x.manual === null && Number(x.t.cumulative) > 0)
      .sort((a, b) => Number(b.t.cumulative) - Number(a.t.cumulative));
    ranked.forEach((x, i) => {
      x.t.position = i + 1;
    });
    for (const x of list) {
      if (x.manual !== null) x.t.position = x.manual;
    }
  });
}

function clamp(v: number, max?: number): number {
  v = Number(v) || 0;
  if (v < 0) v = 0;
  if (max !== undefined && v > max) v = max;
  return v;
}

function componentLabel(isBms: boolean, name: string): string {
  if (name === "test") return "TEST SCORE";
  if (name === "exam") return "EXAM SCORE";
  if (name === "total") return "TOTAL SCORE";
  if (name === "component1") return "TEST ONE: 30 MKS";
  if (name === "component2") return "TEST TWO: 30 MKS";
  if (name === "component3") return "TEST THREE: 40 MKS";
  return (name || "").toUpperCase();
}

function round2(v: number): number {
  return Math.round((Number(v) || 0) * 100) / 100;
}

/** Nice display title for a subject row (matches the DOCX headings). */
function courseTitle(name: string): string {
  switch (name) {
    case "Computer & File Management": return "BASIC COMPUTER MANAGEMENT";
    case "Microsoft Word": return "MICROSOFT OFFICE: (MS WORD)";
    case "PowerPoint": return "MICROSOFT OFFICE: (MS POWERPOINT)";
    case "Excel": return "MICROSOFT OFFICE: (MS EXCEL)";
    case "Cumulative": return "CUMULATIVE ASSESSMENT";
    default: return name.toUpperCase();
  }
}

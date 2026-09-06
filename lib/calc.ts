/**
 * Client-safe score calculation helpers (used by the tutor dashboard so
 * totals / percentages / grades update instantly as you type).
 * Mirrors lib/scores.ts + lib/grading.ts but takes plain config objects so it
 * works against the dynamic (Redis-backed) scoring patterns.
 */

export interface Comp { name: string; max: number; label?: string }
export interface Subject { name: string; max: number; components: Comp[] }
export interface CourseCfg { course: string; subjects: Subject[]; totalMax: number }

export function subjectEarned(subject: Subject, subjScores: Record<string, number>): number {
  if (typeof subjScores.total === "number" && Number.isFinite(subjScores.total)) {
    return Math.min(subjScores.total, subject.max);
  }
  let sum = 0;
  for (const comp of subject.components) {
    sum += Number(subjScores[comp.name]) || 0;
  }
  return Math.min(sum, subject.max);
}

export function calcTotalEarned(cfg: CourseCfg, scores: Record<string, Record<string, number>>): number {
  if (!cfg) return 0;
  let total = 0;
  for (const subject of cfg.subjects) {
    total += subjectEarned(subject, scores[subject.name] || {});
  }
  return total;
}

export function calcPercentage(cfg: CourseCfg, earned: number): number {
  if (!cfg || cfg.totalMax === 0) return 0;
  return Math.round((earned / cfg.totalMax) * 10000) / 100;
}

export function gradeInfo(pct: number): { grade: string; label: string } {
  if (pct >= 70) return { grade: "A", label: "Excellent" };
  if (pct >= 60) return { grade: "B", label: "Very Good" };
  if (pct >= 50) return { grade: "C", label: "Good" };
  if (pct >= 40) return { grade: "D", label: "Average" };
  return { grade: "F", label: "Fail" };
}

export function gradeColor(grade: string): { bg: string; text: string } {
  switch (grade) {
    case "A": return { bg: "#dcfce7", text: "#166534" };
    case "B": return { bg: "#dbeafe", text: "#1e40af" };
    case "C": return { bg: "#fef9c3", text: "#854d0e" };
    case "D": return { bg: "#fed7aa", text: "#9a3412" };
    default: return { bg: "#fee2e2", text: "#991b1b" };
  }
}
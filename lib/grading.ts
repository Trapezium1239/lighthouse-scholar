/**
 * Grading system for Lighthouse Intel Academy.
 * Standard Nigerian grading: 70-100=A, 60-69=B, 50-59=C, 40-49=D, 0-39=F.
 */

export interface GradeResult {
  percentage: number;
  grade: string;
  gpa: number;
  label: string;
}

const GRADE_MAP = [
  { min: 70, grade: "A", gpa: 5.0, label: "Excellent" },
  { min: 60, grade: "B", gpa: 4.0, label: "Very Good" },
  { min: 50, grade: "C", gpa: 3.0, label: "Good" },
  { min: 40, grade: "D", gpa: 2.0, label: "Pass" },
  { min: 0, grade: "F", gpa: 0.0, label: "Fail" },
];

export function calculateGrade(percentage: number): GradeResult {
  for (const g of GRADE_MAP) {
    if (percentage >= g.min) {
      return {
        percentage: Math.round(percentage * 100) / 100,
        grade: g.grade,
        gpa: g.gpa,
        label: g.label,
      };
    }
  }
  return { percentage: 0, grade: "F", gpa: 0, label: "Fail" };
}

/** Grade color for UI badges. */
export function gradeColor(grade: string): { bg: string; text: string } {
  switch (grade) {
    case "A": return { bg: "#dcfce7", text: "#166534" };
    case "B": return { bg: "#dbeafe", text: "#1e40af" };
    case "C": return { bg: "#fef9c3", text: "#854d0e" };
    case "D": return { bg: "#fed7aa", text: "#9a3412" };
    case "F": return { bg: "#fee2e2", text: "#991b1b" };
    default: return { bg: "#f3f4f6", text: "#374151" };
  }
}

/** Position label (1st, 2nd, 3rd, etc.). */
export function positionLabel(pos: number): string {
  if (pos === 1) return "1st";
  if (pos === 2) return "2nd";
  if (pos === 3) return "3rd";
  return `${pos}th`;
}

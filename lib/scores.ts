/**
 * Score configurations for each course at Lighthouse Intel Academy.
 * Each course has subjects with components that sum to the subject max.
 */

export interface ScoreComponent {
  name: string;
  max: number;
  label?: string;
}

export interface SubjectConfig {
  name: string;
  components: ScoreComponent[];
  max: number; // sum of components
}

export interface CourseScoreConfig {
  course: string;
  subjects: SubjectConfig[];
  totalMax: number;
}

export const BASIC_CLASS: CourseScoreConfig = {
  course: "Basic Class",
  subjects: [
    {
      name: "Computer & File Management",
      components: [
        { name: "test", max: 40, label: "Test (40)" },
        { name: "exam", max: 60, label: "Exam (/60)" },
      ],
      max: 100,
    },
    {
      name: "Microsoft Word",
      components: [
        { name: "component1", max: 30, label: "Test 1" },
        { name: "component2", max: 30, label: "Test 2" },
        { name: "component3", max: 40, label: "Test 3" },
      ],
      max: 100,
    },
    {
      name: "PowerPoint",
      components: [
        { name: "component1", max: 30, label: "Test 1" },
        { name: "component2", max: 30, label: "Test 2" },
        { name: "component3", max: 40, label: "Test 3" },
      ],
      max: 100,
    },
    {
      name: "Excel",
      components: [
        { name: "component1", max: 30, label: "Test 1" },
        { name: "component2", max: 30, label: "Test 2" },
        { name: "component3", max: 40, label: "Test 3" },
      ],
      max: 100,
    },
    {
      name: "Attendance",
      components: [{ name: "total", max: 100 }],
      max: 100,
    },
  ],
  totalMax: 500,
};

export const MASTER_CLASS: CourseScoreConfig = {
  course: "Master Class",
  subjects: [
    {
      name: "Cumulative",
      components: [{ name: "total", max: 100 }],
      max: 100,
    },
    {
      name: "Attendance",
      components: [{ name: "total", max: 100 }],
      max: 100,
    },
  ],
  totalMax: 200,
};

export const PROFESSIONAL_CLASS: CourseScoreConfig = {
  course: "Professional Class",
  subjects: [
    {
      name: "Cumulative",
      components: [{ name: "total", max: 100 }],
      max: 100,
    },
    {
      name: "Attendance",
      components: [{ name: "total", max: 100 }],
      max: 100,
    },
  ],
  totalMax: 200,
};

const COURSE_CONFIGS: Record<string, CourseScoreConfig> = {
  "Basic Class": BASIC_CLASS,
  "Master Class": MASTER_CLASS,
  "Professional Class": PROFESSIONAL_CLASS,
};

export function getCourseConfig(course: string): CourseScoreConfig | null {
  return COURSE_CONFIGS[course] || null;
}

/**
 * Earned points for one subject. Honors a pre-computed subject-level `total`
 * (used for imported results where only the subject mark is known) and falls
 * back to summing the configured components when no `total` is present.
 */
export function subjectEarned(
  subject: { name: string; components: ScoreComponent[]; max: number },
  subjectScores: Record<string, number>
): number {
  if (typeof subjectScores.total === "number" && Number.isFinite(subjectScores.total)) {
    return Math.min(subjectScores.total, subject.max);
  }
  let sum = 0;
  for (const comp of subject.components) {
    sum += subjectScores[comp.name] || 0;
  }
  return Math.min(sum, subject.max);
}

/** Calculate total earned across all subjects from a scores object. */
export function calcTotalEarned(
  course: string | CourseScoreConfig,
  scores: Record<string, Record<string, number>>
): number {
  const config = typeof course === "string" ? getCourseConfig(course) : course;
  if (!config) return 0;
  let total = 0;
  for (const subject of config.subjects) {
    total += subjectEarned(subject, scores[subject.name] || {});
  }
  return total;
}

/** Calculate percentage (0-100) from total earned. */
export function calcPercentage(
  course: string | CourseScoreConfig,
  totalEarned: number
): number {
  const config = typeof course === "string" ? getCourseConfig(course) : course;
  if (!config || config.totalMax === 0) return 0;
  return Math.round((totalEarned / config.totalMax) * 10000) / 100;
}

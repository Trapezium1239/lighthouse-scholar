/**
 * Dynamic, editable course score configuration.
 *
 * Scoring patterns for each class live in Redis under the key
 * `course_score_configs` as a record keyed by course name. Admins can edit a
 * pattern (subjects + the weights/parts of each subject's mark) from the admin
 * Settings tab. When no saved config exists for a course we fall back to the
 * built-in configuration in lib/scores.ts.
 *
 * Every consumer (score calculator, tutors, charts) reads through the helpers
 * here so a change in the admin Settings tab is reflected immediately.
 */
import { kv } from "./kv";
import {
  BASIC_CLASS,
  MASTER_CLASS,
  PROFESSIONAL_CLASS,
  type CourseScoreConfig,
} from "./scores";

export const SCORE_CONFIG_KEY = "course_score_configs";

export const COURSE_NAMES = ["Basic Class", "Master Class", "Professional Class"] as const;

/** Built-in fallbacks so the app works before any custom pattern is saved. */
export const BUILTIN_CONFIGS: Record<string, CourseScoreConfig> = {
  "Basic Class": BASIC_CLASS,
  "Master Class": MASTER_CLASS,
  "Professional Class": PROFESSIONAL_CLASS,
};

/** Load all course configs, merging saved (Redis) over the built-ins. */
export async function getAllCourseConfigs(): Promise<Record<string, CourseScoreConfig>> {
  const merged: Record<string, CourseScoreConfig> = { ...BUILTIN_CONFIGS };
  try {
    const saved = (await kv.get<Record<string, CourseScoreConfig>>(SCORE_CONFIG_KEY)) || {};
    for (const course of Object.keys(saved)) {
      const cfg = saved[course];
      if (cfg && cfg.course && Array.isArray(cfg.subjects)) {
        merged[course] = cfg;
      }
    }
  } catch {
    /* Redis unavailable — use built-ins */
  }
  return merged;
}

/**
 * Load a single course's score config. Returns the configured (saved) pattern
 * if present, otherwise the built-in config, otherwise null.
 */
export async function getCourseConfig(course: string | null | undefined) {
  if (!course) return null;
  try {
    const saved = (await kv.get<Record<string, CourseScoreConfig>>(SCORE_CONFIG_KEY)) || {};
    const cfg = saved[course];
    if (cfg && cfg.course && Array.isArray(cfg.subjects)) return cfg;
  } catch {
    /* fall through */
  }
  return BUILTIN_CONFIGS[course] || null;
}
/** Map a course + intake to the score config used for transcripts/portal/scores. */
export async function getConfigFor(
  course: string | null | undefined,
  intake: string | null | undefined,
): Promise<CourseScoreConfig | null> {
  if (!course) return null;
  // Master & Professional have no preset structure for 2024/2025 batches.
  const c = (course || "").toLowerCase();
  const isMasterPro = c.includes("master") || c.includes("professional") || c.includes("pro ");
  const isBlankEra = Number(intake) === 2024 || Number(intake) === 2025;
  if (isMasterPro && isBlankEra) {
    return null; // free mode — subjects come only from what staff enter
  }
  return getCourseConfig(course);
}

/** In free mode we only render the subjects actually stored for the student. */
export function isFreeMode(course: string, intake?: string | null): boolean {
  const c = (course || "").toLowerCase();
  const isMasterPro = c.includes("master") || c.includes("professional") || c.includes("pro ");
  const isBlankEra = Number(intake) === 2024 || Number(intake) === 2025;
  return isMasterPro && isBlankEra;
}

export type { CourseScoreConfig };
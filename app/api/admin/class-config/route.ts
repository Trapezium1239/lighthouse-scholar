import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import {
  SCORE_CONFIG_KEY,
  getAllCourseConfigs,
  BUILTIN_CONFIGS,
  type CourseScoreConfig,
} from "@/lib/classConfig";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const configs = await getAllCourseConfigs();
    return NextResponse.json({ configs });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/**
 * Validate a submitted config so we never store a broken scoring pattern.
 */
function validateConfig(cfg: CourseScoreConfig): string | null {
  if (!cfg || typeof cfg !== "object") return "Invalid config";
  if (!cfg.course || typeof cfg.course !== "string") return "Missing course";
  if (!Array.isArray(cfg.subjects) || cfg.subjects.length === 0) {
    return "At least one subject is required";
  }
  let totalMax = 0;
  for (const subject of cfg.subjects) {
    if (!subject?.name) return "Subject is missing a name";
    if (!Array.isArray(subject.components) || subject.components.length === 0) {
      return `Subject "${subject.name}" has no components`;
    }
    let subjectMax = 0;
    for (const comp of subject.components) {
      const max = Number(comp.max);
      if (!Number.isFinite(max) || max <= 0) {
        return `Component "${comp.name}" of "${subject.name}" has an invalid max`;
      }
      comp.max = max;
      subjectMax += max;
    }
    subject.max = subjectMax;
    totalMax += subjectMax;
  }
  cfg.totalMax = totalMax;
  return null;
}

export async function PUT(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const body = await request.json();
    const course = body?.course;
    const config: CourseScoreConfig = body?.config;

    if (!course || !config) {
      return NextResponse.json({ error: "course and config are required" }, { status: 400 });
    }

    const error = validateConfig(config);
    if (error) {
      return NextResponse.json({ error }, { status: 400 });
    }

    if (config.course !== course) config.course = course;

    const saved = (await kv.get<Record<string, CourseScoreConfig>>(SCORE_CONFIG_KEY)) || {};
    saved[course] = config;
    await kv.set(SCORE_CONFIG_KEY, saved);

    await logEvent(
      "settings",
      `Updated scoring pattern for ${course} (${config.subjects.length} subjects, total max ${config.totalMax})`,
      "admin"
    );
    return NextResponse.json({ ok: true, config });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** Reset a course back to its built-in pattern. */
export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const { searchParams } = new URL(request.url);
    const course = searchParams.get("course");
    if (!course) return NextResponse.json({ error: "course is required" }, { status: 400 });

    const saved = (await kv.get<Record<string, CourseScoreConfig>>(SCORE_CONFIG_KEY)) || {};
    if (saved[course]) {
      delete saved[course];
      await kv.set(SCORE_CONFIG_KEY, saved);
    }
    await logEvent("settings", `Reset scoring pattern for ${course} to default`, "admin");
    return NextResponse.json({ ok: true, config: BUILTIN_CONFIGS[course] || null });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export const runtime = "nodejs";
export const maxDuration = 10;
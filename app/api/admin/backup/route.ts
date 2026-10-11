import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();

  const read = <T,>(key: string, fallback: T) =>
    kv.get<T>(key).catch((err): T => {
      console.error(`backup: failed to read "${key}":`, err);
      return fallback;
    });

  const [courses, instructors, pages, reviews, registrations, codes, tutors, features, maintenance, attendance, courseMaterials, submissions, simpleScores, weeklyAttendance, formsConfigs, formsSyncState, formResults] = await Promise.all([
    read("courses", []),
    read("instructors", []),
    read("pages", []),
    read("reviews", []),
    read("registrations", []),
    read("unlock_codes", []),
    read("tutors_whitelist", []),
    read("feature_flags", null),
    read("maintenance_mode", null),
    read("attendance", {}),
    read("course_materials", []),
    read("contact_submissions", []),
    read("simple-scores", {}),
    read("weekly-attendance", {}),
    read("google_forms_configs", {}),
    read("google_forms_sync_state", {}),
    read("google_form_results", {}),
  ]);

  const backup = {
    exportedAt: new Date().toISOString(),
    version: "1.2",
    courses: courses || [],
    instructors: instructors || [],
    pages: pages || [],
    reviews: reviews || [],
    students: registrations || [],
    attendance: attendance || {},
    courseMaterials: courseMaterials || [],
    contactSubmissions: submissions || [],
    unlockCodes: codes || [],
    tutorsWhitelist: tutors || [],
    featureFlags: features || null,
    maintenanceMode: maintenance || null,
    simpleScores: simpleScores || {},
    weeklyAttendance: weeklyAttendance || {},
    googleFormsConfigs: formsConfigs || {},
    googleFormsSyncState: formsSyncState || {},
    googleFormResults: formResults || {},
  };

  return new NextResponse(JSON.stringify(backup, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="lighthouse-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
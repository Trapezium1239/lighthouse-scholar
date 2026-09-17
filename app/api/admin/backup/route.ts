import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();

  const [courses, instructors, pages, reviews, registrations, codes, tutors, features, maintenance, attendance, courseMaterials, submissions, simpleScores, weeklyAttendance, formsConfigs, formsSyncState, formResults] = await Promise.all([
    kv.get("courses").catch(() => []),
    kv.get("instructors").catch(() => []),
    kv.get("pages").catch(() => []),
    kv.get("reviews").catch(() => []),
    kv.get("registrations").catch(() => []),
    kv.get("unlock_codes").catch(() => []),
    kv.get("tutors_whitelist").catch(() => []),
    kv.get("feature_flags").catch(() => null),
    kv.get("maintenance_mode").catch(() => null),
    kv.get("attendance").catch(() => {}),
    kv.get("course_materials").catch(() => []),
    kv.get("contact_submissions").catch(() => []),
    kv.get("simple-scores").catch(() => ({})),
    kv.get("weekly-attendance").catch(() => ({})),
    kv.get("google_forms_configs").catch(() => ({})),
    kv.get("google_forms_sync_state").catch(() => ({})),
    kv.get("google_form_results").catch(() => ({})),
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
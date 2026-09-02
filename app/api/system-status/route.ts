import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";

export const dynamic = "force-dynamic";

/**
 * Public system status used to enforce feature flags on the live site
 * (e.g. pause registrations, pause tutor uploads, disable alerts) and to
 * gate the site entirely during maintenance. Reads Redis with safe fallbacks,
 * so it never throws or blocks rendering when Redis is unavailable.
 */
export async function GET() {
  try {
    const [features, maintenance] = await Promise.all([
      kv.get<any>("feature_flags").catch(() => null),
      kv.get<any>("maintenance_mode").catch(() => null),
    ]);

    return NextResponse.json({
      maintenance: maintenance && maintenance.enabled
        ? { enabled: true, message: maintenance.message || "System under maintenance. Please check back later." }
        : { enabled: false },
      features: {
        registration: features?.registration !== false,
        tutorUpload: features?.tutorUpload !== false,
        socialPost: features?.socialPost !== false,
        alerts: features?.alerts !== false,
      },
    });
  } catch {
    return NextResponse.json({
      maintenance: { enabled: false },
      features: { registration: true, tutorUpload: true, socialPost: true, alerts: true },
    });
  }
}
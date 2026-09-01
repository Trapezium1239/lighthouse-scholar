import { NextRequest, NextResponse } from "next/server";
import { checkSuperAuth, unauthorized } from "@/lib/auth";
import { kv } from "@/lib/kv";

export const dynamic = "force-dynamic";

const APP_KEY_PREFIXES = [
  "courses",
  "instructors",
  "pages",
  "reviews",
  "unlock_codes",
  "registrations",
  "tutors_whitelist",
  "global_alert",
  "feature_flags",
  "maintenance_mode",
  "contact_submissions",
  "tutor_materials",
  "certificates",
];

export async function POST(request: NextRequest) {
  if (!checkSuperAuth(request)) return unauthorized();
  try {
    // Purge Vercel edge cache
    if (process.env.VERCEL_TOKEN && process.env.VERCEL_PROJECT_ID) {
      await fetch(`https://api.vercel.com/v1/purge`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.VERCEL_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ deploymentId: process.env.VERCEL_DEPLOYMENT_ID }),
      });
    }
    
    // Purge app-specific Upstash cache keys only
    const deleted: string[] = [];
    for (const key of APP_KEY_PREFIXES) {
      try {
        await kv.del(key);
        deleted.push(key);
      } catch {}
    }

    return NextResponse.json({ ok: true, message: "Cache purged", deleted });
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
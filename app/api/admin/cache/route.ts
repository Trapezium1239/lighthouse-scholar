import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { checkSuperAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!checkSuperAuth(request)) return unauthorized();
  try {
    // 1) Purge Vercel edge cache (if configured)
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

    // 2) Revalidate the main ISR/public pages so visitors always see fresh data.
    //    NOTE: this intentionally does NOT delete data — a purge must never
    //    be able to wipe registrations/codes/courses.
    for (const path of ["/", "/courses", "/instructors", "/team", "/reviews", "/community", "/showcase"]) {
      revalidatePath(path);
    }

    await logEvent("cache", "Purged edge cache + revalidated public pages", "super");

    return NextResponse.json({ ok: true, message: "Edge cache purged and pages revalidated", revalidated: ["/", "/courses", "/instructors", "/team", "/reviews", "/community", "/showcase"] });
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
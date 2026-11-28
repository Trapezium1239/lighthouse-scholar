import { NextRequest, NextResponse } from "next/server";
import { resolveRoleFromToken } from "@/lib/auth";
import type { StaffRole } from "@/lib/roles";

const RATE_WINDOW_SEC = 60;
const MAX_ATTEMPTS = 5;

export const dynamic = "force-dynamic";

/**
 * Public role-check endpoint used by the client auth store to determine
 * what a typed name/secret unlocks. Returns the role for a Bearer token:
 *   "super" | "admin" | "tutor" | "none"
 * This does not leak the credentials themselves — only whether a given
 * token *is* one of them.
 */
export async function GET(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";

  try {
    const { kv } = await import("@/lib/kv");
    const key = `rl:auth:check:${ip}`;
    const count = await kv.incr(key);
    if (count === 1) await kv.expire(key, RATE_WINDOW_SEC);
    if (count > MAX_ATTEMPTS) {
      return NextResponse.json(
        { error: "Too many authentication attempts. Please wait before trying again." },
        { status: 429 }
      );
    }

    const auth = request.headers.get("Authorization") || "";
    const token = auth.replace("Bearer ", "").trim();
    if (!token) return NextResponse.json({ role: "none" });

    const role: StaffRole = await resolveRoleFromToken(token);
    return NextResponse.json({ role });
  } catch {
    // Fallback when Redis is unavailable – still check the token without rate limiting.
    const auth = request.headers.get("Authorization") || "";
    const token = auth.replace("Bearer ", "").trim();
    if (!token) return NextResponse.json({ role: "none" });

    const role: StaffRole = await resolveRoleFromToken(token);
    return NextResponse.json({ role });
  }
}
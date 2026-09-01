import { NextRequest, NextResponse } from "next/server";
import { checkAuth, checkSuperAuth, isTutor } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Public role-check endpoint used by the client auth store to determine
 * what a typed secret unlocks. Returns the role for a Bearer token:
 *   "super" | "admin" | "tutor" | "none"
 * This does not leak the secrets themselves — only whether a given token
 *is* one of them.
 */
export async function GET(request: NextRequest) {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.replace("Bearer ", "").trim();

  if (checkSuperAuth(request)) return NextResponse.json({ role: "super" });
  if (checkAuth(request)) return NextResponse.json({ role: "admin" });
  // Tutor mode: any string that looks like an email. The /tutor page
  // still enforces the whitelist before allowing uploads.
  if (isTutor(token)) return NextResponse.json({ role: "tutor" });

  return NextResponse.json({ role: "none" });
}
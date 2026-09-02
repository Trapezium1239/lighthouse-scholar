import { NextRequest, NextResponse } from "next/server";
import { resolveRoleFromToken } from "@/lib/auth";
import type { StaffRole } from "@/lib/roles";

export const dynamic = "force-dynamic";

/**
 * Public role-check endpoint used by the client auth store to determine
 * what a typed name/secret unlocks. Returns the role for a Bearer token:
 *   "super" | "admin" | "tutor" | "none"
 * This does not leak the credentials themselves — only whether a given
 * token *is* one of them.
 */
export async function GET(request: NextRequest) {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.replace("Bearer ", "").trim();
  if (!token) return NextResponse.json({ role: "none" });

  const role: StaffRole = await resolveRoleFromToken(token);
  return NextResponse.json({ role });
}
import { NextRequest } from "next/server";
import { kv } from "./kv";
import { isSuperName, isAdminName, isDefaultTutorName, DEFAULT_TUTOR_NAMES } from "./roles";
import type { StaffRole } from "./roles";

/**
 * Server-side auth helpers
 *
 * Role names (case-sensitive). Environment secrets always take precedence:
 *   SUPER_ADMIN_SECRET env  →  super access (also the name "Elected")
 *   ADMIN_SECRET env        →  admin access  (also the names "Esther", "Mary")
 *   Tutor whitelist         →  only the tutor role ("Israel", "Similoluwa",
 *                              "Samuel", "Moyosore" by default)
 */

export function checkAuth(request: NextRequest): boolean {
  return checkAuthToken(bearerToken(request));
}

export function checkAuthToken(token: string): boolean {
  const adminSecret = process.env.ADMIN_SECRET || "";
  const superSecret = process.env.SUPER_ADMIN_SECRET || "";

  if (adminSecret && token === adminSecret) return true;
  if (superSecret && token === superSecret) return true;
  if (isAdminName(token)) return true;
  if (isSuperName(token)) return true; // super also unlocks admin

  return false;
}

export function checkSuperAuth(request: NextRequest): boolean {
  return checkSuperToken(bearerToken(request));
}

export function checkSuperToken(token: string): boolean {
  const superSecret = process.env.SUPER_ADMIN_SECRET || "";

  if (superSecret && token === superSecret) return true;
  if (isSuperName(token)) return true;

  return false;
}

/**
 * Live tutor whitelist from Redis (name-based). Falls back to the seeded
 * default names when the whitelist has never been written to.
 */
export async function getTutorNames(): Promise<string[]> {
  try {
    const list = (await kv.get<any[]>("tutors_whitelist")) || [];
    const names = list.map((t: any) => t.name).filter(Boolean);
    if (names.length > 0) return names;
  } catch {
    /* Redis unavailable — fall through to defaults */
  }
  return [...DEFAULT_TUTOR_NAMES];
}

/**
 * Resolve what a typed name/secret unlocks for a given token.
 * Always matches super → admin → tutor in that order.
 */
export async function resolveRoleFromToken(token: string): Promise<StaffRole> {
  if (checkSuperToken(token)) return "super";
  if (checkAuthToken(token)) return "admin";
  const names = await getTutorNames();
  if (names.includes(token)) return "tutor";
  return "none";
}

export function resolveRoleFromRequest(request: NextRequest): Promise<StaffRole> {
  return resolveRoleFromToken(bearerToken(request));
}

function bearerToken(request: NextRequest): string {
  const auth = request.headers.get("Authorization") || "";
  return auth.replace("Bearer ", "").trim();
}

export function unauthorized() {
  return Response.json({ error: "Unauthorized" }, { status: 401 });
}
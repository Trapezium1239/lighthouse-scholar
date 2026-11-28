import { NextRequest } from "next/server";
import { kv } from "./kv";
import type { StaffRole } from "./roles";

/**
 * Server-side auth helpers
 *
 * Authentication is now based on environment-configured secrets,
 * not on personal names. No more name-based impersonation (e.g.,
 * using "Elected", "Mary", "Esther" as Bearer tokens).
 *
 * Environment variables:
 *   SUPER_ADMIN_SECRET  →  super access
 *   ADMIN_SECRET        →  admin access
 *   Tutor secrets      →  per-user tutor access via /api/auth/login
 */

/** Check if the request has valid super-admin credentials. */
export async function checkSuperAuth(request: NextRequest): Promise<boolean> {
  const auth = request.headers.get("Authorization") || "";

  // Try Bearer token first
  const bearerMatch = auth.match(/^Bearer\s+(.+)$/i);
  if (bearerMatch) {
    const token = bearerMatch[1].trim();
    const superSecret = process.env.SUPER_ADMIN_SECRET || "";
    if (superSecret && token === superSecret) return true;
  }

  // Also accept plain secret as fallback
  const plainSecret = process.env.SUPER_ADMIN_SECRET;
  if (plainSecret && auth === plainSecret) return true;

  return false;
}

/** Check if the request has valid admin credentials. */
export async function checkAdminAuth(request: NextRequest): Promise<boolean> {
  const auth = request.headers.get("Authorization") || "";

  // Try Bearer token first
  const bearerMatch = auth.match(/^Bearer\s+(.+)$/i);
  if (bearerMatch) {
    const token = bearerMatch[1].trim();
    const adminSecret = process.env.ADMIN_SECRET || "";
    if (adminSecret && token === adminSecret) return true;
  }

  // Also accept plain secret as fallback
  const plainSecret = process.env.ADMIN_SECRET;
  if (plainSecret && auth === plainSecret) return true;

  return false;
}

/** Staff-level auth: admins and supers PLUS verified tutor accounts. */
export async function checkStaffAuth(request: NextRequest): Promise<boolean> {
  const token = bearerToken(request);
  if (checkAuthToken(token)) return true;

  // Check tutor passcode via Redis whitelist
  const authHeader = request.headers.get("Authorization") || "";
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  if (bearerMatch) {
    const token = bearerMatch[1].trim();
    try {
      const tutorHashesStr = await kv.get<string[]>("tutor_password_hashes") || "[]";
      const tutorHashes = tutorHashesStr.map((h: string) => h.trim()).filter(Boolean);
      for (const hash of tutorHashes) {
        if (token === hash) return true;
      }
    } catch {
      // Redis unavailable
    }
  }

  return false;
}

/** Resolve what role a typed secret unlocks. */
export async function resolveRoleFromToken(token: string): Promise<StaffRole> {
  if (await checkSuperAuth({} as NextRequest)) return Promise.resolve("super");
  if (await checkAdminAuth({} as NextRequest)) return Promise.resolve("admin");

  // Check tutor hashes
  try {
    const tutorHashesStr = await kv.get<string[]>("tutor_password_hashes") || "[]";
    const tutorHashes = tutorHashesStr.map((h: string) => h.trim()).filter(Boolean);
    for (const hash of tutorHashes) {
      if (token === hash) return Promise.resolve("tutor");
    }
  } catch {
    // Redis unavailable
  }

  return Promise.resolve("none");
}

/** Check if the request has a valid auth token (super or admin secret). */
export async function checkAuthToken(token: string): Promise<boolean> {
  const adminSecret = process.env.ADMIN_SECRET || "";
  const superSecret = process.env.SUPER_ADMIN_SECRET || "";

  if (adminSecret && token === adminSecret) return true;
  if (superSecret && token === superSecret) return true;

  return false;
}

function bearerToken(request: NextRequest): string {
  const auth = request.headers.get("Authorization") || "";
  return auth.replace("Bearer ", "").trim();
}

/** Permissions matrix mapped to staff roles. */
export const permissions: Record<StaffRole, string[]> = {
  super: [
    "manage_staff",
    "manage_students",
    "delete_students",
    "enter_scores",
    "record_attendance",
    "view_payments",
    "manage_assignments",
    "publish_materials",
    "configure_system",
    "generate_backups",
  ],
  admin: [
    "manage_students",
    "enter_scores",
    "record_attendance",
    "view_payments",
    "manage_assignments",
    "publish_materials",
  ],
  tutor: [
    "enter_scores",
    "record_attendance",
    "view_own_payments",
    "manage_assignments_own_class",
  ],
  none: [],
};

/** Check if a token holder has a specific permission. */
export async function checkPermission(
  token: string,
  permission: string
): Promise<boolean> {
  const role = await resolveRoleFromToken(token);
  if (role === "none") return false;
  const allowed = permissions[role] || [];
  return allowed.includes(permission);
}

/** Shortcut: check if token is super admin. */
export function isSuper(role: StaffRole): role is "super" {
  return role === "super";
}

/** Shortcut: check if token is admin. */
export function isAdmin(role: StaffRole): role is "admin" {
  return role === "admin";
}

/** Shortcut: check if token is tutor. */
export function isTutor(role: StaffRole): role is "tutor" {
  return role === "tutor";
}

export function unauthorized() {
  return Response.json({ error: "Unauthorized" }, { status: 401 });
}
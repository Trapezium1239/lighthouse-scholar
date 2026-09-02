/**
 * Shared role definitions for Lighthouse staff access.
 *
 * Access is name-based and CASE-SENSITIVE. A person may be a member of
 * MULTIPLE lists. Resolution is highest-role-wins for the login mode:
 *   Super Admin : Elected
 *   Admin       : Mary, Esther
 *   Tutor       : Israel, Similoluwa, Samuel, Moyosore  (default seed)
 *                 + Mary, Esther, Elected  (staff in the tutors list)
 *
 * A name inside more than one list unlocks its highest mode when used to
 * sign in (e.g., Elected → super dashboard), but still counts as a tutor so
 * the person can upload materials on /tutor.
 *
 * Environment variables keep taking precedence server-side:
 *   SUPER_ADMIN_SECRET  →  super
 *   ADMIN_SECRET        →  admin
 * Super Admin and Admin bumps are handled in lib/auth.ts.
 */

export const SUPER_NAMES = ["Elected"] as const;
export const ADMIN_NAMES = ["Mary", "Esther"] as const;
/** Every staff member who is allowed to upload as a tutor. */
export const DEFAULT_TUTOR_NAMES = [
  "Israel", "Similoluwa", "Samuel", "Moyosore",
  "Mary", "Esther", "Elected",
] as const;

export type StaffRole = "super" | "admin" | "tutor" | "none";

export function isSuperName(name: string): boolean {
  return SUPER_NAMES.includes(name as any);
}

export function isAdminName(name: string): boolean {
  return ADMIN_NAMES.includes(name as any);
}

export function isDefaultTutorName(name: string): boolean {
  return DEFAULT_TUTOR_NAMES.includes(name as any);
}

/** Ordered hint groups used by login UIs. */
export const ROLE_HINTS: { role: StaffRole; label: string; names: readonly string[] }[] = [
  { role: "super", label: "Super Admin", names: SUPER_NAMES },
  { role: "admin", label: "Admin", names: ADMIN_NAMES },
  { role: "tutor", label: "Tutor", names: DEFAULT_TUTOR_NAMES },
];
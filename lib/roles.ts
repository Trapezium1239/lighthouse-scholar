/**
 * Shared role definitions for Lighthouse staff access.
 *
 * Access is now role-based using environment-configured secrets/hashes.
 * A person may have exactly one role. Resolution follows:
 *   Super Admin → has SUPER_ADMIN_SECRET (Argon2-hashed) set
 *   Admin       → has ADMIN_SECRET (Argon2-hashed) set
 *   Tutor       → authenticated via /api/auth/login with per-user password hash
 *
 * Environment variables keep taking precedence server-side:
 *   SUPER_ADMIN_SECRET  →  super access
 *   ADMIN_SECRET        →  admin access
 *   TUTOR_SECRET_PREFIX →  tutor access per user (see lib/auth.ts)
 *
 * Plaintext name-lists (SUPER_NAMES, ADMIN_NAMES, DEFAULT_TUTOR_NAMES) have
 * been removed. No personal-name-as-password behavior remains in source.
 */

/* eslint-disable @typescript-eslint/no-unused-vars */
export type StaffRole = "super" | "admin" | "tutor" | "none";

export function isSuperName(_name: string): boolean {
  // No longer used for auth; kept for backward-compatible imports only.
  return false;
}

export function isAdminName(_name: string): boolean {
  // No longer used for auth; kept for backward-compatible imports only.
  return false;
}

/** Tutors are now authenticated by verified password hash, not by name. */
export const DEFAULT_TUTOR_NAMES = [] as const;
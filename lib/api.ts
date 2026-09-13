/**
 * Shared API utilities for admin dashboard components
 */

/**
 * Tutors sign in with just their name (stored under lia_tutor_name) and
 * reuse the same record-keeping endpoints (attendance, payments, scores)
 * as admins — so fall back to the tutor name when no admin secret is stored.
 */
const TUTOR_NAME_KEY = "lia_tutor_name";

/**
 * Get authorization headers for API requests
 * Retrieves the secret from localStorage (set during login)
 */
export function getAuthHeaders(): HeadersInit {
  const secret = getAuthSecret();
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${secret}`,
  };
}

/**
 * Get just the bearer secret string (for building custom headers)
 */
export function getAuthSecret(): string {
  return (
    localStorage.getItem("superSecret") ||
    localStorage.getItem("adminSecret") ||
    localStorage.getItem(TUTOR_NAME_KEY) ||
    ""
  );
}
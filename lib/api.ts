/**
 * Shared API utilities for admin dashboard components
 */

/**
 * Get authorization headers for API requests
 * Retrieves the secret from localStorage (set during login)
 */
export function getAuthHeaders(): HeadersInit {
  const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${secret}`,
  };
}

/**
 * Get just the bearer secret string (for building custom headers)
 */
export function getAuthSecret(): string {
  return localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
}

/**
 * Get just the authorization header (for requests that don't need Content-Type)
 */
export function getAuthHeaderOnly(): HeadersInit {
  const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
  return {
    Authorization: `Bearer ${secret}`,
  };
}

/**
 * Check if the current user has admin access
 */
export function hasAuth(): boolean {
  return !!(localStorage.getItem("superSecret") || localStorage.getItem("adminSecret"));
}

/**
 * Check if the current user is a super admin
 */
export function isSuperAuth(): boolean {
  return !!localStorage.getItem("superSecret");
}
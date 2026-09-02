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
"use client";

export const PORTAL_TOKEN_KEY = "lia_portal_token";
export const PHONE_KEY = "lia_portal_phone";

export function getPortalToken(): string | null {
  try {
    return localStorage.getItem(PORTAL_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setPortalSession(token: string, phone: string): void {
  try {
    localStorage.setItem(PORTAL_TOKEN_KEY, token);
    localStorage.setItem(PHONE_KEY, phone);
  } catch (err) {
    console.warn("Could not persist portal session:", err);
  }
}

export function getPortalPhone(): string | null {
  try {
    return localStorage.getItem(PHONE_KEY);
  } catch {
    return null;
  }
}

export function clearPortalSession(): void {
  try {
    localStorage.removeItem(PORTAL_TOKEN_KEY);
    localStorage.removeItem(PHONE_KEY);
  } catch (err) {
    console.warn("Could not clear portal session:", err);
  }
}

/** Add the portal bearer token to a URL for a GET data route. */
export function withToken(url: string): string {
  const token = getPortalToken();
  if (!token) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}token=${encodeURIComponent(token)}`;
}

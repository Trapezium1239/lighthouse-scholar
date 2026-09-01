import { NextRequest } from "next/server";

/**
 * Server-side auth helpers
 * 
 * SECURITY NOTE: All auth codes should be set via environment variables.
 * Hardcoded codes have been removed for security. Set ADMIN_SECRET and
 * SUPER_ADMIN_SECRET in your .env.local and Vercel dashboard.
 */

export function checkAuth(request: NextRequest): boolean {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.replace("Bearer ", "").trim();
  
  const adminSecret = process.env.ADMIN_SECRET || "";
  const superSecret = process.env.SUPER_ADMIN_SECRET || "";
  
  // Check against environment secrets only
  if (adminSecret && token === adminSecret) return true;
  if (superSecret && token === superSecret) return true;
  
  return false;
}

export function checkSuperAuth(request: NextRequest): boolean {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.replace("Bearer ", "").trim();
  
  const superSecret = process.env.SUPER_ADMIN_SECRET || "";
  
  if (superSecret && token === superSecret) return true;
  
  return false;
}

export function isTutor(token: string): boolean {
  return token.includes("@");
}

export function unauthorized() {
  return Response.json({ error: "Unauthorized" }, { status: 401 });
}

export function getSecretFromToken(token: string): { isAdmin: boolean; isSuper: boolean; secret: string } {
  const superSecret = process.env.SUPER_ADMIN_SECRET || "";
  const adminSecret = process.env.ADMIN_SECRET || "";
  
  if (token === superSecret) {
    return { isAdmin: true, isSuper: true, secret: token };
  }
  if (token === adminSecret) {
    return { isAdmin: true, isSuper: false, secret: token };
  }
  return { isAdmin: false, isSuper: false, secret: token };
}
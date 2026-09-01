import { NextRequest } from "next/server";

/**
 * Server-side auth helpers
 *
 * Role codes (case-sensitive). Environment secrets always take precedence:
 *   SUPER_ADMIN_SECRET env  →  super access (also the code "Elected")
 *   ADMIN_SECRET env        →  admin access  (also the codes "Esther", "Mary")
 *   Tutor                   →  any whitelisted email address
 */

const ADMIN_CODES = ["Esther", "Mary"];
const SUPER_CODES = ["Elected"];

export function checkAuth(request: NextRequest): boolean {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.replace("Bearer ", "").trim();

  const adminSecret = process.env.ADMIN_SECRET || "";
  const superSecret = process.env.SUPER_ADMIN_SECRET || "";

  if (adminSecret && token === adminSecret) return true;
  if (superSecret && token === superSecret) return true;
  if (ADMIN_CODES.includes(token)) return true;
  if (SUPER_CODES.includes(token)) return true; // super also unlocks admin

  return false;
}

export function checkSuperAuth(request: NextRequest): boolean {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.replace("Bearer ", "").trim();

  const superSecret = process.env.SUPER_ADMIN_SECRET || "";

  if (superSecret && token === superSecret) return true;
  if (SUPER_CODES.includes(token)) return true;

  return false;
}

export function isTutor(token: string): boolean {
  return token.includes("@");
}

export function unauthorized() {
  return Response.json({ error: "Unauthorized" }, { status: 401 });
}
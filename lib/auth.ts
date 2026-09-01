import { NextRequest } from "next/server";

const ADMIN_CODES = ["Admin", "Mary"];
const SUPER_CODES = ["Superluminous", "Elected"];
const TUTOR_CODES = ["Tutor"];

function isValidCode(code: string, validCodes: string[]): boolean {
  return validCodes.includes(code);
}

export function checkAuth(request: NextRequest): boolean {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.replace("Bearer ", "").trim();
  
  const adminSecret = process.env.ADMIN_SECRET || "";
  const superSecret = process.env.SUPER_ADMIN_SECRET || "";
  
  // Check against environment secrets first
  if (adminSecret && token === adminSecret) return true;
  if (superSecret && token === superSecret) return true;
  
  // Check against simple codes
  if (ADMIN_CODES.includes(token)) return true;
  if (SUPER_CODES.includes(token)) return true;
  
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

export function getSecretFromToken(token: string): { isAdmin: boolean; isSuper: boolean; secret: string } {
  const superSecret = process.env.SUPER_ADMIN_SECRET || "";
  const adminSecret = process.env.ADMIN_SECRET || "";
  
  if (token === superSecret || SUPER_CODES.includes(token)) {
    return { isAdmin: true, isSuper: true, secret: token };
  }
  if (token === adminSecret || ADMIN_CODES.includes(token)) {
    return { isAdmin: true, isSuper: false, secret: token };
  }
  return { isAdmin: false, isSuper: false, secret: token };
}
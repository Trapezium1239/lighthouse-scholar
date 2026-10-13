import { createHmac, timingSafeEqual } from "crypto";

/**
 * Small stateless session tokens for the student portal.
 * A token binds a phone number to an issue time and is HMAC-signed with a
 * server secret, so it cannot be forged by a client. Portal API routes accept
 * the token (Authorization: Bearer) and trust the phone embedded in it.
 */

const SECRET = getSecret();

function getSecret(): string {
  const secret =
    process.env.PORTAL_SESSION_SECRET ||
    process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!secret) {
    throw new Error(
      "Portal sessions are disabled: set PORTAL_SESSION_SECRET (or UPSTASH_REDIS_REST_TOKEN) in the environment."
    );
  }
  return secret;
}

const TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface PortalIdentity {
  phone: string;
  /** Registration record id when one phone maps to several records. */
  recId: string | null;
}

/**
 * Issue a session token. `recId` pins the session to one specific
 * registration record so a phone shared by several records (a student who
 * took more than one course, or siblings on one line) resolves to the record
 * the student picked at login.
 */
export function issueToken(phone: string, recId?: string | null): string {
  const iat = Date.now().toString(36);
  const rid = String(recId || "").trim();
  const payload = `${phone}|${rid}|${iat}`;
  const sig = createHmac("sha256", SECRET).update(payload).digest("base64url");
  return `${payload}|${sig}`;
}

/**
 * Verify a token and return the identity it is bound to, or null if
 * invalid/expired.
 */
export function verifyToken(token: string | null | undefined): PortalIdentity | null {
  if (!token) return null;
  const parts = token.split("|");
  if (parts.length !== 4) return null;
  const [phone, rid, iat, sig] = parts;
  if (!/^\d{11}$/.test(phone)) return null;

  const expected = createHmac("sha256", SECRET)
    .update(`${phone}|${rid}|${iat}`)
    .digest("base64url");
  let a: Buffer, b: Buffer;
  try {
    a = Buffer.from(sig);
    b = Buffer.from(expected);
  } catch {
    return null;
  }
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  const issued = parseInt(iat, 36);
  if (Number.isNaN(issued)) return null;
  if (Date.now() - issued > TTL_MS) return null;
  return { phone, recId: rid || null };
}

/** Pull the Bearer token from a request (authorization header or ?token=). */
function bearerToken(request: Request): string | null {
  const auth = request.headers.get("authorization") || "";
  const m = auth.match(/^Bearer\s+(.+)$/i);
  if (m) return m[1].trim();
  const { searchParams } = new URL(request.url);
  return searchParams.get("token");
}

/**
 * Resolve the authenticated phone for a portal request, verifying the phone
 * supplied in the query/body against the signed session token. Returns the
 * phone if authorized, otherwise null.
 */
export function authedPhone(request: Request, requestedPhone: string | null): string | null {
  const ident = authedIdentity(request, requestedPhone);
  return ident ? ident.phone : null;
}

/**
 * Same as `authedPhone` but also returns the registration record id the
 * session is pinned to (when the portal login picked one out of several
 * records sharing the phone).
 */
export function authedIdentity(request: Request, requestedPhone: string | null): PortalIdentity | null {
  if (!requestedPhone || !/^\d{11}$/.test(requestedPhone)) return null;
  const ident = verifyToken(bearerToken(request));
  if (!ident || ident.phone !== requestedPhone) return null;
  return ident;
}


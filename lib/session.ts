import { createHmac, timingSafeEqual } from "crypto";

/**
 * Small stateless session tokens for the student portal.
 * A token binds a phone number to an issue time and is HMAC-signed with a
 * server secret, so it cannot be forged by a client. Portal API routes accept
 * the token (Authorization: Bearer) and trust the phone embedded in it.
 */

const SECRET =
  process.env.PORTAL_SESSION_SECRET ||
  process.env.UPSTASH_REDIS_REST_TOKEN ||
  "lighthouse-portal-session-dev-secret";

const TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function issueToken(phone: string): string {
  const iat = Date.now().toString(36);
  const payload = `${phone}|${iat}`;
  const sig = createHmac("sha256", SECRET).update(payload).digest("base64url");
  return `${payload}|${sig}`;
}

/**
 * Verify a token and return the bound phone, or null if invalid/expired.
 */
export function verifyToken(token: string | null | undefined): string | null {
  if (!token) return null;
  const parts = token.split("|");
  if (parts.length !== 3) return null;
  const [phone, iat, sig] = parts;
  if (!/^\d{11}$/.test(phone)) return null;

  const expected = createHmac("sha256", SECRET)
    .update(`${phone}|${iat}`)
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
  return phone;
}

/** Pull the Bearer token from a request (authorization header or ?token=). */
export function bearerToken(request: Request): string | null {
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
  if (!requestedPhone || !/^\d{11}$/.test(requestedPhone)) return null;
  const phone = verifyToken(bearerToken(request));
  if (phone !== requestedPhone) return null;
  return phone;
}


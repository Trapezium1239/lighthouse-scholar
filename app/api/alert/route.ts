import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Alert = { message: string; createdAt: string; expiresAt: string; createdBy: string };

function checkAuth(request: NextRequest): { isAdmin: boolean; isSuper: boolean } {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.replace("Bearer ", "").trim();
  const admin = process.env.ADMIN_SECRET || "";
  const superSecret = process.env.SUPER_ADMIN_SECRET || "";
  if (superSecret && token === superSecret) return { isAdmin: true, isSuper: true };
  if (admin && token === admin) return { isAdmin: true, isSuper: false };
  // also allow literal codes from Team chat box for demo (Admin / Superluminous)
  if (token === "Admin") return { isAdmin: true, isSuper: false };
  if (token === "Superluminous") return { isAdmin: true, isSuper: true };
  return { isAdmin: false, isSuper: false };
}

export async function GET() {
  try {
    const data = await kv.get<Alert>("global_alert");
    if (!data) return NextResponse.json({ active: false });
    const now = Date.now();
    const exp = new Date(data.expiresAt).getTime();
    if (now > exp) {
      await kv.del("global_alert").catch(()=>{});
      return NextResponse.json({ active: false });
    }
    return NextResponse.json({ active: true, ...data, remainingMs: exp - now });
  } catch {
    return NextResponse.json({ active: false });
  }
}

export async function POST(request: NextRequest) {
  const { isAdmin, isSuper } = checkAuth(request);
  if (!isAdmin && !isSuper) return NextResponse.json({ error: "Unauthorized — admin or super required" }, { status: 401 });
  const body = await request.json().catch(()=> ({} as any));
  const message = String(body.message || "").trim();
  if (!message) return NextResponse.json({ error: "Message required" }, { status: 400 });
  if (message.length > 500) return NextResponse.json({ error: "Message too long (max 500)" }, { status: 400 });
  const createdAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 24*60*60*1000).toISOString();
  const alert: Alert = { message, createdAt, expiresAt, createdBy: isSuper ? "super" : "admin" };
  await kv.set("global_alert", alert);
  // also set TTL 24h if supported (Upstash set with ex)
  try { await (kv as any).expire?.("global_alert", 86400); } catch {}
  return NextResponse.json({ ok: true, ...alert });
}

export async function DELETE(request: NextRequest) {
  const { isSuper } = checkAuth(request);
  if (!isSuper) return NextResponse.json({ error: "Only super can delete" }, { status: 403 });
  await kv.del("global_alert");
  return NextResponse.json({ ok: true });
}

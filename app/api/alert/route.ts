import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, checkSuperAuth } from "@/lib/auth";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Alert = { message: string; createdAt: string; expiresAt: string; createdBy: string };

export async function GET() {
  try {
    const data = await kv.get<Alert>("global_alert");
    if (!data) return NextResponse.json({ active: false });
    const now = Date.now();
    const exp = new Date(data.expiresAt).getTime();
    if (now > exp) {
      await kv.del("global_alert").catch((err) => {
        console.error("Failed to delete expired alert:", err);
      });
      return NextResponse.json({ active: false });
    }
    return NextResponse.json({ active: true, ...data, remainingMs: exp - now });
  } catch {
    return NextResponse.json({ active: false });
  }
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized — admin or super required" }, { status: 401 });
  const body = await request.json().catch(()=> ({} as any));
  const message = String(body.message || "").trim();
  if (!message) return NextResponse.json({ error: "Message required" }, { status: 400 });
  if (message.length > 500) return NextResponse.json({ error: "Message too long (max 500)" }, { status: 400 });
  const createdAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 24*60*60*1000).toISOString();
  const isSuper = checkSuperAuth(request);
  const alert: Alert = { message, createdAt, expiresAt, createdBy: isSuper ? "super" : "admin" };
  await kv.set("global_alert", alert);
  try {
    await kv.expire("global_alert", 86400);
  } catch (err) {
    console.error("Failed to set alert TTL:", err);
  }
  await logEvent("alert", `Alert posted: ${message.slice(0, 80)}${message.length > 80 ? "…" : ""}`, isSuper ? "super" : "admin");
  return NextResponse.json({ ok: true, ...alert });
}

export async function DELETE(request: NextRequest) {
  if (!checkSuperAuth(request)) return NextResponse.json({ error: "Only super can delete" }, { status: 403 });
  await kv.del("global_alert");
  await logEvent("alert", "Alert removed", "super");
  return NextResponse.json({ ok: true });
}

export async function PATCH(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized — admin or super required" }, { status: 401 });
  const body = await request.json().catch(()=> ({} as any));
  const newMessage = String(body.message || "").trim();
  if (!newMessage) return NextResponse.json({ error: "Message required" }, { status: 400 });
  if (newMessage.length > 500) return NextResponse.json({ error: "Message too long (max 500)" }, { status: 400 });

  const existing = await kv.get<Alert>("global_alert");
  if (!existing) return NextResponse.json({ error: "No active alert to edit" }, { status: 404 });

  const isSuper = checkSuperAuth(request);
  const alert: Alert = {
    message: newMessage,
    createdAt: existing.createdAt,       // preserve original timestamp
    createdBy: existing.createdBy,       // preserve original author
    expiresAt: body.extend
      ? new Date(Date.now() + 24*60*60*1000).toISOString()  // extend to fresh 24h
      : existing.expiresAt,             // keep current expiry
  };
  await kv.set("global_alert", alert);
  try {
    await kv.expire("global_alert", 86400);
  } catch (err) {
    console.error("Failed to refresh alert TTL:", err);
  }
  await logEvent("alert", body.extend ? `Alert extended to fresh 24h: ${newMessage.slice(0, 60)}…` : `Alert edited: ${newMessage.slice(0, 60)}…`, isSuper ? "super" : "admin");
  return NextResponse.json({ ok: true, ...alert });
}


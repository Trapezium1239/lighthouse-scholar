import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, checkSuperAuth, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!checkSuperAuth(request)) return unauthorized();
  try {
    const { enabled, message } = await request.json();
    if (typeof enabled !== "boolean") {
      return NextResponse.json({ error: "enabled must be boolean" }, { status: 400 });
    }
    
    await kv.set("maintenance_mode", { 
      enabled, 
      message: message || "System under maintenance. Please check back later.",
      enabledAt: new Date().toISOString()
    });
    
    return NextResponse.json({ 
      ok: true, 
      maintenance: { enabled, message: message || "System under maintenance. Please check back later." }
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const mode = await kv.get<any>("maintenance_mode") || { enabled: false };
    return NextResponse.json({ maintenance: mode });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, checkSuperAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const features = await kv.get<any>("feature_flags") || {
      registration: true,
      tutorUpload: true,
      socialPost: true,
      alerts: true,
      maintenance: false,
    };
    return NextResponse.json({ features });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

const ALLOWED_KEYS = ["registration", "tutorUpload", "socialPost", "alerts", "maintenance"];

export async function POST(request: NextRequest) {
  if (!checkSuperAuth(request)) return unauthorized();
  try {
    const { key, value } = await request.json();
    if (!key) return NextResponse.json({ error: "key required" }, { status: 400 });
    if (!ALLOWED_KEYS.includes(key)) return NextResponse.json({ error: "invalid key" }, { status: 400 });
    const features = await kv.get<any>("feature_flags") || {
      registration: true,
      tutorUpload: true,
      socialPost: true,
      alerts: true,
      maintenance: false,
    };
    features[key] = value;
    await kv.set("feature_flags", features);
    await logEvent("settings", `Feature flag "${key}" set to ${value}`, "super");
    return NextResponse.json({ ok: true, features });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

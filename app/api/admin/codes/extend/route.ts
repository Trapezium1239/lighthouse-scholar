import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    let { code, hours } = await request.json();
    if (!code || !hours) return NextResponse.json({ error: "Missing code or hours" }, { status: 400 });
    if (hours > 720) hours = 720;

    const codes = (await kv.get<any[]>("unlock_codes")) || [];
    const idx = codes.findIndex((c: any) => c.Code === code);
    if (idx === -1) return NextResponse.json({ error: "Code not found" }, { status: 404 });
    
    if (codes[idx].IsSuper) {
      return NextResponse.json({ error: "Cannot extend super code" }, { status: 400 });
    }

    const newExpiry = new Date(Date.now() + hours * 60 * 60 * 1000);
    codes[idx].ExpiresAt = newExpiry.toISOString();
    
    await kv.set("unlock_codes", codes);
    await logEvent("codes", `Extended code ${code.slice(0, 6)} by ${hours}h`, "admin");
    return NextResponse.json({ ok: true, newExpiry: codes[idx].ExpiresAt });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
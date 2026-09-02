import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const { code } = await request.json();
    if (!code) return NextResponse.json({ error: "Missing code" }, { status: 400 });

    const codes = (await kv.get<any[]>("unlock_codes")) || [];
    const idx = codes.findIndex((c: any) => c.Code === code);
    if (idx === -1) return NextResponse.json({ error: "Code not found" }, { status: 404 });
    
    if (codes[idx].IsSuper) {
      return NextResponse.json({ error: "Cannot revoke super code" }, { status: 400 });
    }

    codes[idx].Used = true;
    codes[idx].UsedAt = new Date().toISOString();
    
    await kv.set("unlock_codes", codes);
    await logEvent("codes", `Revoked code ${code.slice(0, 6)}`, "admin");
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
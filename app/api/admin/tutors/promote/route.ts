import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkSuperAuth, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!checkSuperAuth(request)) return unauthorized();
  try {
    const { email } = await request.json();
    if (!email) return NextResponse.json({ error: "Email required" }, { status: 400 });
    const tutors = await kv.get<any[]>("tutors_whitelist") || [];
    const idx = tutors.findIndex(t => t.email === email);
    if (idx === -1) return NextResponse.json({ error: "Tutor not found" }, { status: 404 });
    tutors[idx].role = "admin";
    await kv.set("tutors_whitelist", tutors);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

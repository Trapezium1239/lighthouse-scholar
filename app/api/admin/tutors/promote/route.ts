import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkSuperAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!checkSuperAuth(request)) return unauthorized();
  try {
    const { name } = await request.json();
    const trimmed = String(name || "").trim();
    if (!trimmed) return NextResponse.json({ error: "Name required" }, { status: 400 });
    const tutors = (await kv.get<any[]>("tutors_whitelist")) || [];
    const idx = tutors.findIndex((t) => t.name === trimmed);
    if (idx === -1) return NextResponse.json({ error: "Tutor not found" }, { status: 404 });
    tutors[idx].role = "admin";
    await kv.set("tutors_whitelist", tutors);
    await logEvent("roster", `Promoted ${trimmed} to admin`, "super");
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}